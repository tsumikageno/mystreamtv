import test from 'node:test';
import assert from 'node:assert/strict';
import {
  classifyPlaybackError,
  filterChannels,
  getChannelInitials,
  joinIptvCatalog,
  sortCategoriesForFilterBar,
} from './iptvData';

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
      url: 'http://example.com/alpha-low.m3u8',
      quality: '480p',
    },
    {
      channel: 'alpha.us',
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
});

test('filterChannels filters by search, country, category, and language', () => {
  const catalog = joinIptvCatalog(baseInput);

  assert.equal(filterChannels(catalog.channels, { search: 'alpha 24/7' }).length, 1);
  assert.equal(filterChannels(catalog.channels, { country: 'JP' })[0].id, 'beta.jp');
  assert.equal(filterChannels(catalog.channels, { category: 'sports' })[0].id, 'beta.jp');
  assert.equal(filterChannels(catalog.channels, { language: 'jpn' })[0].id, 'beta.jp');
  assert.equal(filterChannels(catalog.channels, { search: 'nonexistent' }).length, 0);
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
