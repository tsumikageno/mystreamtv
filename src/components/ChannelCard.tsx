import React from 'react';
import { Play, Star, Lock, ThumbsDown } from 'lucide-react';
import type { PlayableChannel } from '../types/iptv';
import { ChannelLogo } from './ChannelLogo';

interface ChannelCardProps {
  channel: PlayableChannel;
  isFavorite: boolean;
  onPlay: (channel: PlayableChannel) => void;
  onToggleFavorite: (channelId: string) => void;
  layout?: 'grid' | 'row';
  isNowPlaying?: boolean;
  onAddToUnavailable?: (channelId: string) => void;
  isUnavailable?: boolean;
  isDismissed?: boolean;
  onToggleDismissed?: (channelId: string) => void;
}

export const ChannelCard: React.FC<ChannelCardProps> = ({
  channel,
  isFavorite,
  onPlay,
  onToggleFavorite,
  layout = 'grid',
  isNowPlaying = false,
  onAddToUnavailable,
  isUnavailable = false,
  isDismissed = false,
  onToggleDismissed,
}) => {
  const primaryCategory = channel.categoryNames[0] || 'General';
  const streamCountLabel =
    channel.streams.length === 1 ? '1 stream' : `${channel.streams.length} streams`;

  return (
    <article
      data-online={channel.hasOnlineStream ? 'true' : undefined}
      data-now-playing={isNowPlaying ? 'true' : undefined}
      className={`group relative min-h-[148px] bg-[#111111] border border-[#262626] rounded-2xl transition-colors hover:bg-[#1A1A1A] hover:border-[#3A3A3A] ${
        layout === 'row' ? 'w-[260px] sm:w-[276px] shrink-0' : 'w-full'
      }`}
    >
      <button
        type="button"
        onClick={() => onPlay(channel)}
        data-tv-focusable="true"
        aria-label={`${isNowPlaying ? 'Now playing' : 'Play'} ${channel.name}${channel.sourceDisabled ? ' (source playlist disabled)' : channel.hasOnlineStream ? ' (online)' : ''}`}
        className="w-full h-full min-h-[148px] text-left p-4 pr-10 rounded-2xl flex flex-col justify-between gap-3.5 cursor-pointer focus-visible:ring-2 focus-visible:ring-cyan-400"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="relative shrink-0">
            <ChannelLogo name={channel.name} logoUrl={channel.logoUrl} seed={channel.id} size="md" />
            <span
              className="absolute inset-0 rounded-xl bg-black/70 opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity flex items-center justify-center text-[#22D3EE]"
              aria-hidden="true"
            >
              <Play className="w-6 h-6 fill-current" />
            </span>
            {channel.hasOnlineStream && (
              <span
                title="Verified online stream"
                aria-label="Verified online stream"
                data-testid="online-status-dot"
                className="pointer-events-none absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-emerald-400 ring-2 ring-[#111111] group-hover:ring-[#1A1A1A] shadow-[0_0_8px_rgba(52,211,153,0.7)] transition-opacity group-hover:opacity-0"
              />
            )}
          </div>

          <div className={`min-w-0 flex-1 ${isNowPlaying ? 'pr-20' : ''}`}>
            <h3 className="font-display text-[15px] font-semibold text-[#FFFFFF] leading-snug line-clamp-2">
              {channel.name}
            </h3>
            <p className="mt-1 text-xs text-[#A1A1AA] truncate">
              {channel.countryFlag ? `${channel.countryFlag} ` : ''}
              {channel.countryName}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs text-[#A1A1AA] border-t border-[#262626] pt-3 min-w-0 pr-2">
          <span className="truncate text-[#FFFFFF]/80">{primaryCategory}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums whitespace-nowrap shrink-0">
            {streamCountLabel}
          </span>
          {channel.sourceDisabled && (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-amber-400 whitespace-nowrap shrink-0">Playlist disabled</span>
            </>
          )}
          {channel.isCustom && (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-[#22D3EE] whitespace-nowrap shrink-0">Custom</span>
            </>
          )}
          {!channel.hasHttpsStream && !channel.isCustom && (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-amber-400 whitespace-nowrap shrink-0">HTTP</span>
            </>
          )}
        </div>
      </button>

      {isNowPlaying && (
        <span
          className="pointer-events-none absolute top-3 right-12 z-10 inline-flex items-center gap-1.5 rounded-full border border-[#06B6D4]/35 bg-[#06252B]/95 px-2 py-1 text-[9px] font-bold tracking-[0.12em] text-[#67E8F9] shadow-[0_0_12px_rgba(6,182,212,0.12)]"
          aria-label={`${channel.name} is now playing`}
          data-testid="now-playing-badge"
        >
          <span className="h-1.5 w-1.5 rounded-full bg-[#22D3EE] animate-pulse" aria-hidden="true" />
          NOW PLAYING
        </span>
      )}

      {onToggleDismissed && (
        <button
          type="button"
          onClick={() => onToggleDismissed(channel.id)}
          data-tv-focusable="true"
          aria-label={isDismissed ? `Restore ${channel.name} recommendations` : `Not interested in ${channel.name}`}
          aria-pressed={isDismissed}
          title={isDismissed ? 'Restore recommendations' : 'Not interested'}
          className={`absolute top-[3.25rem] right-2 z-10 min-h-11 min-w-11 p-2 rounded-xl transition-colors focus-visible:ring-2 focus-visible:ring-cyan-400 ${
            isDismissed
              ? 'text-amber-300 bg-amber-400/15 hover:bg-amber-400/25'
              : 'text-[#A1A1AA] hover:text-white hover:bg-black/60'
          }`}
        >
          <ThumbsDown className="w-4 h-4" aria-hidden="true" />
        </button>
      )}
      {onAddToUnavailable && !isUnavailable && (
        <button type="button" onClick={() => onAddToUnavailable(channel.id)} data-tv-focusable="true" aria-label={`Move ${channel.name} to Unavailable`} title="Move to Unavailable" className="absolute bottom-2 right-2 z-10 min-h-11 min-w-11 p-2 rounded-xl text-[#A1A1AA] hover:text-amber-300 hover:bg-black/60 focus-visible:ring-2 focus-visible:ring-cyan-400">
          <Lock className="w-4 h-4" aria-hidden="true" />
        </button>
      )}
      <button
        type="button"
        onClick={() => onToggleFavorite(channel.id)}
        data-tv-focusable="true"
        aria-label={
          isFavorite
            ? `Remove ${channel.name} from favorites`
            : `Add ${channel.name} to favorites`
        }
        aria-pressed={isFavorite}
        className={`absolute top-2 right-2 min-h-11 min-w-11 p-2 rounded-xl transition-colors cursor-pointer focus-visible:ring-2 focus-visible:ring-cyan-400 ${
          isFavorite
            ? 'text-[#22D3EE] bg-[#06B6D4]/15 hover:bg-[#06B6D4]/25'
            : 'text-[#A1A1AA] hover:text-[#FFFFFF] hover:bg-black/60'
        }`}
      >
        <Star
          className={`w-4 h-4 ${isFavorite ? 'fill-current' : ''}`}
          aria-hidden={true}
        />
      </button>
    </article>
  );
};
