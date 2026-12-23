import assert from 'node:assert/strict';
import test from 'node:test';
import {
  filterChannels,
  isPlayableHttpUrl,
  joinIptvCatalog,
  parseAvailableStreamsPayload,
} from '../src/lib/iptvData';

test('isPlayableHttpUrl accepts HTTP and HTTPS URLs but rejects invalid values', () => {
  assert.equal(isPlayableHttpUrl('https://example.com/live.m3u8'), true);
  assert.equal(isPlayableHttpUrl('HTTP://example.com/live'), true);
  assert.equal(isPlayableHttpUrl('  '), false);
  assert.equal(isPlayableHttpUrl('ftp://example.com/live'), false);
  assert.equal(isPlayableHttpUrl(null), false);
});

test('parseAvailableStreamsPayload accepts URL strings and objects, trims and deduplicates', () => {
  const parsed = parseAvailableStreamsPayload({
    updatedAt: ' 2026-12-20 ',
    streams: [
      'https://example.com/a.m3u8',
      { url: 'https://example.com/a.m3u8' },
      { url: ' https://example.com/b.m3u8 ' },
      { url: 'not-a-url' },
      null,
    ],
  });

  assert.ok(parsed);
  assert.equal(parsed.updatedAt, '2026-12-20');
  assert.equal(parsed.totalVerified, 2);
  assert.deepEqual([...parsed.urls], [
    'https://example.com/a.m3u8',
    'https://example.com/b.m3u8',
  ]);
});

test('parseAvailableStreamsPayload returns null for unsupported payloads', () => {
  assert.equal(parseAvailableStreamsPayload({ streams: 'not-an-array' }), null);
  assert.equal(parseAvailableStreamsPayload(null), null);
});

test('joinIptvCatalog excludes blocked and NSFW channels and deduplicates streams', () => {
  const catalog = joinIptvCatalog({
    channels: [
      { id: 'safe', name: 'Safe Channel', country: 'US', categories: ['news'] },
      { id: 'blocked', name: 'Blocked Channel', country: 'US' },
      { id: 'adult', name: 'Adult Channel', country: 'US', is_nsfw: true },
    ],
    streams: [
      { channel: 'safe', url: 'https://example.com/live.m3u8', quality: '720p' },
      { channel: 'safe', url: 'https://example.com/live.m3u8', quality: '720p' },
      { channel: 'blocked', url: 'https://example.com/blocked.m3u8' },
      { channel: 'adult', url: 'https://example.com/adult.m3u8' },
    ],
    logos: [],
    categories: [{ id: 'news', name: 'News' }],
    countries: [{ code: 'US', name: 'United States', languages: ['eng'], flag: '🇺🇸' }],
    blocklist: [{ channel: 'blocked', reason: 'test fixture' }],
  });

  assert.deepEqual(catalog.channels.map((channel) => channel.id), ['safe']);
  assert.equal(catalog.channels[0].streams.length, 1);
  assert.equal(catalog.channels[0].categoryNames[0], 'News');
  assert.equal(catalog.blockedCount, 1);
});


test('Talk & Podcasts discovery filtering overlaps with original IPTV categories', async () => {
  const { getDiscoveryCategories } = await import('../src/lib/discoveryCategories');
  const catalog = joinIptvCatalog({
    channels: [
      { id: 'talk', name: 'Studio Interview', country: 'US', categories: ['entertainment'] },
      { id: 'music', name: 'Music Television', country: 'US', categories: ['music'] },
    ],
    streams: [
      { channel: 'talk', url: 'https://example.com/talk.m3u8' },
      { channel: 'music', url: 'https://example.com/music.m3u8' },
    ],
    logos: [],
    categories: [
      { id: 'entertainment', name: 'Entertainment' },
      { id: 'music', name: 'Music' },
    ],
    countries: [{ code: 'US', name: 'United States', languages: ['eng'], flag: '🇺🇸' }],
    blocklist: [],
  });

  assert.deepEqual(getDiscoveryCategories(catalog.channels), [
    { id: 'talk-podcasts', name: 'Talk & Podcasts' },
  ]);
  assert.deepEqual(filterChannels(catalog.channels, { category: 'talk-podcasts' }).map((item) => item.id), ['talk']);
  assert.deepEqual(filterChannels(catalog.channels, { category: 'entertainment' }).map((item) => item.id), ['talk']);
  assert.deepEqual(filterChannels(catalog.channels, { category: 'music' }).map((item) => item.id), ['music']);
});
