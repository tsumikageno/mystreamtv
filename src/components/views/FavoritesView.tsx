import React, { useState } from 'react';
import { AlertTriangle, ArrowRight, Check, Download, Star, Trash2 } from 'lucide-react';
import type { PlayableChannel } from '../../types/iptv';
import { exportChannelsAsM3u } from '../../lib/m3uExport';
import { ChannelCard } from '../ChannelCard';

interface FavoritesViewProps {
  channels: PlayableChannel[];
  nowPlayingChannelId: string | null;
  onPlay: (channel: PlayableChannel, queue: PlayableChannel[]) => void;
  onToggleFavorite: (channelId: string) => void;
  dismissedSet: Set<string>;
  onToggleDismissed: (channelId: string) => void;
  onBrowseLive: () => void;
  unavailableCount: number;
  onClearUnavailable: () => void;
}

export const FavoritesView: React.FC<FavoritesViewProps> = ({
  channels,
  nowPlayingChannelId,
  onPlay,
  onToggleFavorite,
  dismissedSet,
  onToggleDismissed,
  onBrowseLive,
  unavailableCount,
  onClearUnavailable,
}) => {
  const [exportedCount, setExportedCount] = useState<number | null>(null);

  const handleExportM3u = () => {
    const result = exportChannelsAsM3u(channels, 'favorites');
    if (result.ok) {
      setExportedCount(result.exportedChannelCount);
      window.setTimeout(() => setExportedCount(null), 2600);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#FFFFFF]">
            Favorites
          </h1>
          <p className="mt-1 text-sm text-[#A1A1AA] tabular-nums">
            {channels.length.toLocaleString()} saved{' '}
            {channels.length === 1 ? 'channel' : 'channels'} stored on this device
          </p>
        </div>

        {channels.length > 0 && (
          <button
            type="button"
            onClick={handleExportM3u}
            data-testid="btn-export-favorites-m3u"
            data-tv-focusable="true"
            aria-label="Export favorites as M3U"
            title="Export your visible favorites as an .m3u playlist (raw stream URLs)"
            className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 p-2 sm:px-4 sm:py-2 rounded-xl bg-[#111111] border border-[#262626] hover:bg-[#1A1A1A] hover:border-[#06B6D4]/50 text-sm font-medium text-[#FFFFFF] transition-colors cursor-pointer self-start sm:self-auto whitespace-nowrap focus-visible:ring-2 focus-visible:ring-cyan-400"
          >
            {exportedCount !== null ? (
              <>
                <Check className="w-4 h-4 text-[#22D3EE]" aria-hidden="true" />
                <span className="tabular-nums">
                  Exported {exportedCount.toLocaleString()}
                </span>
              </>
            ) : (
              <>
                <Download className="w-4 h-4 text-[#22D3EE]" aria-hidden="true" />
                <span className="hidden sm:inline">Export .m3u</span>
              </>
            )}
          </button>
        )}
      </div>

      {unavailableCount > 0 && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-amber-400/25 bg-amber-400/5 px-4 py-3">
          <div className="flex items-start gap-2.5 text-sm text-[#D4D4D8]">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" aria-hidden="true" />
            <p>
              {unavailableCount} saved {unavailableCount === 1 ? 'channel is' : 'channels are'} no longer available in the catalog or their source playlist was deleted.
            </p>
          </div>
          <button
            type="button"
            onClick={onClearUnavailable}
            data-tv-focusable="true"
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg border border-amber-400/30 px-3 py-2 text-xs font-semibold text-amber-300 transition-colors hover:bg-amber-400/10 focus-visible:ring-2 focus-visible:ring-amber-400"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            Remove unavailable
          </button>
        </div>
      )}

      {channels.length === 0 ? (
        <div className="bg-[#111111] border border-[#262626] rounded-2xl p-12 text-center flex flex-col items-center">
          <div className="w-14 h-14 rounded-2xl bg-[#06B6D4]/15 border border-[#06B6D4]/30 flex items-center justify-center text-[#22D3EE] mb-4">
            <Star className="w-7 h-7" aria-hidden="true" />
          </div>
          <h2 className="font-display text-xl font-semibold text-[#FFFFFF] mb-1.5">
            {unavailableCount > 0 ? 'No available favorites' : 'No favorites saved yet'}
          </h2>
          <p className="text-sm text-[#A1A1AA] max-w-md mb-6">
            {unavailableCount > 0
              ? 'Your remaining saved channels are unavailable. Remove the unavailable entries above or add new favorites from Live TV.'
              : 'Select the star button on any channel card or inside the video player to keep your go-to stations right here.'}
          </p>
          <button
            type="button"
            onClick={onBrowseLive}
            data-tv-focusable="true"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#06B6D4] hover:bg-[#22D3EE] text-[#000000] font-semibold text-base transition-colors cursor-pointer focus-visible:ring-2 focus-visible:ring-cyan-400"
          >
            Browse Live TV
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      ) : (
        <div
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-4"
          data-testid="favorites-grid"
        >
          {channels.map((channel) => (
            <ChannelCard
              key={channel.id}
              channel={channel}
              isNowPlaying={nowPlayingChannelId === channel.id}
              isFavorite={true}
              onPlay={(ch) => onPlay(ch, channels)}
              onToggleFavorite={onToggleFavorite}
              isDismissed={dismissedSet.has(channel.id)}
              onToggleDismissed={onToggleDismissed}
            />
          ))}
        </div>
      )}
    </div>
  );
};
