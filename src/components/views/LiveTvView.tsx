import React from 'react';
import { ChevronDown, RotateCcw, Tv } from 'lucide-react';
import type { PlayableChannel } from '../../types/iptv';
import { ChannelCard } from '../ChannelCard';

interface LiveTvViewProps {
  channels: PlayableChannel[];
  visibleCount: number;
  onLoadMore: () => void;
  favoriteSet: Set<string>;
  onPlay: (channel: PlayableChannel, queue: PlayableChannel[]) => void;
  onToggleFavorite: (channelId: string) => void;
  activeFilterSummary: string | null;
  onResetFilters: () => void;
  showingAvailableOnly?: boolean;
  onDisableAvailableOnly?: () => void;
}

export const LiveTvView: React.FC<LiveTvViewProps> = ({
  channels,
  visibleCount,
  onLoadMore,
  favoriteSet,
  onPlay,
  onToggleFavorite,
  activeFilterSummary,
  onResetFilters,
  showingAvailableOnly = false,
  onDisableAvailableOnly,
}) => {
  const visibleChannels = channels.slice(0, visibleCount);
  const remaining = Math.max(0, channels.length - visibleChannels.length);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#FFFFFF]">
            Live TV
          </h1>
          <p className="mt-1 text-sm text-[#A1A1AA] tabular-nums">
            Showing {visibleChannels.length.toLocaleString()} of{' '}
            {channels.length.toLocaleString()}{' '}
            {channels.length === 1 ? 'channel' : 'channels'}
            {showingAvailableOnly ? ' (available only)' : ''}
            {activeFilterSummary ? ` · ${activeFilterSummary}` : ''}
          </p>
        </div>

        {activeFilterSummary && (
          <button
            type="button"
            onClick={onResetFilters}
            data-tv-focusable="true"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#111111] border border-[#262626] hover:bg-[#1A1A1A] text-sm font-medium text-[#FFFFFF] transition-colors cursor-pointer self-start sm:self-auto whitespace-nowrap focus-visible:ring-2 focus-visible:ring-cyan-400"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            Reset filters
          </button>
        )}
      </div>

      {channels.length === 0 ? (
        <div className="bg-[#111111] border border-[#262626] rounded-2xl p-12 text-center flex flex-col items-center">
          <div className="w-14 h-14 rounded-2xl bg-[#1A1A1A] flex items-center justify-center text-[#A1A1AA] mb-4">
            <Tv className="w-7 h-7" aria-hidden="true" />
          </div>
          <h2 className="font-display text-xl font-semibold text-[#FFFFFF] mb-1.5">
            No channels found
          </h2>
          <p className="text-sm text-[#A1A1AA] max-w-md mb-6">
            {showingAvailableOnly
              ? 'No verified online channels match your current filters. You can clear filters or show the full iptv-org catalog.'
              : 'Your current search or filter combination returned zero playable streams.'}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onResetFilters}
              data-tv-focusable="true"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#06B6D4] hover:bg-[#22D3EE] text-[#000000] font-semibold text-sm transition-colors cursor-pointer focus-visible:ring-2 focus-visible:ring-cyan-400"
            >
              Clear all filters
            </button>
            {showingAvailableOnly && onDisableAvailableOnly && (
              <button
                type="button"
                onClick={onDisableAvailableOnly}
                data-tv-focusable="true"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1A1A1A] border border-[#262626] hover:bg-[#262626] text-[#FFFFFF] font-medium text-sm transition-colors cursor-pointer focus-visible:ring-2 focus-visible:ring-cyan-400"
              >
                Show full catalog
              </button>
            )}
          </div>
        </div>
      ) : (
        <>
          <div
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-4"
            data-testid="channel-grid"
          >
            {visibleChannels.map((channel) => (
              <ChannelCard
                key={channel.id}
                channel={channel}
                isFavorite={favoriteSet.has(channel.id)}
                onPlay={(ch) => onPlay(ch, channels)}
                onToggleFavorite={onToggleFavorite}
              />
            ))}
          </div>

          {remaining > 0 && (
            <div className="pt-4 flex flex-col items-center gap-2">
              <button
                type="button"
                onClick={onLoadMore}
                data-tv-focusable="true"
                className="inline-flex items-center gap-2 px-8 py-3.5 rounded-xl bg-[#111111] border border-[#262626] hover:bg-[#1A1A1A] hover:border-[#06B6D4]/50 text-[#FFFFFF] font-semibold text-base transition-colors cursor-pointer whitespace-nowrap focus-visible:ring-2 focus-visible:ring-cyan-400"
              >
                <ChevronDown className="w-5 h-5 text-[#22D3EE]" aria-hidden="true" />
                Load More Channels ({remaining.toLocaleString()} left)
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
};
