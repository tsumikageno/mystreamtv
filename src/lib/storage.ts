import type { CustomPlaylist, HouseholdProfile, UserSettings } from '../types/iptv';

export const STORAGE_KEYS = {
  favorites: 'mystreamtv:favorites',
  recent: 'mystreamtv:recent',
  settings: 'mystreamtv:settings',
  sidebarCollapsed: 'mystreamtv:sidebarCollapsed',
  customPlaylists: 'mystreamtv:customPlaylists',
  profiles: 'mystreamtv:profiles',
  activeProfileId: 'mystreamtv:activeProfileId',
  dismissedChannels: 'mystreamtv:dismissedChannels',
} as const;

export const MAX_RECENT_CHANNELS = 24;
export const DEFAULT_UNAVAILABLE_PIN_HASH = '9af15b336e6a9619928537df30b2e6a2376569fcf9d7e773eccede65606529a0';

export const DEFAULT_SETTINGS: UserSettings = {
  defaultCountries: [],
  defaultLanguages: [],
  autoPlay: true,
  captionsEnabled: false,
  autoAdvanceOnError: true,
  showAvailableOnly: true,
  proxyEnabled: false,
  proxyBaseUrl: '',
};

export function normalizeCountryCodes(rawList: unknown, legacySingle?: unknown): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  if (Array.isArray(rawList)) {
    for (const item of rawList) {
      if (typeof item === 'string') {
        const code = item.trim().toUpperCase();
        if (code && code !== 'ALL' && !seen.has(code)) {
          seen.add(code);
          out.push(code);
        }
      }
    }
    return out;
  }
  if (typeof legacySingle === 'string') {
    const code = legacySingle.trim().toUpperCase();
    if (code && code !== 'ALL') {
      return [code];
    }
  }
  return out;
}

export function normalizeLanguageCodes(rawList: unknown, legacySingle?: unknown): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  if (Array.isArray(rawList)) {
    for (const item of rawList) {
      if (typeof item === 'string') {
        const code = item.trim().toLowerCase();
        if (code && code !== 'all' && !seen.has(code)) {
          seen.add(code);
          out.push(code);
        }
      }
    }
    return out;
  }
  if (typeof legacySingle === 'string') {
    const code = legacySingle.trim().toLowerCase();
    if (code && code !== 'all') {
      return [code];
    }
  }
  return out;
}

export interface StorageAdapter {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

function getDefaultStorage(): StorageAdapter | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    return null;
  }
  return null;
}

function readJsonArray(key: string, adapter: StorageAdapter | null): string[] {
  if (!adapter) return [];
  try {
    const raw = adapter.getItem(key);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is string => typeof item === 'string' && item.length > 0);
  } catch {
    return [];
  }
}

export function loadFavorites(adapter: StorageAdapter | null = getDefaultStorage()): string[] {
  return Array.from(new Set(readJsonArray(STORAGE_KEYS.favorites, adapter)));
}

export function saveFavorites(
  ids: string[],
  adapter: StorageAdapter | null = getDefaultStorage()
): void {
  if (!adapter) return;
  try {
    adapter.setItem(STORAGE_KEYS.favorites, JSON.stringify(Array.from(new Set(ids))));
  } catch {
    // Ignore storage quota errors
  }
}

export function toggleFavoriteId(ids: string[], channelId: string): string[] {
  if (ids.includes(channelId)) {
    return ids.filter((id) => id !== channelId);
  }
  return [channelId, ...ids];
}

export function loadRecent(adapter: StorageAdapter | null = getDefaultStorage()): string[] {
  return readJsonArray(STORAGE_KEYS.recent, adapter).slice(0, MAX_RECENT_CHANNELS);
}

export function saveRecent(
  ids: string[],
  adapter: StorageAdapter | null = getDefaultStorage()
): void {
  if (!adapter) return;
  try {
    adapter.setItem(STORAGE_KEYS.recent, JSON.stringify(ids.slice(0, MAX_RECENT_CHANNELS)));
  } catch {
    // Ignore storage quota errors
  }
}

export function recordRecentId(ids: string[], channelId: string): string[] {
  const next = [channelId, ...ids.filter((id) => id !== channelId)];
  return next.slice(0, MAX_RECENT_CHANNELS);
}

export function loadSettings(adapter: StorageAdapter | null = getDefaultStorage()): UserSettings {
  if (!adapter) return { ...DEFAULT_SETTINGS };
  try {
    const raw = adapter.getItem(STORAGE_KEYS.settings);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<UserSettings> & {
      defaultCountry?: unknown;
      defaultLanguage?: unknown;
    };
    return {
      defaultCountries: normalizeCountryCodes(parsed.defaultCountries, parsed.defaultCountry),
      defaultLanguages: normalizeLanguageCodes(parsed.defaultLanguages, parsed.defaultLanguage),
      autoPlay:
        typeof parsed.autoPlay === 'boolean' ? parsed.autoPlay : DEFAULT_SETTINGS.autoPlay,
      captionsEnabled:
        typeof parsed.captionsEnabled === 'boolean'
          ? parsed.captionsEnabled
          : DEFAULT_SETTINGS.captionsEnabled,
      autoAdvanceOnError:
        typeof parsed.autoAdvanceOnError === 'boolean'
          ? parsed.autoAdvanceOnError
          : DEFAULT_SETTINGS.autoAdvanceOnError,
      showAvailableOnly:
        typeof parsed.showAvailableOnly === 'boolean'
          ? parsed.showAvailableOnly
          : DEFAULT_SETTINGS.showAvailableOnly,
      proxyEnabled:
        typeof parsed.proxyEnabled === 'boolean'
          ? parsed.proxyEnabled
          : DEFAULT_SETTINGS.proxyEnabled,
      proxyBaseUrl:
        typeof parsed.proxyBaseUrl === 'string'
          ? parsed.proxyBaseUrl
          : DEFAULT_SETTINGS.proxyBaseUrl,
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(
  settings: UserSettings,
  adapter: StorageAdapter | null = getDefaultStorage()
): void {
  if (!adapter) return;
  try {
    adapter.setItem(STORAGE_KEYS.settings, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadSidebarCollapsed(
  adapter: StorageAdapter | null = getDefaultStorage()
): boolean {
  if (!adapter) return false;
  try {
    return adapter.getItem(STORAGE_KEYS.sidebarCollapsed) === 'true';
  } catch {
    return false;
  }
}

export function saveSidebarCollapsed(
  collapsed: boolean,
  adapter: StorageAdapter | null = getDefaultStorage()
): void {
  if (!adapter) return;
  try {
    adapter.setItem(STORAGE_KEYS.sidebarCollapsed, collapsed ? 'true' : 'false');
  } catch {
    // Ignore storage quota errors
  }
}

export function loadCustomPlaylists(
  adapter: StorageAdapter | null = getDefaultStorage()
): CustomPlaylist[] {
  if (!adapter) return [];
  try {
    const raw = adapter.getItem(STORAGE_KEYS.customPlaylists);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is CustomPlaylist =>
        Boolean(item) &&
        typeof item === 'object' &&
        typeof (item as CustomPlaylist).id === 'string' &&
        typeof (item as CustomPlaylist).name === 'string' &&
        Array.isArray((item as CustomPlaylist).channels)
    );
  } catch {
    return [];
  }
}

export function saveCustomPlaylists(
  playlists: CustomPlaylist[],
  adapter: StorageAdapter | null = getDefaultStorage()
): { ok: boolean; error?: string } {
  if (!adapter) {
    return { ok: false, error: 'Browser storage is unavailable.' };
  }
  try {
    adapter.setItem(STORAGE_KEYS.customPlaylists, JSON.stringify(playlists));
    return { ok: true };
  } catch {
    return {
      ok: false,
      error:
        'Playlist is too large for browser localStorage. Try a smaller playlist or remove unused playlists.',
    };
  }
}


export function createHouseholdProfile(name: string, now = Date.now()): HouseholdProfile {
  const cleanName = name.trim().slice(0, 32) || 'New Profile';
  return {
    id: `profile-${now.toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
    name: cleanName,
    color: '#06B6D4',
    favorites: [],
    recent: [],
    settings: { ...DEFAULT_SETTINGS, defaultCountries: [], defaultLanguages: [] },
    customPlaylists: [],
    dismissedChannelIds: [],
    unavailableChannelIds: [],
    unavailablePinHash: DEFAULT_UNAVAILABLE_PIN_HASH,
    createdAt: now,
    updatedAt: now,
  };
}

export function loadHouseholdProfiles(
  adapter: StorageAdapter | null = getDefaultStorage()
): HouseholdProfile[] {
  if (!adapter) return [createHouseholdProfile('My TV')];
  try {
    const raw = adapter.getItem(STORAGE_KEYS.profiles);
    if (raw) {
      const parsed: unknown = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        const profiles = parsed.filter((item): item is HouseholdProfile =>
          Boolean(item) && typeof item === 'object' &&
          typeof (item as HouseholdProfile).id === 'string' &&
          typeof (item as HouseholdProfile).name === 'string' &&
          Array.isArray((item as HouseholdProfile).favorites) &&
          Array.isArray((item as HouseholdProfile).recent) &&
          Array.isArray((item as HouseholdProfile).customPlaylists) &&
          Boolean((item as HouseholdProfile).settings)
        ).map((profile) => ({ ...profile, dismissedChannelIds: Array.isArray(profile.dismissedChannelIds) ? profile.dismissedChannelIds.filter((id) => typeof id === 'string') : [], unavailableChannelIds: Array.isArray(profile.unavailableChannelIds) ? Array.from(new Set(profile.unavailableChannelIds.filter((id) => typeof id === 'string'))) : [], unavailablePinHash: typeof profile.unavailablePinHash === 'string' && /^[a-f0-9]{64}$/i.test(profile.unavailablePinHash) ? profile.unavailablePinHash : DEFAULT_UNAVAILABLE_PIN_HASH }));
        if (profiles.length) return profiles;
      }
    }

    // One-time migration: preserve all existing single-user data in the first profile.
    const now = Date.now();
    const legacy = createHouseholdProfile('My TV', now);
    legacy.favorites = loadFavorites(adapter);
    legacy.recent = loadRecent(adapter);
    legacy.settings = loadSettings(adapter);
    legacy.customPlaylists = loadCustomPlaylists(adapter);
    adapter.setItem(STORAGE_KEYS.profiles, JSON.stringify([legacy]));
    adapter.setItem(STORAGE_KEYS.activeProfileId, legacy.id);
    return [legacy];
  } catch {
    return [createHouseholdProfile('My TV')];
  }
}

export function saveHouseholdProfiles(
  profiles: HouseholdProfile[],
  adapter: StorageAdapter | null = getDefaultStorage()
): { ok: boolean; error?: string } {
  if (!adapter) return { ok: false, error: 'Browser storage is unavailable.' };
  try {
    adapter.setItem(STORAGE_KEYS.profiles, JSON.stringify(profiles));
    return { ok: true };
  } catch {
    return { ok: false, error: 'Unable to save profiles. Browser storage may be full.' };
  }
}

export function loadActiveProfileId(
  profiles: HouseholdProfile[],
  adapter: StorageAdapter | null = getDefaultStorage()
): string {
  if (!adapter) return profiles[0]?.id ?? '';
  try {
    const stored = adapter.getItem(STORAGE_KEYS.activeProfileId);
    return profiles.some((profile) => profile.id === stored) ? stored! : profiles[0]?.id ?? '';
  } catch {
    return profiles[0]?.id ?? '';
  }
}

export function saveActiveProfileId(
  id: string,
  adapter: StorageAdapter | null = getDefaultStorage()
): void {
  try {
    adapter?.setItem(STORAGE_KEYS.activeProfileId, id);
  } catch {
    // Ignore storage errors; profile data remains available in memory.
  }
}


export function loadDismissedChannels(
  adapter: StorageAdapter | null = getDefaultStorage()
): string[] {
  return Array.from(new Set(readJsonArray(STORAGE_KEYS.dismissedChannels, adapter)));
}

export function saveDismissedChannels(
  ids: string[],
  adapter: StorageAdapter | null = getDefaultStorage()
): void {
  if (!adapter) return;
  try {
    adapter.setItem(STORAGE_KEYS.dismissedChannels, JSON.stringify(Array.from(new Set(ids))));
  } catch {
    // Ignore storage quota errors.
  }
}

export function toggleDismissedChannel(ids: string[], channelId: string): string[] {
  return ids.includes(channelId)
    ? ids.filter((id) => id !== channelId)
    : [channelId, ...ids];
}
