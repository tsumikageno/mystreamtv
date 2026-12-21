import React, { useRef, useState } from 'react';
import {
  FileText,
  Link as LinkIcon,
  ListPlus,
  Loader2,
  RefreshCw,
  Trash2,
  Upload,
} from 'lucide-react';
import type { CustomPlaylist } from '../types/iptv';
import {
  createPlaylistId,
  derivePlaylistNameFromFilename,
  derivePlaylistNameFromUrl,
  fetchM3uTextFromUrl,
  parseM3uPlaylist,
} from '../lib/m3uParser';
import { formatAvailabilityDate } from '../lib/iptvData';

interface CustomPlaylistsSectionProps {
  playlists: CustomPlaylist[];
  proxyEnabled: boolean;
  proxyBaseUrl: string;
  onAddPlaylist: (playlist: CustomPlaylist) => { ok: boolean; error?: string };
  onUpdatePlaylist: (playlist: CustomPlaylist) => { ok: boolean; error?: string };
  onTogglePlaylist: (playlistId: string) => void;
  onDeletePlaylist: (playlistId: string) => void;
  onFlashNotice: (message: string) => void;
}

export const CustomPlaylistsSection: React.FC<CustomPlaylistsSectionProps> = ({
  playlists,
  proxyEnabled,
  proxyBaseUrl,
  onAddPlaylist,
  onUpdatePlaylist,
  onTogglePlaylist,
  onDeletePlaylist,
  onFlashNotice,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importMode, setImportMode] = useState<'url' | 'file'>('url');
  const [playlistName, setPlaylistName] = useState('');
  const [playlistUrl, setPlaylistUrl] = useState('');
  const [isImporting, setIsImporting] = useState(false);
  const [refreshingId, setRefreshingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleImportFromUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const trimmedUrl = playlistUrl.trim();
    if (!trimmedUrl) {
      setErrorMsg('Enter an M3U or M3U8 playlist URL.');
      return;
    }

    setIsImporting(true);
    try {
      const text = await fetchM3uTextFromUrl(trimmedUrl, {
        enabled: proxyEnabled,
        baseUrl: proxyBaseUrl,
      });
      const id = createPlaylistId();
      const name = playlistName.trim() || derivePlaylistNameFromUrl(trimmedUrl);
      const channels = parseM3uPlaylist(text, { id, name });

      if (channels.length === 0) {
        setErrorMsg('No valid HTTP/HTTPS streams were found in this playlist.');
        return;
      }

      const now = Date.now();
      const saved = onAddPlaylist({
        id,
        name,
        source: 'url',
        sourceUrl: trimmedUrl,
        enabled: true,
        addedAt: now,
        updatedAt: now,
        channelCount: channels.length,
        channels,
      });

      if (!saved.ok) {
        setErrorMsg(saved.error || 'Could not save playlist.');
        return;
      }

      setPlaylistName('');
      setPlaylistUrl('');
      onFlashNotice(`Imported ${channels.length.toLocaleString()} channels`);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unable to fetch playlist from that URL.';
      setErrorMsg(
        proxyEnabled
          ? message
          : `${message} If blocked by CORS, enable the Cloudflare Worker Proxy above and retry.`
      );
    } finally {
      setIsImporting(false);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setErrorMsg(null);
    setIsImporting(true);
    try {
      const text = await file.text();
      const id = createPlaylistId();
      const name = playlistName.trim() || derivePlaylistNameFromFilename(file.name);
      const channels = parseM3uPlaylist(text, { id, name });

      if (channels.length === 0) {
        setErrorMsg('No valid HTTP/HTTPS streams were found in this file.');
        return;
      }

      const now = Date.now();
      const saved = onAddPlaylist({
        id,
        name,
        source: 'file',
        sourceUrl: null,
        enabled: true,
        addedAt: now,
        updatedAt: now,
        channelCount: channels.length,
        channels,
      });

      if (!saved.ok) {
        setErrorMsg(saved.error || 'Could not save playlist.');
        return;
      }

      setPlaylistName('');
      onFlashNotice(`Imported ${channels.length.toLocaleString()} channels`);
    } catch {
      setErrorMsg('Unable to read the selected playlist file.');
    } finally {
      setIsImporting(false);
    }
  };

  const handleRefreshPlaylist = async (playlist: CustomPlaylist) => {
    if (!playlist.sourceUrl) return;
    setErrorMsg(null);
    setRefreshingId(playlist.id);
    try {
      const text = await fetchM3uTextFromUrl(playlist.sourceUrl, {
        enabled: proxyEnabled,
        baseUrl: proxyBaseUrl,
      });
      const channels = parseM3uPlaylist(text, { id: playlist.id, name: playlist.name });
      if (channels.length === 0) {
        setErrorMsg(`Refresh found zero playable streams for "${playlist.name}".`);
        return;
      }

      const saved = onUpdatePlaylist({
        ...playlist,
        updatedAt: Date.now(),
        channelCount: channels.length,
        channels,
      });

      if (!saved.ok) {
        setErrorMsg(saved.error || 'Could not save updated playlist.');
        return;
      }

      onFlashNotice(`Refreshed "${playlist.name}" (${channels.length.toLocaleString()} channels)`);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unable to refresh playlist.';
      setErrorMsg(message);
    } finally {
      setRefreshingId(null);
    }
  };

  return (
    <section
      id="custom-playlists"
      className="bg-[#111111] border border-[#262626] rounded-2xl divide-y divide-[#262626]"
    >
      <div className="p-6 space-y-1">
        <div className="flex items-center gap-2.5">
          <ListPlus className="w-5 h-5 text-[#22D3EE]" aria-hidden="true" />
          <h2 className="font-display text-lg font-semibold text-[#FFFFFF]">
            Custom Playlists (M3U)
          </h2>
        </div>
        <p className="text-sm text-[#A1A1AA]">
          Import your own <code className="font-mono text-xs text-[#FFFFFF]/80">.m3u</code> or{' '}
          <code className="font-mono text-xs text-[#FFFFFF]/80">.m3u8</code> playlists from a URL
          or local file. Saved locally on this device and always kept visible when availability
          filtering is on.
        </p>
      </div>

      {/* Import Form */}
      <div className="p-6 space-y-4">
        <div
          role="tablist"
          aria-label="Playlist import method"
          className="inline-flex p-1 rounded-xl bg-[#000000] border border-[#262626]"
        >
          <button
            type="button"
            role="tab"
            aria-selected={importMode === 'url'}
            data-testid="tab-import-url"
            data-tv-focusable="true"
            onClick={() => {
              setImportMode('url');
              setErrorMsg(null);
            }}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer focus-visible:ring-2 focus-visible:ring-cyan-400 ${
              importMode === 'url'
                ? 'bg-[#06B6D4]/15 text-[#22D3EE]'
                : 'text-[#A1A1AA] hover:text-[#FFFFFF]'
            }`}
          >
            <LinkIcon className="w-4 h-4" aria-hidden="true" />
            From URL
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={importMode === 'file'}
            data-testid="tab-import-file"
            data-tv-focusable="true"
            onClick={() => {
              setImportMode('file');
              setErrorMsg(null);
            }}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer focus-visible:ring-2 focus-visible:ring-cyan-400 ${
              importMode === 'file'
                ? 'bg-[#06B6D4]/15 text-[#22D3EE]'
                : 'text-[#A1A1AA] hover:text-[#FFFFFF]'
            }`}
          >
            <Upload className="w-4 h-4" aria-hidden="true" />
            Upload File
          </button>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="custom-playlist-name"
            className="block text-sm font-medium text-[#FFFFFF]"
          >
            Playlist Name <span className="text-[#A1A1AA] font-normal">(optional)</span>
          </label>
          <input
            id="custom-playlist-name"
            type="text"
            value={playlistName}
            onChange={(e) => setPlaylistName(e.target.value)}
            placeholder="e.g., My Sports Channels"
            data-testid="input-playlist-name"
            data-tv-focusable="true"
            className="block h-11 w-full sm:max-w-md px-4 rounded-xl bg-[#1A1A1A] border border-[#262626] text-sm text-[#FFFFFF] placeholder:text-[#A1A1AA]/60 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 focus:border-[#06B6D4]"
          />
        </div>

        {importMode === 'url' ? (
          <form onSubmit={(e) => void handleImportFromUrl(e)} className="space-y-3">
            <div className="space-y-1.5">
              <label
                htmlFor="custom-playlist-url"
                className="block text-sm font-medium text-[#FFFFFF]"
              >
                Playlist URL
              </label>
              <div className="flex flex-col sm:flex-row gap-3">
                <input
                  id="custom-playlist-url"
                  type="url"
                  inputMode="url"
                  autoCapitalize="off"
                  autoCorrect="off"
                  spellCheck={false}
                  value={playlistUrl}
                  onChange={(e) => setPlaylistUrl(e.target.value)}
                  placeholder="https://example.com/playlist.m3u"
                  data-testid="input-playlist-url"
                  data-tv-focusable="true"
                  className="h-11 flex-1 px-4 rounded-xl bg-[#1A1A1A] border border-[#262626] text-sm font-mono text-[#FFFFFF] placeholder:text-[#A1A1AA]/60 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 focus:border-[#06B6D4]"
                />
                <button
                  type="submit"
                  disabled={isImporting}
                  data-testid="btn-import-playlist"
                  data-tv-focusable="true"
                  className="inline-flex items-center justify-center gap-2 h-11 px-5 rounded-xl bg-[#06B6D4] hover:bg-[#22D3EE] text-[#000000] font-semibold text-sm transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap focus-visible:ring-2 focus-visible:ring-cyan-400 shrink-0"
                >
                  {isImporting ? (
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <ListPlus className="w-4 h-4" aria-hidden="true" />
                  )}
                  {isImporting ? 'Importing...' : 'Import Playlist'}
                </button>
              </div>
            </div>
          </form>
        ) : (
          <div className="space-y-2">
            <input
              ref={fileInputRef}
              type="file"
              accept=".m3u,.m3u8,.txt,audio/x-mpegurl,application/vnd.apple.mpegurl"
              onChange={(e) => void handleFileChange(e)}
              className="hidden"
              data-testid="input-playlist-file"
            />
            <button
              type="button"
              disabled={isImporting}
              onClick={() => fileInputRef.current?.click()}
              data-tv-focusable="true"
              className="w-full sm:max-w-md flex flex-col items-center justify-center gap-2 px-6 py-7 rounded-2xl bg-[#1A1A1A] border border-dashed border-[#3A3A3A] hover:border-[#06B6D4]/70 hover:bg-[#1E1E1E] text-center transition-colors cursor-pointer disabled:opacity-50 focus-visible:ring-2 focus-visible:ring-cyan-400"
            >
              {isImporting ? (
                <Loader2 className="w-6 h-6 text-[#22D3EE] animate-spin" aria-hidden="true" />
              ) : (
                <Upload className="w-6 h-6 text-[#22D3EE]" aria-hidden="true" />
              )}
              <span className="text-sm font-medium text-[#FFFFFF]">
                {isImporting ? 'Parsing playlist...' : 'Choose an .m3u or .m3u8 file'}
              </span>
              <span className="text-xs text-[#A1A1AA]">
                Supports EXTINF logos, groups, and EXTVLCOPT headers
              </span>
            </button>
          </div>
        )}

        {errorMsg && (
          <p role="alert" className="text-xs text-amber-400 leading-relaxed">
            {errorMsg}
          </p>
        )}
      </div>

      {/* Saved Playlists List */}
      <div className="divide-y divide-[#262626]" data-testid="custom-playlists-list">
        {playlists.length === 0 ? (
          <div className="px-6 py-8 text-center">
            <p className="text-sm text-[#A1A1AA]">
              No custom playlists imported yet. Add a URL or upload a file above to include your
              own channels in Live TV and Home.
            </p>
          </div>
        ) : (
          playlists.map((playlist) => {
            const updatedLabel = formatAvailabilityDate(new Date(playlist.updatedAt).toISOString());
            const isRefreshing = refreshingId === playlist.id;
            const isConfirming = confirmDeleteId === playlist.id;

            return (
              <div
                key={playlist.id}
                data-testid="custom-playlist-row"
                className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="min-w-0 flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#1A1A1A] border border-[#262626] flex items-center justify-center text-[#22D3EE] shrink-0">
                    {playlist.source === 'url' ? (
                      <LinkIcon className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <FileText className="w-4 h-4" aria-hidden="true" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="font-display text-base font-semibold text-[#FFFFFF] truncate">
                      {playlist.name}
                    </p>
                    <p className="mt-0.5 text-xs text-[#A1A1AA] tabular-nums">
                      {playlist.channelCount.toLocaleString()}{' '}
                      {playlist.channelCount === 1 ? 'channel' : 'channels'} ·{' '}
                      {playlist.source === 'url' ? 'Remote URL' : 'Local File'}
                      {updatedLabel ? ` · Updated ${updatedLabel}` : ''}
                    </p>
                    {playlist.sourceUrl && (
                      <p className="mt-1 text-xs font-mono text-[#A1A1AA]/75 truncate max-w-md">
                        {playlist.sourceUrl}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2.5 shrink-0 flex-wrap">
                  <button
                    type="button"
                    role="switch"
                    aria-checked={playlist.enabled}
                    aria-label={`Toggle ${playlist.name}`}
                    data-tv-focusable="true"
                    onClick={() => {
                      onTogglePlaylist(playlist.id);
                      onFlashNotice(
                        playlist.enabled
                          ? `Disabled "${playlist.name}"`
                          : `Enabled "${playlist.name}"`
                      );
                    }}
                    className={`relative w-12 h-7 rounded-full transition-colors cursor-pointer shrink-0 focus-visible:ring-2 focus-visible:ring-cyan-400 ${
                      playlist.enabled ? 'bg-[#06B6D4]' : 'bg-[#1A1A1A] border border-[#262626]'
                    }`}
                  >
                    <span
                      className={`block w-5 h-5 rounded-full bg-[#FFFFFF] shadow-sm transition-transform ${
                        playlist.enabled ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>

                  {playlist.source === 'url' && (
                    <button
                      type="button"
                      disabled={isRefreshing}
                      onClick={() => void handleRefreshPlaylist(playlist)}
                      data-tv-focusable="true"
                      aria-label={`Refresh ${playlist.name}`}
                      title="Refresh playlist from URL"
                      className="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl bg-[#1A1A1A] border border-[#262626] hover:bg-[#262626] text-xs font-medium text-[#FFFFFF] transition-colors cursor-pointer disabled:opacity-50 focus-visible:ring-2 focus-visible:ring-cyan-400"
                    >
                      <RefreshCw
                        className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`}
                        aria-hidden="true"
                      />
                      Refresh
                    </button>
                  )}

                  {isConfirming ? (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          onDeletePlaylist(playlist.id);
                          setConfirmDeleteId(null);
                          onFlashNotice(`Deleted "${playlist.name}"`);
                        }}
                        data-tv-focusable="true"
                        className="h-9 px-3 rounded-xl bg-red-500 hover:bg-red-400 text-white text-xs font-semibold cursor-pointer focus-visible:ring-2 focus-visible:ring-cyan-400"
                      >
                        Delete
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        data-tv-focusable="true"
                        className="h-9 px-3 rounded-xl bg-[#1A1A1A] border border-[#262626] text-[#FFFFFF] text-xs font-medium cursor-pointer focus-visible:ring-2 focus-visible:ring-cyan-400"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(playlist.id)}
                      data-tv-focusable="true"
                      aria-label={`Delete ${playlist.name}`}
                      title="Delete playlist"
                      className="inline-flex items-center justify-center h-9 w-9 rounded-xl bg-[#1A1A1A] border border-[#262626] hover:bg-red-500/15 hover:border-red-500/40 hover:text-red-300 text-[#A1A1AA] transition-colors cursor-pointer focus-visible:ring-2 focus-visible:ring-cyan-400"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </section>
  );
};
