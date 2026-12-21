import test from 'node:test';
import assert from 'node:assert/strict';
import { buildM3uFilename, serializeChannelsToM3u } from './m3uExport';
import { parseM3uPlaylist } from './m3uParser';
import type { PlayableChannel } from '../types/iptv';

const channels: PlayableChannel[] = [
  {
    id: 'BBCNews.uk',
    name: 'BBC "World" News',
    altNames: [],
    countryCode: 'GB',
    countryName: 'United Kingdom',
    countryFlag: '🇬🇧',
    languages: ['eng'],
    categories: ['news'],
    categoryNames: ['News'],
    logoUrl: 'https://img.example.com/bbc.png',
    streams: [
      {
        url: 'http://insecure.example.com/bbc.m3u8',
        title: 'SD',
        quality: '480p',
        feed: null,
        isHttps: false,
        isHls: true,
        isOnline: false,
      },
      {
        url: 'https://cdn.example.com/bbc-hd.m3u8',
        title: 'HD',
        quality: '1080p',
        feed: null,
        isHttps: true,
        isHls: true,
        isOnline: true,
        referrer: 'https://bbc.example.com/',
        userAgent: 'CustomPlayer/1.0',
      },
    ],
    hasHttpsStream: true,
    hasOnlineStream: true,
    onlineStreamCount: 1,
    website: null,
    network: null,
  },
  {
    id: 'custom:pl1:sports-1',
    name: 'Local Sports',
    altNames: ['sports-hd'],
    countryCode: 'US',
    countryName: 'United States',
    countryFlag: '🇺🇸',
    languages: ['eng'],
    categories: ['sports'],
    categoryNames: ['Sports'],
    logoUrl: null,
    streams: [
      {
        url: 'https://sports.example.com/live.m3u8',
        title: '',
        quality: null,
        feed: null,
        isHttps: true,
        isHls: true,
      },
    ],
    hasHttpsStream: true,
    isCustom: true,
    playlistId: 'pl1',
    playlistName: 'My Sports',
    website: null,
    network: 'My Sports',
  },
];

test('serializeChannelsToM3u outputs valid extended M3U preferring online HTTPS stream', () => {
  const result = serializeChannelsToM3u(channels, { preferOnline: true });
  assert.equal(result.exportedChannelCount, 2);
  assert.equal(result.exportedStreamCount, 2);
  assert.ok(result.content.startsWith('#EXTM3U\n'));
  assert.ok(result.content.includes('tvg-id="BBCNews.uk"'));
  assert.ok(result.content.includes('tvg-name="BBC \'World\' News"'));
  assert.ok(result.content.includes('tvg-logo="https://img.example.com/bbc.png"'));
  assert.ok(result.content.includes('group-title="News"'));
  assert.ok(result.content.includes('#EXTVLCOPT:http-user-agent=CustomPlayer/1.0'));
  assert.ok(result.content.includes('#EXTVLCOPT:http-referrer=https://bbc.example.com/'));
  assert.ok(result.content.includes('https://cdn.example.com/bbc-hd.m3u8'));
  assert.ok(!result.content.includes('http://insecure.example.com/bbc.m3u8'));
  assert.ok(result.content.includes('tvg-id="sports-hd"'));
});

test('serializeChannelsToM3u supports all streams mode and round-trips through parseM3uPlaylist', () => {
  const exported = serializeChannelsToM3u(channels, { streamMode: 'all' });
  assert.equal(exported.exportedStreamCount, 3);

  const reparsed = parseM3uPlaylist(exported.content, { id: 'reimport', name: 'Exported' });
  assert.equal(reparsed.length, 2);
  assert.equal(reparsed[0].streams.length, 2);
  assert.equal(reparsed[0].streams[1].referrer, 'https://bbc.example.com/');
  assert.equal(reparsed[0].streams[1].userAgent, 'CustomPlayer/1.0');
  assert.equal(reparsed[1].name, 'Local Sports');
});

test('buildM3uFilename builds clean slugged filename with date', () => {
  assert.equal(
    buildM3uFilename('live', 'Philippines · News', new Date('2026-12-21T00:00:00Z')),
    'mystreamtv-live-philippines-news-2026-12-21.m3u'
  );
  assert.equal(
    buildM3uFilename('favorites', null, new Date('2026-12-21T00:00:00Z')),
    'mystreamtv-favorites-2026-12-21.m3u'
  );
});
