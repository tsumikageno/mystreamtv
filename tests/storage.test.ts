import assert from 'node:assert/strict';
import test from 'node:test';
import {
  loadFavorites,
  normalizeCountryCodes,
  normalizeLanguageCodes,
  recordRecentId,
  saveFavorites,
  toggleFavoriteId,
  type StorageAdapter,
} from '../src/lib/storage';

class MemoryStorage implements StorageAdapter {
  private values = new Map<string, string>();

  getItem(key: string): string | null {
    return this.values.get(key) ?? null;
  }

  setItem(key: string, value: string): void {
    this.values.set(key, value);
  }

  removeItem(key: string): void {
    this.values.delete(key);
  }
}

test('toggleFavoriteId adds a new favorite to the front', () => {
  assert.deepEqual(toggleFavoriteId(['one', 'two'], 'three'), ['three', 'one', 'two']);
});

test('toggleFavoriteId removes an existing favorite without changing other order', () => {
  assert.deepEqual(toggleFavoriteId(['one', 'two', 'three'], 'two'), ['one', 'three']);
});

test('recordRecentId moves a repeated channel to the front and removes duplicates', () => {
  assert.deepEqual(recordRecentId(['one', 'two', 'three'], 'two'), ['two', 'one', 'three']);
});

test('saveFavorites and loadFavorites round-trip unique IDs', () => {
  const storage = new MemoryStorage();
  saveFavorites(['one', 'two', 'one'], storage);
  assert.deepEqual(loadFavorites(storage), ['one', 'two']);
});

test('loadFavorites safely handles malformed JSON', () => {
  const storage = new MemoryStorage();
  storage.setItem('mystreamtv:favorites', '{not-json');
  assert.deepEqual(loadFavorites(storage), []);
});

test('normalizeCountryCodes trims, uppercases, removes ALL and duplicates', () => {
  assert.deepEqual(normalizeCountryCodes([' us ', 'US', 'all', '', 'gb']), ['US', 'GB']);
});

test('normalizeCountryCodes supports the legacy single-country setting', () => {
  assert.deepEqual(normalizeCountryCodes(undefined, 'ph'), ['PH']);
});

test('normalizeLanguageCodes trims, lowercases, removes ALL and duplicates', () => {
  assert.deepEqual(normalizeLanguageCodes([' EN ', 'en', 'ALL', 'fil']), ['en', 'fil']);
});
