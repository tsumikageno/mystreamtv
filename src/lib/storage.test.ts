import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_SETTINGS,
  MAX_RECENT_CHANNELS,
  loadCustomPlaylists,
  loadFavorites,
  loadRecent,
  loadSettings,
  loadSidebarCollapsed,
  recordRecentId,
  saveCustomPlaylists,
  saveFavorites,
  saveRecent,
  saveSettings,
  saveSidebarCollapsed,
  toggleFavoriteId,
  type StorageAdapter,
} from './storage';

function createMemoryStorage(): StorageAdapter {
  const map = new Map<string, string>();
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => {
      map.set(key, value);
    },
    removeItem: (key) => {
      map.delete(key);
    },
  };
}

test('favorites toggle and persist cleanly', () => {
  const store = createMemoryStorage();
  assert.deepEqual(loadFavorites(store), []);

  let favs = toggleFavoriteId([], 'ch1');
  favs = toggleFavoriteId(favs, 'ch2');
  saveFavorites(favs, store);
  assert.deepEqual(loadFavorites(store), ['ch2', 'ch1']);

  favs = toggleFavoriteId(favs, 'ch2');
  saveFavorites(favs, store);
  assert.deepEqual(loadFavorites(store), ['ch1']);
});

test('recent channels deduplicate, move to front, and cap at max', () => {
  const store = createMemoryStorage();
  let recent: string[] = [];
  for (let i = 0; i < MAX_RECENT_CHANNELS + 5; i += 1) {
    recent = recordRecentId(recent, `ch-${i}`);
  }
  saveRecent(recent, store);
  const loaded = loadRecent(store);
  assert.equal(loaded.length, MAX_RECENT_CHANNELS);
  assert.equal(loaded[0], `ch-${MAX_RECENT_CHANNELS + 4}`);

  const promoted = recordRecentId(loaded, loaded[5]);
  assert.equal(promoted[0], loaded[5]);
  assert.equal(promoted.length, MAX_RECENT_CHANNELS);
});

test('settings load defaults and persist updates', () => {
  const store = createMemoryStorage();
  assert.deepEqual(loadSettings(store), DEFAULT_SETTINGS);
  assert.equal(DEFAULT_SETTINGS.autoAdvanceOnError, true);
  assert.equal(DEFAULT_SETTINGS.showAvailableOnly, true);
  assert.equal(DEFAULT_SETTINGS.proxyEnabled, false);
  assert.equal(DEFAULT_SETTINGS.proxyBaseUrl, '');

  const custom = {
    defaultCountries: ['PH', 'US'],
    defaultLanguages: ['eng', 'tgl'],
    autoPlay: false,
    captionsEnabled: true,
    autoAdvanceOnError: false,
    showAvailableOnly: false,
    proxyEnabled: true,
    proxyBaseUrl: 'https://my-proxy.workers.dev',
  };
  saveSettings(custom, store);
  assert.deepEqual(loadSettings(store), custom);

  // Older saved settings with single defaultCountry/defaultLanguage migrate cleanly
  store.setItem(
    'mystreamtv:settings',
    JSON.stringify({ defaultCountry: 'JP', defaultLanguage: 'jpn', autoPlay: true })
  );
  assert.deepEqual(loadSettings(store), {
    defaultCountries: ['JP'],
    defaultLanguages: ['jpn'],
    autoPlay: true,
    captionsEnabled: false,
    autoAdvanceOnError: true,
    showAvailableOnly: true,
    proxyEnabled: false,
    proxyBaseUrl: '',
  });
});

test('sidebar collapsed state defaults to false and persists changes', () => {
  const store = createMemoryStorage();
  assert.equal(loadSidebarCollapsed(store), false);
  saveSidebarCollapsed(true, store);
  assert.equal(loadSidebarCollapsed(store), true);
  saveSidebarCollapsed(false, store);
  assert.equal(loadSidebarCollapsed(store), false);
});

test('custom playlists persist cleanly and handle quota errors', () => {
  const store = createMemoryStorage();
  assert.deepEqual(loadCustomPlaylists(store), []);

  const playlists = [
    {
      id: 'pl-1',
      name: 'My List',
      source: 'file' as const,
      sourceUrl: null,
      enabled: true,
      addedAt: 1,
      updatedAt: 1,
      channelCount: 0,
      channels: [],
    },
  ];
  assert.deepEqual(saveCustomPlaylists(playlists, store), { ok: true });
  assert.deepEqual(loadCustomPlaylists(store), playlists);

  const failingStore: StorageAdapter = {
    getItem: () => null,
    setItem: () => {
      throw new Error('QuotaExceededError');
    },
    removeItem: () => {},
  };
  const failed = saveCustomPlaylists(playlists, failingStore);
  assert.equal(failed.ok, false);
  assert.ok(failed.error);
});
