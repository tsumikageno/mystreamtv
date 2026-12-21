import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_SETTINGS,
  MAX_RECENT_CHANNELS,
  loadFavorites,
  loadRecent,
  loadSettings,
  loadSidebarCollapsed,
  recordRecentId,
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
  assert.equal(DEFAULT_SETTINGS.showAvailableOnly, true);

  const custom = {
    defaultCountry: 'US',
    defaultLanguage: 'eng',
    autoPlay: false,
    showAvailableOnly: false,
  };
  saveSettings(custom, store);
  assert.deepEqual(loadSettings(store), custom);

  // Older saved settings without showAvailableOnly default it to true
  store.setItem(
    'mystreamtv:settings',
    JSON.stringify({ defaultCountry: 'JP', defaultLanguage: 'jpn', autoPlay: true })
  );
  assert.deepEqual(loadSettings(store), {
    defaultCountry: 'JP',
    defaultLanguage: 'jpn',
    autoPlay: true,
    showAvailableOnly: true,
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
