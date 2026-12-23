import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BACKUP_APP_ID,
  BACKUP_SCHEMA_VERSION,
  buildBackupFilename,
  mergeSettingsBackup,
  parseSettingsBackup,
  serializeSettingsBackup,
  type CurrentAppState,
} from './backup';
import type { CustomPlaylist, PlayableChannel } from '../types/iptv';

function makeChannel(id: string, name: string, url: string): PlayableChannel {
  return {
    id,
    name,
    altNames: [],
    countryCode: 'US',
    countryName: 'United States',
    countryFlag: '🇺🇸',
    languages: ['eng'],
    categories: ['news'],
    categoryNames: ['News'],
    logoUrl: 'https://example.com/logo.png',
    streams: [
      {
        url,
        title: '',
        quality: null,
        feed: null,
        isHttps: true,
        isHls: true,
      },
    ],
    hasHttpsStream: true,
    isCustom: true,
    playlistId: 'pl-1',
    playlistName: 'My List',
    website: null,
    network: 'My List',
  };
}

function makePlaylist(id: string, name: string, sourceUrl: string | null = null): CustomPlaylist {
  const ch = makeChannel(`custom:${id}:ch-1`, `${name} Ch`, 'https://example.com/live.m3u8');
  return {
    id,
    name,
    source: sourceUrl ? 'url' : 'file',
    sourceUrl,
    enabled: true,
    addedAt: 1000,
    updatedAt: 2000,
    channelCount: 1,
    channels: [ch],
  };
}

const sampleState: CurrentAppState = {
  settings: {
    defaultCountries: ['PH', 'US'],
    defaultLanguages: ['eng', 'tgl'],
    autoPlay: false,
    captionsEnabled: true,
    autoAdvanceOnError: true,
    showAvailableOnly: true,
    proxyEnabled: true,
    proxyBaseUrl: 'https://proxy.example.workers.dev',
  },
  favorites: ['ch-a', 'ch-b', 'ch-a'],
  recent: ['ch-r1', 'ch-r2'],
  dismissedChannelIds: ['opa.cr'],
  unavailableChannelIds: ['dating-naked.uk'],
  sidebarCollapsed: true,
  customPlaylists: [makePlaylist('pl-1', 'Sports', 'https://example.com/sports.m3u')],
};

test('serializeSettingsBackup and parseSettingsBackup round-trip cleanly', () => {
  const json = serializeSettingsBackup(sampleState, '2026-12-21T00:00:00.000Z');
  const parsed = parseSettingsBackup(json);
  assert.equal(parsed.ok, true);
  if (!parsed.ok) return;

  assert.equal(parsed.backup.app, BACKUP_APP_ID);
  assert.equal(parsed.backup.version, BACKUP_SCHEMA_VERSION);
  assert.equal(parsed.backup.exportedAt, '2026-12-21T00:00:00.000Z');
  assert.deepEqual(parsed.backup.settings, sampleState.settings);
  assert.deepEqual(parsed.backup.favorites, ['ch-a', 'ch-b']);
  assert.deepEqual(parsed.backup.recent, ['ch-r1', 'ch-r2']);
  assert.deepEqual(parsed.backup.dismissedChannelIds, ['opa.cr']);
  assert.deepEqual(parsed.backup.unavailableChannelIds, ['dating-naked.uk']);
  assert.equal(json.includes('unavailablePinHash'), false);
  assert.equal(parsed.backup.sidebarCollapsed, true);
  assert.equal(parsed.backup.customPlaylists.length, 1);
  assert.equal(parsed.backup.customPlaylists[0].name, 'Sports');
});

test('parseSettingsBackup rejects empty, invalid JSON, and wrong app payloads', () => {
  assert.equal(parseSettingsBackup('').ok, false);
  assert.equal(parseSettingsBackup('{not json').ok, false);
  assert.equal(parseSettingsBackup('[]').ok, false);
  assert.equal(parseSettingsBackup(JSON.stringify({ app: 'other-app', settings: {} })).ok, false);
  assert.equal(parseSettingsBackup(JSON.stringify({ app: BACKUP_APP_ID })).ok, false);
  assert.equal(
    parseSettingsBackup(
      JSON.stringify({ app: BACKUP_APP_ID, version: 99, settings: {} })
    ).ok,
    false
  );
});

test('mergeSettingsBackup deduplicates favorites, recent, and URL playlists', () => {
  const current: CurrentAppState = {
    settings: {
      defaultCountries: [],
      defaultLanguages: [],
      autoPlay: true,
      captionsEnabled: false,
      autoAdvanceOnError: true,
      showAvailableOnly: true,
      proxyEnabled: false,
      proxyBaseUrl: '',
    },
    favorites: ['ch-b', 'ch-c'],
    recent: ['ch-r2', 'ch-r3'],
    dismissedChannelIds: ['old-hidden'],
    unavailableChannelIds: ['old-unavailable'],
    sidebarCollapsed: false,
    customPlaylists: [
      makePlaylist('pl-old', 'Old Sports', 'https://example.com/sports.m3u'),
      makePlaylist('pl-local', 'Local File List', null),
    ],
  };

  const parsed = parseSettingsBackup(serializeSettingsBackup(sampleState));
  assert.equal(parsed.ok, true);
  if (!parsed.ok) return;

  const merged = mergeSettingsBackup(current, parsed.backup);
  assert.deepEqual(merged.favorites, ['ch-a', 'ch-b', 'ch-c']);
  assert.deepEqual(merged.recent, ['ch-r1', 'ch-r2', 'ch-r3']);
  assert.deepEqual(merged.dismissedChannelIds, ['opa.cr', 'old-hidden']);
  assert.deepEqual(merged.unavailableChannelIds, ['dating-naked.uk', 'old-unavailable']);
  assert.deepEqual(merged.settings.defaultCountries, ['PH', 'US']);
  assert.deepEqual(merged.settings.defaultLanguages, ['eng', 'tgl']);
  assert.equal(merged.customPlaylists.length, 2);
  const sports = merged.customPlaylists.find((p) => p.sourceUrl === 'https://example.com/sports.m3u');
  assert.equal(sports?.name, 'Sports');
});

test('parseSettingsBackup migrates legacy single defaultCountry and defaultLanguage', () => {
  const legacy = JSON.stringify({
    app: BACKUP_APP_ID,
    version: 1,
    settings: { defaultCountry: 'PH', defaultLanguage: 'tgl', autoPlay: true },
  });
  const parsed = parseSettingsBackup(legacy);
  assert.equal(parsed.ok, true);
  if (!parsed.ok) return;
  assert.deepEqual(parsed.backup.settings.defaultCountries, ['PH']);
  assert.deepEqual(parsed.backup.settings.defaultLanguages, ['tgl']);
  assert.equal(parsed.backup.settings.autoAdvanceOnError, true);
});

test('buildBackupFilename formats ISO date', () => {
  assert.equal(
    buildBackupFilename(new Date('2026-12-21T15:30:00Z')),
    'mystreamtv-backup-2026-12-21.json'
  );
});
