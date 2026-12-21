import React from 'react';
import { ArrowRight, Star } from 'lucide-react';
import type { PlayableChannel } from '../../types/iptv';
import { ChannelCard } from '../ChannelCard';

interface FavoritesViewProps {
  channels: PlayableChannel[];
  onPlay: (channel: PlayableChannel, queue: PlayableChannel[]) => void;
  onToggleFavorite: (channelId: string) => void;
  onBrowseLive: () => void;
}

export const FavoritesView: React.FC<FavoritesViewProps> = ({
  channels,
  onPlay,
  onToggleFavorite,
  onBrowseLive,
}) => {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#FFFFFF]">
          Favorites
        </h1>
        <p className="mt-1 text-sm text-[#A1A1AA] tabular-nums">
          {channels.length.toLocaleString()} saved{' '}
          {channels.length === 1 ? 'channel' : 'channels'} stored on this device
        </p>
      </div>

      {channels.length === 0 ? (
        <div className="bg-[#111111] border border-[#262626] rounded-2xl p-12 text-center flex flex-col items-center">
          <div className="w-14 h-14 rounded-2xl bg-[#06B6D4]/15 border border-[#06B6D4]/30 flex items-center justify-center text-[#22D3EE] mb-4">
            <Star className="w-7 h-7" aria-hidden="true" />
          </div>
          <h2 className="font-display text-xl font-semibold text-[#FFFFFF] mb-1.5">
            No favorites saved yet
          </h2>
          <p className="text-sm text-[#A1A1AA] max-w-md mb-6">
            Select the star button on any channel card or inside the video player to keep your
            go-to stations right here.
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
              isFavorite={true}
              onPlay={(ch) => onPlay(ch, channels)}
              onToggleFavorite={onToggleFavorite}
            />
          ))}
        </div>
      )}
    </div>
  );
};
