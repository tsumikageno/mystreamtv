import type { CustomPlaylist, PlayableChannel, UserSettings } from '../types/iptv';
import {
  DEFAULT_SETTINGS,
  MAX_RECENT_CHANNELS,
  normalizeCountryCodes,
  normalizeLanguageCodes,
} from './storage';

export const BACKUP_APP_ID = 'mystreamtv';
export const BACKUP_SCHEMA_VERSION = 1;

export interface MyStreamTvBackup {
  app: typeof BACKUP_APP_ID;
  version: number;
  exportedAt: string;
  settings: UserSettings;
  favorites: string[];
  recent: string[];
  dismissedChannelIds: string[];
  unavailableChannelIds?: string[];
  sidebarCollapsed: boolean;
  customPlaylists: CustomPlaylist[];
}

export interface CurrentAppState {
  settings: UserSettings;
  favorites: string[];
  recent: string[];
  dismissedChannelIds: string[];
  unavailableChannelIds?: string[];
  sidebarCollapsed: boolean;
  customPlaylists: CustomPlaylist[];
}

function sanitizeStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of value) {
    if (typeof item === 'string') {
      const trimmed = item.trim();
      if (trimmed && !seen.has(trimmed)) {
        seen.add(trimmed);
        out.push(trimmed);
      }
    }
  }
  return out;
}

function sanitizeSettings(raw: unknown): UserSettings {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_SETTINGS };
  }
  const obj = raw as Partial<UserSettings> & {
    defaultCountry?: unknown;
    defaultLanguage?: unknown;
  };
  return {
    defaultCountries: normalizeCountryCodes(obj.defaultCountries, obj.defaultCountry),
    defaultLanguages: normalizeLanguageCodes(obj.defaultLanguages, obj.defaultLanguage),
    autoPlay: typeof obj.autoPlay === 'boolean' ? obj.autoPlay : DEFAULT_SETTINGS.autoPlay,
    captionsEnabled:
      typeof obj.captionsEnabled === 'boolean'
        ? obj.captionsEnabled
        : DEFAULT_SETTINGS.captionsEnabled,
    autoAdvanceOnError:
      typeof obj.autoAdvanceOnError === 'boolean'
        ? obj.autoAdvanceOnError
        : DEFAULT_SETTINGS.autoAdvanceOnError,
    showAvailableOnly:
      typeof obj.showAvailableOnly === 'boolean'
        ? obj.showAvailableOnly
        : DEFAULT_SETTINGS.showAvailableOnly,
    proxyEnabled:
      typeof obj.proxyEnabled === 'boolean' ? obj.proxyEnabled : DEFAULT_SETTINGS.proxyEnabled,
    proxyBaseUrl:
      typeof obj.proxyBaseUrl === 'string' ? obj.proxyBaseUrl.trim() : DEFAULT_SETTINGS.proxyBaseUrl,
  };
}

function isValidPlayableChannel(value: unknown): value is PlayableChannel {
  if (!value || typeof value !== 'object') return false;
  const ch = value as Partial<PlayableChannel>;
  return (
    typeof ch.id === 'string' &&
    ch.id.length > 0 &&
    typeof ch.name === 'string' &&
    Array.isArray(ch.streams) &&
    ch.streams.length > 0
  );
}

function sanitizeCustomPlaylists(raw: unknown): CustomPlaylist[] {
  if (!Array.isArray(raw)) return [];
  const seenIds = new Set<string>();
  const out: CustomPlaylist[] = [];

  for (const entry of raw) {
    if (!entry || typeof entry !== 'object') continue;
    const pl = entry as Partial<CustomPlaylist>;
    if (typeof pl.id !== 'string' || !pl.id.trim()) continue;
    if (typeof pl.name !== 'string' || !pl.name.trim()) continue;
    if (!Array.isArray(pl.channels)) continue;

    const id = pl.id.trim();
    if (seenIds.has(id)) continue;
    seenIds.add(id);

    const validChannels = pl.channels.filter(isValidPlayableChannel);
    const now = Date.now();
    out.push({
      id,
      name: pl.name.trim(),
      source: pl.source === 'url' ? 'url' : 'file',
      sourceUrl: typeof pl.sourceUrl === 'string' && pl.sourceUrl.trim() ? pl.sourceUrl.trim() : null,
      enabled: typeof pl.enabled === 'boolean' ? pl.enabled : true,
      addedAt: typeof pl.addedAt === 'number' && Number.isFinite(pl.addedAt) ? pl.addedAt : now,
      updatedAt:
        typeof pl.updatedAt === 'number' && Number.isFinite(pl.updatedAt) ? pl.updatedAt : now,
      channelCount: validChannels.length,
      channels: validChannels,
    });
  }

  return out;
}

export function buildSettingsBackup(
  state: CurrentAppState,
  exportedAt: string = new Date().toISOString()
): MyStreamTvBackup {
  return {
    app: BACKUP_APP_ID,
    version: BACKUP_SCHEMA_VERSION,
    exportedAt,
    settings: sanitizeSettings(state.settings),
    favorites: sanitizeStringArray(state.favorites),
    recent: sanitizeStringArray(state.recent).slice(0, MAX_RECENT_CHANNELS),
    dismissedChannelIds: sanitizeStringArray(state.dismissedChannelIds),
    unavailableChannelIds: sanitizeStringArray(state.unavailableChannelIds),
    sidebarCollapsed: Boolean(state.sidebarCollapsed),
    customPlaylists: sanitizeCustomPlaylists(state.customPlaylists),
  };
}

export function serializeSettingsBackup(
  state: CurrentAppState,
  exportedAt?: string
): string {
  return JSON.stringify(buildSettingsBackup(state, exportedAt), null, 2);
}

export function parseSettingsBackup(
  rawText: string
): { ok: true; backup: MyStreamTvBackup } | { ok: false; error: string } {
  if (!rawText || !rawText.trim()) {
    return { ok: false, error: 'The selected backup file is empty.' };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return { ok: false, error: 'Invalid JSON file. Choose a valid MyStreamTV backup.' };
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { ok: false, error: 'Backup file format is not recognized.' };
  }

  const obj = parsed as Record<string, unknown>;

  if (obj.app !== BACKUP_APP_ID) {
    return {
      ok: false,
      error: 'This file is not a MyStreamTV settings backup.',
    };
  }

  if (typeof obj.version === 'number' && obj.version > BACKUP_SCHEMA_VERSION) {
    return {
      ok: false,
      error: `Backup version ${obj.version} is newer than this app supports.`,
    };
  }

  const hasRecognizedField =
    'settings' in obj ||
    'favorites' in obj ||
    'recent' in obj ||
    'dismissedChannelIds' in obj ||
    'unavailableChannelIds' in obj ||
    'customPlaylists' in obj ||
    'sidebarCollapsed' in obj;

  if (!hasRecognizedField) {
    return {
      ok: false,
      error: 'Backup file contains no settings, favorites, or playlists to restore.',
    };
  }

  const backup: MyStreamTvBackup = {
    app: BACKUP_APP_ID,
    version:
      typeof obj.version === 'number' && Number.isFinite(obj.version)
        ? obj.version
        : BACKUP_SCHEMA_VERSION,
    exportedAt:
      typeof obj.exportedAt === 'string' && obj.exportedAt.trim()
        ? obj.exportedAt
        : new Date().toISOString(),
    settings: sanitizeSettings(obj.settings),
    favorites: sanitizeStringArray(obj.favorites),
    recent: sanitizeStringArray(obj.recent).slice(0, MAX_RECENT_CHANNELS),
    dismissedChannelIds: sanitizeStringArray(obj.dismissedChannelIds),
    unavailableChannelIds: sanitizeStringArray(obj.unavailableChannelIds),
    sidebarCollapsed: typeof obj.sidebarCollapsed === 'boolean' ? obj.sidebarCollapsed : false,
    customPlaylists: sanitizeCustomPlaylists(obj.customPlaylists),
  };

  return { ok: true, backup };
}

export function mergeSettingsBackup(
  current: CurrentAppState,
  incoming: MyStreamTvBackup
): CurrentAppState {
  const mergedFavorites = sanitizeStringArray([...incoming.favorites, ...current.favorites]);
  const mergedRecent = sanitizeStringArray([...incoming.recent, ...current.recent]).slice(
    0,
    MAX_RECENT_CHANNELS
  );

  // Dedupe playlists by id and (for URL playlists) normalized sourceUrl; incoming wins on collision
  const byKey = new Map<string, CustomPlaylist>();
  const getKey = (pl: CustomPlaylist) =>
    pl.source === 'url' && pl.sourceUrl
      ? `url:${pl.sourceUrl.trim().toLowerCase()}`
      : `id:${pl.id}`;

  for (const pl of current.customPlaylists) {
    byKey.set(getKey(pl), pl);
  }
  for (const pl of incoming.customPlaylists) {
    byKey.set(getKey(pl), pl);
  }

  return {
    settings: { ...current.settings, ...incoming.settings },
    favorites: mergedFavorites,
    recent: mergedRecent,
    dismissedChannelIds: sanitizeStringArray([...incoming.dismissedChannelIds, ...current.dismissedChannelIds]),
    unavailableChannelIds: sanitizeStringArray([...(incoming.unavailableChannelIds ?? []), ...(current.unavailableChannelIds ?? [])]),
    sidebarCollapsed: incoming.sidebarCollapsed,
    customPlaylists: Array.from(byKey.values()),
  };
}

export function buildBackupFilename(date: Date = new Date()): string {
  const stamp = date.toISOString().slice(0, 10);
  return `mystreamtv-backup-${stamp}.json`;
}

export function downloadTextFile(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.rel = 'noopener';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
