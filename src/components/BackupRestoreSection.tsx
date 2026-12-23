import React, { useRef, useState } from 'react';
import { Archive, Download, Upload, AlertCircle } from 'lucide-react';
import type { CustomPlaylist, UserSettings } from '../types/iptv';
import {
  buildBackupFilename,
  downloadTextFile,
  mergeSettingsBackup,
  parseSettingsBackup,
  serializeSettingsBackup,
  type CurrentAppState,
  type MyStreamTvBackup,
} from '../lib/backup';
import { formatAvailabilityDate } from '../lib/iptvData';

interface BackupRestoreSectionProps {
  settings: UserSettings;
  favorites: string[];
  recent: string[];
  dismissedChannelIds: string[];
  unavailableChannelIds?: string[];
  sidebarCollapsed: boolean;
  customPlaylists: CustomPlaylist[];
  onApplyBackup: (nextState: CurrentAppState) => { ok: boolean; error?: string };
  onFlashNotice: (message: string) => void;
}

export const BackupRestoreSection: React.FC<BackupRestoreSectionProps> = ({
  settings,
  favorites,
  recent,
  dismissedChannelIds,
  unavailableChannelIds = [],
  sidebarCollapsed,
  customPlaylists,
  onApplyBackup,
  onFlashNotice,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [pendingBackup, setPendingBackup] = useState<MyStreamTvBackup | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const currentState: CurrentAppState = {
    settings,
    favorites,
    recent,
    dismissedChannelIds,
    unavailableChannelIds,
    sidebarCollapsed,
    customPlaylists,
  };

  const handleExport = () => {
    setErrorMsg(null);
    const json = serializeSettingsBackup(currentState);
    const filename = buildBackupFilename();
    downloadTextFile(filename, json, 'application/json;charset=utf-8');
    onFlashNotice('Backup exported');
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setErrorMsg(null);
    setPendingBackup(null);

    try {
      const text = await file.text();
      const result = parseSettingsBackup(text);
      if (!result.ok) {
        setErrorMsg(result.error);
        return;
      }
      setPendingBackup(result.backup);
    } catch {
      setErrorMsg('Unable to read the selected backup file.');
    }
  };

  const applyPending = (mode: 'merge' | 'replace') => {
    if (!pendingBackup) return;
    setErrorMsg(null);

    const nextState: CurrentAppState =
      mode === 'merge'
        ? mergeSettingsBackup(currentState, pendingBackup)
        : {
            settings: pendingBackup.settings,
            favorites: pendingBackup.favorites,
            recent: pendingBackup.recent,
            dismissedChannelIds: pendingBackup.dismissedChannelIds,
            unavailableChannelIds: pendingBackup.unavailableChannelIds ?? [],
            sidebarCollapsed: pendingBackup.sidebarCollapsed,
            customPlaylists: pendingBackup.customPlaylists,
          };

    const saved = onApplyBackup(nextState);
    if (!saved.ok) {
      setErrorMsg(saved.error || 'Could not restore backup to browser storage.');
      return;
    }

    setPendingBackup(null);
    onFlashNotice(mode === 'merge' ? 'Backup merged' : 'Backup restored');
  };

  const pendingDate = pendingBackup
    ? formatAvailabilityDate(pendingBackup.exportedAt)
    : null;

  return (
    <section
      id="backup-restore"
      className="bg-[#111111] border border-[#262626] rounded-2xl divide-y divide-[#262626]"
    >
      <div className="p-6 space-y-1">
        <div className="flex items-center gap-2.5">
          <Archive className="w-5 h-5 text-[#22D3EE]" aria-hidden="true" />
          <h2 className="font-display text-lg font-semibold text-[#FFFFFF]">
            Backup &amp; Restore
          </h2>
        </div>
        <p className="text-sm text-[#A1A1AA]">
          Export your settings, proxy configuration, favorites, watch history, and custom playlists
          to a single JSON file so you can move your setup between devices.
        </p>
      </div>

      <div className="p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <p className="text-xs text-[#A1A1AA] tabular-nums">
            Ready to back up: {favorites.length}{' '}
            {favorites.length === 1 ? 'favorite' : 'favorites'} · {recent.length} recent ·{' '}
            {customPlaylists.length}{' '}
            {customPlaylists.length === 1 ? 'playlist' : 'playlists'}
          </p>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              onChange={(e) => void handleFileChange(e)}
              className="hidden"
              data-testid="input-backup-file"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              data-testid="btn-import-backup"
              data-tv-focusable="true"
              className="inline-flex items-center justify-center gap-2 h-11 px-5 rounded-xl bg-[#1A1A1A] border border-[#262626] hover:bg-[#262626] text-[#FFFFFF] font-medium text-sm transition-colors cursor-pointer whitespace-nowrap focus-visible:ring-2 focus-visible:ring-cyan-400"
            >
              <Upload className="w-4 h-4 text-[#22D3EE]" aria-hidden="true" />
              Import Backup
            </button>
            <button
              type="button"
              onClick={handleExport}
              data-testid="btn-export-backup"
              data-tv-focusable="true"
              className="inline-flex items-center justify-center gap-2 h-11 px-5 rounded-xl bg-[#06B6D4] hover:bg-[#22D3EE] text-[#000000] font-semibold text-sm transition-colors cursor-pointer whitespace-nowrap focus-visible:ring-2 focus-visible:ring-cyan-400"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              Export Backup
            </button>
          </div>
        </div>

        {errorMsg && (
          <p
            role="alert"
            data-testid="backup-error"
            className="flex items-start gap-2 text-xs text-amber-400 leading-relaxed"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{errorMsg}</span>
          </p>
        )}

        {pendingBackup && (
          <div
            data-testid="backup-preview"
            className="rounded-xl bg-[#1A1A1A] border border-[#06B6D4]/40 p-4 space-y-3"
          >
            <div className="space-y-1">
              <p className="font-display text-sm font-semibold text-[#FFFFFF]">
                Backup ready to restore
                {pendingDate ? (
                  <span className="ml-2 font-sans text-xs font-normal text-[#A1A1AA]">
                    Exported {pendingDate}
                  </span>
                ) : null}
              </p>
              <p className="text-xs text-[#A1A1AA] tabular-nums">
                {pendingBackup.favorites.length}{' '}
                {pendingBackup.favorites.length === 1 ? 'favorite' : 'favorites'} ·{' '}
                {pendingBackup.recent.length} recent ·{' '}
                {pendingBackup.customPlaylists.length}{' '}
                {pendingBackup.customPlaylists.length === 1 ? 'playlist' : 'playlists'} · Proxy{' '}
                {pendingBackup.settings.proxyEnabled ? 'ON' : 'OFF'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => applyPending('merge')}
                data-testid="btn-backup-merge"
                data-tv-focusable="true"
                className="inline-flex items-center justify-center px-4 py-2 rounded-xl bg-[#06B6D4] hover:bg-[#22D3EE] text-[#000000] font-semibold text-xs transition-colors cursor-pointer whitespace-nowrap focus-visible:ring-2 focus-visible:ring-cyan-400"
              >
                Merge with Current
              </button>
              <button
                type="button"
                onClick={() => applyPending('replace')}
                data-testid="btn-backup-replace"
                data-tv-focusable="true"
                className="inline-flex items-center justify-center px-4 py-2 rounded-xl bg-[#111111] border border-red-500/40 hover:bg-red-500/15 text-red-300 font-medium text-xs transition-colors cursor-pointer whitespace-nowrap focus-visible:ring-2 focus-visible:ring-cyan-400"
              >
                Replace All
              </button>
              <button
                type="button"
                onClick={() => setPendingBackup(null)}
                data-tv-focusable="true"
                className="inline-flex items-center justify-center px-4 py-2 rounded-xl bg-[#111111] border border-[#262626] hover:bg-[#262626] text-[#FFFFFF] font-medium text-xs transition-colors cursor-pointer whitespace-nowrap focus-visible:ring-2 focus-visible:ring-cyan-400"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
