import React, { useEffect, useMemo, useRef, useState } from 'react';
import { RefreshCw, Trash2, Keyboard, ChevronDown, ThumbsDown } from 'lucide-react';
import { useToast } from '../ToastProvider';
import type {
  CatalogAvailabilitySummary,
  CustomPlaylist,
  PlayableChannel,
  RawCountry,
  UserSettings,
} from '../../types/iptv';
import { formatAvailabilityDate, formatLanguageCode } from '../../lib/iptvData';
import { isValidProxyBaseUrl } from '../../lib/streamProxy';
import { CustomPlaylistsSection } from '../CustomPlaylistsSection';
import { BackupRestoreSection } from '../BackupRestoreSection';
import { MultiSelectDropdown } from '../MultiSelectDropdown';
import type { CurrentAppState } from '../../lib/backup';

interface SettingsViewProps {
  settings: UserSettings;
  onUpdateSettings: (next: UserSettings) => void;
  countries: RawCountry[];
  languages: string[];
  totalChannels: number;
  blockedCount: number;
  availability: CatalogAvailabilitySummary;
  favoritesCount: number;
  recentCount: number;
  favoriteIds: string[];
  recentIds: string[];
  dismissedChannels: PlayableChannel[];
  unavailableChannelIds?: string[];
  onRestoreDismissedChannel: (channelId: string) => void;
  sidebarCollapsed: boolean;
  focusProxyNonce?: number;
  focusPlaylistsNonce?: number;
  customPlaylists: CustomPlaylist[];
  onAddPlaylist: (playlist: CustomPlaylist) => { ok: boolean; error?: string };
  onUpdatePlaylist: (playlist: CustomPlaylist) => { ok: boolean; error?: string };
  onTogglePlaylist: (playlistId: string) => void;
  onDeletePlaylist: (playlistId: string) => void;
  onApplyBackup: (nextState: CurrentAppState) => { ok: boolean; error?: string };
  onClearCacheAndReload: () => void;
  onClearRecent: () => void;
  onClearFavorites: () => void;
}

const SHORTCUTS = [
  { keys: '↑ ↓ ← →', description: 'Move focus across channels, sidebar, and controls (D-pad)' },
  { keys: 'Enter', description: 'Open focused channel or activate button' },
  { keys: '↑ / ↓ or PgUp / PgDn', description: 'Switch previous / next channel while playing' },
  { keys: 'Space', description: 'Play or pause the active broadcast' },
  { keys: 'M', description: 'Mute or unmute player audio' },
  { keys: 'P', description: 'Minimize player to floating Picture-in-Picture' },
  { keys: 'F', description: 'Toggle fullscreen playback' },
  { keys: 'Escape', description: 'Minimize player to PiP or close active overlay' },
];

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  onUpdateSettings,
  countries,
  languages,
  totalChannels,
  blockedCount,
  availability,
  favoritesCount,
  recentCount,
  favoriteIds,
  recentIds,
  dismissedChannels,
  unavailableChannelIds = [],
  onRestoreDismissedChannel,
  sidebarCollapsed,
  focusProxyNonce = 0,
  focusPlaylistsNonce = 0,
  customPlaylists,
  onAddPlaylist,
  onUpdatePlaylist,
  onTogglePlaylist,
  onDeletePlaylist,
  onApplyBackup,
  onClearCacheAndReload,
  onClearRecent,
  onClearFavorites,
}) => {
  const proxySectionRef = useRef<HTMLDivElement>(null);
  const proxyUrlInputRef = useRef<HTMLInputElement>(null);
  const [confirmClearFavs, setConfirmClearFavs] = useState(false);
  const [confirmClearRecent, setConfirmClearRecent] = useState(false);
  const toast = useToast();
  const formattedUpdatedAt = formatAvailabilityDate(availability.updatedAt);
  const hasValidProxyUrl = isValidProxyBaseUrl(settings.proxyBaseUrl);

  const countryOptions = useMemo(
    () =>
      countries.map((country) => ({
        value: country.code,
        label: country.name,
        prefix: country.flag || undefined,
      })),
    [countries]
  );

  const languageOptions = useMemo(
    () =>
      languages.map((code) => ({
        value: code,
        label: formatLanguageCode(code),
        keywords: code,
      })),
    [languages]
  );

  useEffect(() => {
    if (focusProxyNonce <= 0) return;
    proxySectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    window.setTimeout(() => {
      proxyUrlInputRef.current?.focus();
    }, 150);
  }, [focusProxyNonce]);

  useEffect(() => {
    if (focusPlaylistsNonce <= 0) return;
    const el = document.getElementById('custom-playlists');
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [focusPlaylistsNonce]);

  const flashNotice = (msg: string) => toast.success(msg);

  return (
    <div className="w-full space-y-8">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#FFFFFF]">
            Settings
          </h1>
          <p className="mt-1 text-sm text-[#A1A1AA]">
            Manage default filters, playback preferences, local data, and remote shortcuts.
          </p>
        </div>

      </div>

      {/* Catalog Filters */}
      <section className="bg-[#111111] border border-[#262626] rounded-2xl divide-y divide-[#262626]">
        <div className="px-6 py-4">
          <h2 className="font-display text-lg font-semibold text-[#FFFFFF]">
            Catalog Filters
          </h2>
        </div>

        <div className="p-6 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="min-w-0">
            <label
              htmlFor="default-country"
              className="block font-display text-base font-semibold text-[#FFFFFF]"
            >
              Default Country Filters
            </label>
            <p className="mt-0.5 text-sm text-[#A1A1AA]">
              Select one or more countries to apply automatically in Live TV. Leave empty for all.
            </p>
          </div>
          <MultiSelectDropdown
            id="default-country"
            label="Default country filters"
            allLabel="All Countries"
            pluralNoun="Countries"
            searchPlaceholder="Search countries..."
            options={countryOptions}
            selectedValues={settings.defaultCountries}
            onChange={(nextCountries) => {
              onUpdateSettings({ ...settings, defaultCountries: nextCountries });
              flashNotice('Default countries saved');
            }}
            showChips
            triggerTestId="settings-countries-filter"
          />
        </div>

        <div className="p-6 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="min-w-0">
            <label
              htmlFor="default-language"
              className="block font-display text-base font-semibold text-[#FFFFFF]"
            >
              Default Language Filters
            </label>
            <p className="mt-0.5 text-sm text-[#A1A1AA]">
              Pick multiple broadcast languages (e.g., English and Tagalog). Leave empty for all.
            </p>
          </div>
          <MultiSelectDropdown
            id="default-language"
            label="Default language filters"
            allLabel="All Languages"
            pluralNoun="Languages"
            searchPlaceholder="Search languages..."
            options={languageOptions}
            selectedValues={settings.defaultLanguages}
            onChange={(nextLanguages) => {
              onUpdateSettings({ ...settings, defaultLanguages: nextLanguages });
              flashNotice('Default languages saved');
            }}
            showChips
            triggerTestId="settings-languages-filter"
          />
        </div>
      </section>

      {/* Playback */}
      <section className="bg-[#111111] border border-[#262626] rounded-2xl divide-y divide-[#262626]">
        <div className="px-6 py-4">
          <h2 className="font-display text-lg font-semibold text-[#FFFFFF]">
            Playback
          </h2>
        </div>

        <div className="p-6 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="font-display text-base font-semibold text-[#FFFFFF]">
              Captions
            </p>
            <p className="mt-0.5 text-sm text-[#A1A1AA]">
              Show subtitles when the current stream provides a supported caption track.
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={settings.captionsEnabled}
            aria-label="Enable captions"
            data-testid="toggle-captions"
            data-tv-focusable="true"
            onClick={() => {
              const nextValue = !settings.captionsEnabled;
              onUpdateSettings({ ...settings, captionsEnabled: nextValue });
              flashNotice(nextValue ? 'Captions enabled' : 'Captions disabled');
            }}
            className={`relative w-14 h-8 rounded-full transition-colors cursor-pointer shrink-0 focus-visible:ring-2 focus-visible:ring-cyan-400 ${
              settings.captionsEnabled ? 'bg-[#06B6D4]' : 'bg-[#1A1A1A] border border-[#262626]'
            }`}
          >
            <span
              className={`block w-6 h-6 rounded-full bg-[#FFFFFF] shadow-sm transition-transform ${
                settings.captionsEnabled ? 'translate-x-7' : 'translate-x-1'
              }`}
            />
          </button>
        </div>

        <div className="p-6 flex items-center justify-between gap-4">
          <div>
            <p className="font-display text-base font-semibold text-[#FFFFFF]">
              Auto-Play Streams
            </p>
            <p className="mt-0.5 text-sm text-[#A1A1AA]">
              Start playback immediately when selecting a channel.
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={settings.autoPlay}
            aria-label="Toggle auto-play streams"
            data-tv-focusable="true"
            onClick={() => {
              onUpdateSettings({ ...settings, autoPlay: !settings.autoPlay });
              flashNotice(!settings.autoPlay ? 'Auto-play enabled' : 'Auto-play disabled');
            }}
            className={`relative w-14 h-8 rounded-full transition-colors cursor-pointer shrink-0 focus-visible:ring-2 focus-visible:ring-cyan-400 ${
              settings.autoPlay ? 'bg-[#06B6D4]' : 'bg-[#1A1A1A] border border-[#262626]'
            }`}
          >
            <span
              className={`block w-6 h-6 rounded-full bg-[#FFFFFF] shadow-sm transition-transform ${
                settings.autoPlay ? 'translate-x-7' : 'translate-x-1'
              }`}
            />
          </button>
        </div>

        <div className="p-6 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="font-display text-base font-semibold text-[#FFFFFF]">
              Automatically skip unavailable streams
            </p>
            <p className="mt-0.5 max-w-2xl text-sm text-[#A1A1AA]">
              Try alternate feeds first, then check each remaining channel once.
              Automatic fallback never loops back to channels that already failed.
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={settings.autoAdvanceOnError}
            aria-label="Automatically skip unavailable streams and channels"
            data-testid="toggle-auto-advance-on-error"
            data-tv-focusable="true"
            onClick={() => {
              const nextValue = !settings.autoAdvanceOnError;
              onUpdateSettings({ ...settings, autoAdvanceOnError: nextValue });
              flashNotice(nextValue ? 'Automatic stream skipping enabled' : 'Automatic stream skipping disabled');
            }}
            className={`relative w-14 h-8 rounded-full transition-colors cursor-pointer shrink-0 focus-visible:ring-2 focus-visible:ring-cyan-400 ${
              settings.autoAdvanceOnError ? 'bg-[#06B6D4]' : 'bg-[#1A1A1A] border border-[#262626]'
            }`}
          >
            <span
              className={`block w-6 h-6 rounded-full bg-[#FFFFFF] shadow-sm transition-transform ${
                settings.autoAdvanceOnError ? 'translate-x-7' : 'translate-x-1'
              }`}
            />
          </button>
        </div>

        <div className="p-6 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="font-display text-base font-semibold text-[#FFFFFF]">
              Show available channels only
            </p>
            <p className="mt-0.5 text-sm text-[#A1A1AA]">
              Hide channels with no verified online streams from Home, Live TV, and category views.
            </p>
            <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs">
              {availability.loaded ? (
                <span
                  data-testid="availability-status"
                  className="inline-flex items-center gap-2 px-2.5 py-1 rounded-lg bg-[#06B6D4]/10 border border-[#06B6D4]/25 text-[#22D3EE] tabular-nums"
                >
                  <span
                    className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0"
                    aria-hidden="true"
                  />
                  {availability.onlineChannelCount.toLocaleString()} online{' '}
                  {availability.onlineChannelCount === 1 ? 'channel' : 'channels'} verified
                  {formattedUpdatedAt ? ` · Updated ${formattedUpdatedAt}` : ''}
                </span>
              ) : (
                <span
                  data-testid="availability-status"
                  className="inline-flex items-center gap-2 px-2.5 py-1 rounded-lg bg-[#1A1A1A] border border-[#262626] text-[#A1A1AA]"
                >
                  Availability list not found — showing full iptv-org catalog
                </span>
              )}
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={settings.showAvailableOnly}
            aria-label="Show available channels only"
            data-testid="toggle-available-only"
            data-tv-focusable="true"
            onClick={() => {
              const nextValue = !settings.showAvailableOnly;
              onUpdateSettings({ ...settings, showAvailableOnly: nextValue });
              flashNotice(
                nextValue ? 'Showing available channels only' : 'Showing full channel catalog'
              );
            }}
            className={`relative w-14 h-8 rounded-full transition-colors cursor-pointer shrink-0 focus-visible:ring-2 focus-visible:ring-cyan-400 ${
              settings.showAvailableOnly ? 'bg-[#06B6D4]' : 'bg-[#1A1A1A] border border-[#262626]'
            }`}
          >
            <span
              className={`block w-6 h-6 rounded-full bg-[#FFFFFF] shadow-sm transition-transform ${
                settings.showAvailableOnly ? 'translate-x-7' : 'translate-x-1'
              }`}
            />
          </button>
        </div>

        <div ref={proxySectionRef} id="proxy-settings" className="p-6 space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-display text-base font-semibold text-[#FFFFFF]">
                  Use Cloudflare Worker Proxy
                </p>
                <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-[#06B6D4]/15 border border-[#06B6D4]/30 text-[11px] font-semibold text-[#22D3EE]">
                  Recommended
                </span>
              </div>
              <p className="mt-0.5 text-sm text-[#A1A1AA]">
                Routes HLS (.m3u8) requests through your Cloudflare Worker so browsers can bypass
                CORS and mixed-content blocks.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.proxyEnabled}
              aria-label="Use Cloudflare Worker Proxy"
              data-testid="toggle-proxy-enabled"
              data-tv-focusable="true"
              onClick={() => {
                const nextValue = !settings.proxyEnabled;
                onUpdateSettings({ ...settings, proxyEnabled: nextValue });
                flashNotice(nextValue ? 'Worker proxy enabled' : 'Worker proxy disabled');
              }}
              className={`relative w-14 h-8 rounded-full transition-colors cursor-pointer shrink-0 focus-visible:ring-2 focus-visible:ring-cyan-400 ${
                settings.proxyEnabled ? 'bg-[#06B6D4]' : 'bg-[#1A1A1A] border border-[#262626]'
              }`}
            >
              <span
                className={`block w-6 h-6 rounded-full bg-[#FFFFFF] shadow-sm transition-transform ${
                  settings.proxyEnabled ? 'translate-x-7' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          <div className="space-y-2">
            <label
              htmlFor="proxy-base-url"
              className="block text-sm font-medium text-[#FFFFFF]"
            >
              Worker Proxy Base URL
            </label>
            <input
              ref={proxyUrlInputRef}
              id="proxy-base-url"
              type="url"
              inputMode="url"
              autoCapitalize="off"
              autoCorrect="off"
              spellCheck={false}
              value={settings.proxyBaseUrl}
              onChange={(e) =>
                onUpdateSettings({ ...settings, proxyBaseUrl: e.target.value })
              }
              onBlur={(e) => {
                const trimmed = e.target.value.trim();
                if (trimmed !== settings.proxyBaseUrl) {
                  onUpdateSettings({ ...settings, proxyBaseUrl: trimmed });
                  flashNotice('Proxy URL saved');
                }
              }}
              placeholder="https://your-proxy.workers.dev"
              data-testid="input-proxy-url"
              data-tv-focusable="true"
              className="block h-11 w-full sm:max-w-md px-4 rounded-xl bg-[#1A1A1A] border border-[#262626] text-sm font-mono text-[#FFFFFF] placeholder:text-[#A1A1AA]/60 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 focus:border-[#06B6D4]"
            />
            {settings.proxyEnabled && !hasValidProxyUrl && (
              <p className="block text-xs text-amber-400">
                Enter a valid https:// Worker URL to activate stream proxying.
              </p>
            )}
            {settings.proxyEnabled && hasValidProxyUrl && (
              <p className="flex items-center gap-1.5 text-xs text-[#22D3EE]">
                <span
                  className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0"
                  aria-hidden="true"
                />
                Proxy active for HLS stream playback
              </p>
            )}
          </div>
        </div>
      </section>

      {/* Custom Playlists (M3U) */}
      <CustomPlaylistsSection
        playlists={customPlaylists}
        proxyEnabled={settings.proxyEnabled}
        proxyBaseUrl={settings.proxyBaseUrl}
        onAddPlaylist={onAddPlaylist}
        onUpdatePlaylist={onUpdatePlaylist}
        onTogglePlaylist={onTogglePlaylist}
        onDeletePlaylist={onDeletePlaylist}
        onFlashNotice={flashNotice}
      />

      {/* Backup & Restore */}
      <BackupRestoreSection
        settings={settings}
        favorites={favoriteIds}
        recent={recentIds}
        dismissedChannelIds={dismissedChannels.map((channel) => channel.id)}
        unavailableChannelIds={unavailableChannelIds}
        sidebarCollapsed={sidebarCollapsed}
        customPlaylists={customPlaylists}
        onApplyBackup={onApplyBackup}
        onFlashNotice={flashNotice}
      />

      {/* Catalog Cache & Device Data */}
      <section className="bg-[#111111] border border-[#262626] rounded-2xl divide-y divide-[#262626]">
        <div className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-base font-semibold text-[#FFFFFF]">
              Channel Catalog Cache
            </h2>
            <p className="mt-0.5 text-sm text-[#A1A1AA] tabular-nums">
              {totalChannels.toLocaleString()} playable channels indexed ·{' '}
              {blockedCount.toLocaleString()} blocklisted IDs excluded
            </p>
          </div>
          <button
            type="button"
            onClick={onClearCacheAndReload}
            data-tv-focusable="true"
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#06B6D4] hover:bg-[#22D3EE] text-[#000000] font-semibold text-sm transition-colors cursor-pointer whitespace-nowrap focus-visible:ring-2 focus-visible:ring-cyan-400"
          >
            <RefreshCw className="w-4 h-4" aria-hidden="true" />
            Clear Cache &amp; Reload
          </button>
        </div>

        <div className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="font-display text-base font-semibold text-[#FFFFFF]">
              Recently Watched History
            </p>
            <p className="mt-0.5 text-sm text-[#A1A1AA] tabular-nums">
              {recentCount} {recentCount === 1 ? 'channel' : 'channels'} stored locally
            </p>
          </div>
          {confirmClearRecent ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onClearRecent();
                  setConfirmClearRecent(false);
                  flashNotice('History cleared');
                }}
                data-tv-focusable="true"
                className="px-4 py-2 rounded-xl bg-red-500 hover:bg-red-400 text-white text-sm font-semibold cursor-pointer focus-visible:ring-2 focus-visible:ring-cyan-400"
              >
                Confirm Clear
              </button>
              <button
                type="button"
                onClick={() => setConfirmClearRecent(false)}
                data-tv-focusable="true"
                className="px-4 py-2 rounded-xl bg-[#1A1A1A] border border-[#262626] text-[#FFFFFF] text-sm font-medium cursor-pointer focus-visible:ring-2 focus-visible:ring-cyan-400"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              disabled={recentCount === 0}
              onClick={() => setConfirmClearRecent(true)}
              data-tv-focusable="true"
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#1A1A1A] border border-[#262626] hover:bg-red-500/15 hover:border-red-500/40 hover:text-red-300 text-[#FFFFFF] text-sm font-medium transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap focus-visible:ring-2 focus-visible:ring-cyan-400"
            >
              <Trash2 className="w-4 h-4" aria-hidden="true" />
              Clear History
            </button>
          )}
        </div>

        <div className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="font-display text-base font-semibold text-[#FFFFFF]">
              Saved Favorites
            </p>
            <p className="mt-0.5 text-sm text-[#A1A1AA] tabular-nums">
              {favoritesCount} {favoritesCount === 1 ? 'channel' : 'channels'} stored locally
            </p>
          </div>
          {confirmClearFavs ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onClearFavorites();
                  setConfirmClearFavs(false);
                  flashNotice('Favorites cleared');
                }}
                data-tv-focusable="true"
                className="px-4 py-2 rounded-xl bg-red-500 hover:bg-red-400 text-white text-sm font-semibold cursor-pointer focus-visible:ring-2 focus-visible:ring-cyan-400"
              >
                Confirm Clear
              </button>
              <button
                type="button"
                onClick={() => setConfirmClearFavs(false)}
                data-tv-focusable="true"
                className="px-4 py-2 rounded-xl bg-[#1A1A1A] border border-[#262626] text-[#FFFFFF] text-sm font-medium cursor-pointer focus-visible:ring-2 focus-visible:ring-cyan-400"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              disabled={favoritesCount === 0}
              onClick={() => setConfirmClearFavs(true)}
              data-tv-focusable="true"
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#1A1A1A] border border-[#262626] hover:bg-red-500/15 hover:border-red-500/40 hover:text-red-300 text-[#FFFFFF] text-sm font-medium transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap focus-visible:ring-2 focus-visible:ring-cyan-400"
            >
              <Trash2 className="w-4 h-4" aria-hidden="true" />
              Clear Favorites
            </button>
          )}
        </div>
      </section>

      {/* Hidden Recommendations */}
      <details className="group bg-[#111111] border border-[#262626] rounded-2xl">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-6 py-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 rounded-2xl [&::-webkit-details-marker]:hidden">
          <div className="flex min-w-0 items-center gap-3">
            <ThumbsDown className="h-5 w-5 shrink-0 text-[#A1A1AA]" aria-hidden="true" />
            <div className="min-w-0">
              <h2 className="font-display text-lg font-semibold text-[#FFFFFF]">Hidden Recommendations</h2>
              <p className="mt-1 text-sm text-[#A1A1AA]">Channels marked Not Interested are hidden from normal browsing, not deleted.</p>
            </div>
            <span className="shrink-0 rounded-full bg-[#1A1A1A] px-2.5 py-1 text-xs font-medium text-[#A1A1AA]">{dismissedChannels.length}</span>
          </div>
          <ChevronDown className="h-5 w-5 shrink-0 text-[#A1A1AA] transition-transform group-open:rotate-180" aria-hidden="true" />
        </summary>
        <div className="border-t border-[#262626]">
          {dismissedChannels.length === 0 ? (
            <p className="p-6 text-sm text-[#A1A1AA]">No hidden channels yet. Use the thumbs-down button on a channel card to hide it from your feeds.</p>
          ) : (
            <ul className="divide-y divide-[#262626]">
              {dismissedChannels.map((channel) => (
                <li key={channel.id} className="p-4 sm:px-6 flex items-center justify-between gap-4">
                  <div className="min-w-0"><p className="text-sm font-semibold text-white truncate">{channel.name}</p><p className="text-xs text-[#A1A1AA]">{channel.countryName}</p></div>
                  <button type="button" onClick={() => onRestoreDismissedChannel(channel.id)} data-tv-focusable="true" className="shrink-0 px-4 py-2 rounded-lg border border-[#262626] bg-[#1A1A1A] hover:bg-[#262626] text-sm text-white cursor-pointer focus-visible:ring-2 focus-visible:ring-cyan-400">Restore</button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </details>

      {/* Keyboard & TV Remote Shortcuts */}
      <section className="bg-[#111111] border border-[#262626] rounded-2xl p-6 space-y-4">
        <div className="flex items-center gap-2.5">
          <Keyboard className="w-5 h-5 text-[#22D3EE]" aria-hidden="true" />
          <h2 className="font-display text-lg font-semibold text-[#FFFFFF]">
            Keyboard &amp; TV Remote Shortcuts
          </h2>
        </div>

        <div className="divide-y divide-[#262626]">
          {SHORTCUTS.map((row) => (
            <div
              key={row.keys}
              className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
            >
              <span className="text-sm text-[#A1A1AA]">{row.description}</span>
              <kbd className="font-mono text-xs font-medium text-[#22D3EE] bg-[#000000] border border-[#262626] rounded-lg px-2.5 py-1.5 self-start sm:self-auto whitespace-nowrap">
                {row.keys}
              </kbd>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
