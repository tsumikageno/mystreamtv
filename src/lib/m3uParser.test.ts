import test from 'node:test';
import assert from 'node:assert/strict';
import {
  derivePlaylistNameFromFilename,
  derivePlaylistNameFromUrl,
  parseM3uPlaylist,
} from './m3uParser';

const SAMPLE_M3U = `#EXTM3U
#EXTINF:-1 tvg-id="sports1.us" tvg-name="Sports One" tvg-logo="https://cdn.example.com/s1.png" group-title="Sports;Live" tvg-country="US" tvg-language="eng",Sports One HD
#EXTVLCOPT:http-user-agent=MyTV/2.0
#EXTVLCOPT:http-referrer=https://origin.example.com/
https://live.example.com/sports1-hd.m3u8
#EXTINF:-1 tvg-id="sports1.us" tvg-logo="https://cdn.example.com/s1.png" group-title="Sports",Sports One Backup
https://live.example.com/sports1-sd.m3u8
#EXTINF:-1 tvg-id="bad.stream",Ignored RTSP
rtsp://invalid.example.com/stream
#EXTINF:-1 tvg-logo="http://insecure-logo" group-title="News, World",Channel "Quoted", News
http://plain.example.com/news.m3u8
#EXTINF:-1 tvg-id="sports1.us",Sports One Duplicate
https://live.example.com/sports1-hd.m3u8
`;

test('parseM3uPlaylist parses EXTINF metadata, EXTVLCOPT headers, groups feeds, deduplicates URLs, and skips non-HTTP streams', () => {
  const channels = parseM3uPlaylist(SAMPLE_M3U, { id: 'pl-1', name: 'My Custom List' });

  assert.equal(channels.length, 2);

  const sports = channels[0];
  assert.equal(sports.id.startsWith('custom:pl-1:'), true);
  assert.equal(sports.name, 'Sports One HD');
  assert.equal(sports.isCustom, true);
  assert.equal(sports.playlistId, 'pl-1');
  assert.equal(sports.playlistName, 'My Custom List');
  assert.equal(sports.countryCode, 'US');
  assert.deepEqual(sports.languages, ['eng']);
  assert.deepEqual(sports.categories, ['sports', 'live']);
  assert.deepEqual(sports.categoryNames, ['Sports', 'Live']);
  assert.equal(sports.logoUrl, 'https://cdn.example.com/s1.png');
  assert.equal(sports.streams.length, 2);
  assert.equal(sports.streams[0].url, 'https://live.example.com/sports1-hd.m3u8');
  assert.equal(sports.streams[0].userAgent, 'MyTV/2.0');
  assert.equal(sports.streams[0].referrer, 'https://origin.example.com/');
  assert.equal(sports.streams[1].url, 'https://live.example.com/sports1-sd.m3u8');

  const news = channels[1];
  assert.equal(news.name, 'Channel "Quoted", News');
  assert.deepEqual(news.categories, ['news', 'world']);
  assert.equal(news.hasHttpsStream, false);
  assert.equal(news.streams[0].isHls, true);
});

test('parseM3uPlaylist handles bare URLs without EXTINF gracefully', () => {
  const channels = parseM3uPlaylist(
    'https://cdn.example.com/live/movie_channel.m3u8\n',
    { id: 'pl-2', name: 'Bare List' }
  );
  assert.equal(channels.length, 1);
  assert.equal(channels[0].name, 'movie channel');
  assert.deepEqual(channels[0].categoryNames, ['Custom']);
});

test('derivePlaylistName helpers clean filenames and URLs', () => {
  assert.equal(derivePlaylistNameFromFilename('my_sports-list.m3u8'), 'my sports list');
  assert.equal(
    derivePlaylistNameFromUrl('https://example.com/lists/world_tv.m3u'),
    'world tv'
  );
});
