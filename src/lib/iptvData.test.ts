import test from 'node:test';
import assert from 'node:assert/strict';
import {
  sortChannelsForHome,
  classifyPlaybackError,
  filterChannels,
  formatAvailabilityDate,
  getChannelInitials,
  joinIptvCatalog,
  parseAvailableStreamsPayload,
  sortCategoriesForFilterBar,
} from './iptvData';
import type { PlayableChannel } from '../types/iptv';

const baseInput = {
  categories: [
    { id: 'news', name: 'News' },
    { id: 'sports', name: 'Sports' },
    { id: 'weather', name: 'Weather' },
    { id: 'documentary', name: 'Documentary' },
  ],
  countries: [
    { code: 'US', name: 'United States', languages: ['eng'], flag: '🇺🇸' },
    { code: 'JP', name: 'Japan', languages: ['jpn'], flag: '🇯🇵' },
    { code: 'GB', name: 'United Kingdom', languages: ['eng'], flag: '🇬🇧' },
  ],
  blocklist: [{ channel: 'blocked.us', reason: 'dmca' }],
  feeds: [
    { id: 'alpha.us-main', channel: 'alpha.us', name: 'Main', languages: ['eng'] },
    { id: 'beta.jp-main', channel: 'beta.jp', name: 'Main', languages: ['jpn'] },
  ],
  channels: [
    {
      id: 'alpha.us',
      name: 'Alpha News',
      alt_names: ['Alpha 24/7'],
      country: 'US',
      categories: ['news'],
    },
    {
      id: 'nostream.gb',
      name: 'Silent Channel',
      country: 'GB',
      categories: ['documentary'],
    },
    {
      id: 'blocked.us',
      name: 'Blocked Sports',
      country: 'US',
      categories: ['sports'],
    },
    {
      id: 'nsfw.us',
      name: 'Adult Feed',
      country: 'US',
      categories: ['entertainment'],
      is_nsfw: true,
    },
    {
      id: 'beta.jp',
      name: 'Beta Sports',
      country: 'JP',
      categories: ['sports'],
    },
  ],
  streams: [
    {
      channel: 'alpha.us',
      feed: 'alpha.us-main',
      url: 'http://example.com/alpha-low.m3u8',
      quality: '480p',
    },
    {
      channel: 'alpha.us',
      feed: 'alpha.us-main',
      url: 'https://example.com/alpha-hd.m3u8',
      quality: '1080p',
    },
    {
      channel: 'alpha.us',
      url: 'https://example.com/alpha-hd.m3u8',
      quality: '1080p',
    },
    {
      channel: 'blocked.us',
      url: 'https://example.com/blocked.m3u8',
      quality: '720p',
    },
    {
      channel: 'beta.jp',
      feed: 'beta.jp-main',
      url: 'https://example.com/beta.m3u8',
      quality: '720p',
    },
    {
      channel: 'orphan.xx',
      url: 'https://example.com/orphan.m3u8',
      quality: '720p',
    },
    {
      channel: null,
      url: 'https://example.com/unlinked.m3u8',
    },
  ],
  logos: [
    {
      channel: 'alpha.us',
      url: 'http://cdn.example.com/alpha-http.jpg',
      format: 'JPEG',
    },
    {
      channel: 'alpha.us',
      url: 'https://cdn.example.com/alpha.png',
      format: 'PNG',
      width: 400,
    },
    {
      channel: 'blocked.us',
      url: 'https://cdn.example.com/blocked.png',
    },
  ],
};

test('joinIptvCatalog excludes blocklisted, nsfw, and streamless channels', () => {
  const catalog = joinIptvCatalog(baseInput);
  const ids = catalog.channels.map((c) => c.id);

  assert.equal(ids.includes('alpha.us'), true);
  assert.equal(ids.includes('beta.jp'), true);
  assert.equal(ids.includes('nostream.gb'), false);
  assert.equal(ids.includes('blocked.us'), false);
  assert.equal(ids.includes('nsfw.us'), false);
  assert.equal(catalog.channels.length, 2);
  assert.equal(catalog.blockedCount, 1);
});

test('joinIptvCatalog deduplicates streams, prioritizes HTTPS & quality, and prefers HTTPS PNG logos', () => {
  const catalog = joinIptvCatalog(baseInput);
  const alpha = catalog.channelById.get('alpha.us');

  assert.ok(alpha);
  assert.equal(alpha.streams.length, 2);
  assert.equal(alpha.streams[0].url, 'https://example.com/alpha-hd.m3u8');
  assert.equal(alpha.streams[0].isHttps, true);
  assert.equal(alpha.streams[1].url, 'http://example.com/alpha-low.m3u8');
  assert.equal(alpha.logoUrl, 'https://cdn.example.com/alpha.png');
  assert.equal(alpha.countryName, 'United States');
  assert.deepEqual(alpha.categoryNames, ['News']);
  assert.deepEqual(alpha.feedLanguages, ['eng']);
});

test('filterChannels filters by search, country, category, and language (single & multi)', () => {
  const catalog = joinIptvCatalog(baseInput);

  assert.equal(filterChannels(catalog.channels, { search: 'alpha 24/7' }).length, 1);
  assert.equal(filterChannels(catalog.channels, { country: 'JP' })[0].id, 'beta.jp');
  assert.equal(filterChannels(catalog.channels, { countries: ['US', 'JP'] }).length, 2);
  assert.equal(filterChannels(catalog.channels, { countries: [] }).length, 2);
  assert.equal(filterChannels(catalog.channels, { category: 'sports' })[0].id, 'beta.jp');
  assert.equal(filterChannels(catalog.channels, { language: 'jpn' })[0].id, 'beta.jp');
  assert.equal(filterChannels(catalog.channels, { languages: ['eng', 'jpn'] }).length, 2);
  assert.equal(
    filterChannels(catalog.channels, { countries: ['US'], languages: ['jpn'] }).length,
    0
  );
  assert.equal(
    filterChannels(catalog.channels, { countries: ['US', 'JP'], languages: ['eng'] }).length,
    1
  );
  assert.equal(filterChannels(catalog.channels, { search: 'nonexistent' }).length, 0);
});

test('sortChannelsForHome prioritizes English feeds without penalizing country', () => {
  const catalog = joinIptvCatalog(baseInput);
  const ranked = sortChannelsForHome([...catalog.channels].reverse());
  assert.equal(ranked[0].id, 'alpha.us');
  assert.deepEqual(catalog.channelById.get('beta.jp')?.feedLanguages, ['jpn']);
  const bull = { ...catalog.channelById.get('beta.jp')!, id: 'bull.se', name: 'BULL', countryCode: 'SE', countryName: 'Sweden', feedLanguages: ['eng'] };
  assert.equal(sortChannelsForHome([...catalog.channels, bull])[0].id, 'bull.se');
});

test('getChannelInitials produces concise uppercase badges', () => {
  assert.equal(getChannelInitials('Alpha News'), 'AN');
  assert.equal(getChannelInitials('CNN'), 'CN');
  assert.equal(getChannelInitials('  BBC  World  Service '), 'BW');
  assert.equal(getChannelInitials('***'), 'TV');
});

test('classifyPlaybackError identifies mixed content and geo-block errors', () => {
  const mixed = classifyPlaybackError({
    streamUrl: 'http://stream.example.com/live.m3u8',
    pageProtocol: 'https:',
  });
  assert.equal(mixed.kind, 'mixed-content');

  const restricted = classifyPlaybackError({
    streamUrl: 'https://stream.example.com/live.m3u8',
    pageProtocol: 'https:',
    httpStatus: 403,
  });
  assert.equal(restricted.kind, 'geo-or-offline');

  const fallback = classifyPlaybackError({
    streamUrl: 'https://stream.example.com/live.m3u8',
    pageProtocol: 'https:',
  });
  assert.equal(fallback.kind, 'cors-or-network');
});

test('sortCategoriesForFilterBar puts news/sports/documentary ahead of weather', () => {
  const sorted = sortCategoriesForFilterBar(baseInput.categories);
  assert.deepEqual(
    sorted.map((c) => c.id),
    ['news', 'sports', 'documentary', 'weather']
  );
});

test('parseAvailableStreamsPayload supports flat arrays, wrapped objects, and rejects invalid inputs', () => {
  const flat = parseAvailableStreamsPayload([
    'https://example.com/a.m3u8',
    '  https://example.com/a.m3u8  ',
    'not-a-url',
    'http://example.com/b.m3u8',
  ]);
  assert.ok(flat);
  assert.equal(flat.totalVerified, 2);
  assert.equal(flat.updatedAt, null);
  assert.equal(flat.urls.has('https://example.com/a.m3u8'), true);
  assert.equal(flat.urls.has('http://example.com/b.m3u8'), true);

  const wrapped = parseAvailableStreamsPayload({
    updatedAt: '2026-12-20T08:00:00Z',
    streams: [
      { url: 'https://example.com/c.m3u8' },
      'https://example.com/d.m3u8',
    ],
  });
  assert.ok(wrapped);
  assert.equal(wrapped.updatedAt, '2026-12-20T08:00:00Z');
  assert.equal(wrapped.totalVerified, 2);

  const botOutput = parseAvailableStreamsPayload({
    updatedAt: '2026-12-21T03:00:00Z',
    totalChecked: 100,
    totalAvailable: 2,
    availableUrls: ['https://example.com/e.m3u8', 'https://example.com/f.m3u8'],
  });
  assert.ok(botOutput);
  assert.equal(botOutput.updatedAt, '2026-12-21T03:00:00Z');
  assert.equal(botOutput.totalVerified, 2);

  assert.equal(parseAvailableStreamsPayload(null), null);
  assert.equal(parseAvailableStreamsPayload({ foo: 'bar' }), null);
  assert.equal(parseAvailableStreamsPayload('<html>nope</html>'), null);
});

test('joinIptvCatalog and filterChannels honor availability data and prioritize online streams', () => {
  const availability = parseAvailableStreamsPayload({
    updatedAt: '2026-12-20T08:00:00Z',
    streams: ['http://example.com/alpha-low.m3u8', 'https://example.com/beta.m3u8'],
  });
  const catalog = joinIptvCatalog({ ...baseInput, availability });

  assert.equal(catalog.availability.loaded, true);
  assert.equal(catalog.availability.onlineChannelCount, 2);
  assert.equal(catalog.availability.updatedAt, '2026-12-20T08:00:00Z');

  // Online stream is prioritized first even though the offline stream is HTTPS/1080p
  const alpha = catalog.channelById.get('alpha.us');
  assert.ok(alpha);
  assert.equal(alpha.hasOnlineStream, true);
  assert.equal(alpha.onlineStreamCount, 1);
  assert.equal(alpha.streams[0].url, 'http://example.com/alpha-low.m3u8');
  assert.equal(alpha.streams[0].isOnline, true);
  assert.equal(alpha.streams[1].isOnline, false);

  // Filter hides offline channels only when both availableOnly and hasAvailabilityData are true
  const partialAvailability = parseAvailableStreamsPayload(['https://example.com/beta.m3u8']);
  const partialCatalog = joinIptvCatalog({ ...baseInput, availability: partialAvailability });
  assert.equal(partialCatalog.channels[0].id, 'beta.jp');
  assert.equal(
    filterChannels(partialCatalog.channels, { availableOnly: true, hasAvailabilityData: true })
      .length,
    1
  );
  assert.equal(
    filterChannels(partialCatalog.channels, { availableOnly: false, hasAvailabilityData: true })
      .length,
    2
  );
  assert.equal(
    filterChannels(partialCatalog.channels, { availableOnly: true, hasAvailabilityData: false })
      .length,
    2
  );
});

test('formatAvailabilityDate formats valid ISO dates and returns null for invalid values', () => {
  assert.ok(formatAvailabilityDate('2026-12-20T08:00:00Z'));
  assert.equal(formatAvailabilityDate(null), null);
  assert.equal(formatAvailabilityDate('not-a-date'), null);
});


test('Talk & Podcasts is an additive discovery filter that preserves original categories', () => {
  const talkChannel = {
    id: 'studio.us',
    name: 'Studio Interview',
    altNames: [],
    countryCode: 'US',
    countryName: 'United States',
    countryFlag: '🇺🇸',
    languages: ['eng'],
    categories: ['entertainment'],
    categoryNames: ['Entertainment'],
    logoUrl: null,
    streams: [],
    hasHttpsStream: true,
    website: null,
    network: 'The Conversation Network',
  } as PlayableChannel;
  const musicChannel = {
    ...talkChannel,
    id: 'music.us',
    name: 'Music Television',
    categories: ['music'],
    categoryNames: ['Music'],
    network: null,
  } as PlayableChannel;

  assert.deepEqual(filterChannels([talkChannel, musicChannel], { category: 'entertainment' }), [talkChannel]);
  assert.deepEqual(filterChannels([talkChannel, musicChannel], { category: 'talk-podcasts' }), [talkChannel]);
  assert.deepEqual(filterChannels([talkChannel, musicChannel], { category: 'music' }), [musicChannel]);
});
