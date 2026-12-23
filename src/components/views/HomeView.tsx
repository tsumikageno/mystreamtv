import React from 'react';
import { ArrowRight, Play, Star, ListVideo, Heart, Grid2X2, Tv, ThumbsDown } from 'lucide-react';
import type { PlayableChannel, RawCategory } from '../../types/iptv';
import { ChannelCard } from '../ChannelCard';
import { ChannelLogo } from '../ChannelLogo';
import { sortCategoriesForFilterBar } from '../../lib/iptvData';

interface HomeViewProps {
  featured: PlayableChannel | null;
  recentChannels: PlayableChannel[];
  favoriteChannels: PlayableChannel[];
  recommendedChannels: PlayableChannel[];
  favoriteSet: Set<string>;
  nowPlayingChannelId: string | null;
  categories: RawCategory[];
  totalChannels: number;
  totalCountries: number;
  onPlay: (channel: PlayableChannel, queue: PlayableChannel[]) => void;
  onToggleFavorite: (channelId: string) => void;
  onDismissChannel: (channelId: string) => void;
  dismissedSet: Set<string>;
  onToggleDismissed: (channelId: string) => void;
  onOpenLive: (categoryId?: string) => void;
  onOpenFavorites: () => void;
  hasActiveSearchOrFilter: boolean;
  filteredPreview: PlayableChannel[];
  showingAvailableOnly?: boolean;
  onDisableAvailableOnly?: () => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  featured,
  recentChannels,
  favoriteChannels,
  recommendedChannels,
  favoriteSet,
  nowPlayingChannelId,
  categories,
  totalChannels,
  totalCountries,
  onPlay,
  onToggleFavorite,
  onDismissChannel,
  dismissedSet,
  onToggleDismissed,
  onOpenLive,
  onOpenFavorites,
  hasActiveSearchOrFilter,
  filteredPreview,
  showingAvailableOnly = false,
  onDisableAvailableOnly,
}) => {
  const quickCategories = sortCategoriesForFilterBar(categories).slice(0, 8);

  if (hasActiveSearchOrFilter) {
    return (
      <div className="space-y-6">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#FFFFFF]">
              Matching Channels
            </h1>
            <p className="mt-1 text-sm text-[#A1A1AA] tabular-nums">
              {filteredPreview.length.toLocaleString()}{' '}
              {filteredPreview.length === 1 ? 'channel' : 'channels'} found
            </p>
          </div>
          <button
            type="button"
            onClick={() => onOpenLive()}
            aria-label="View all in Live TV"
            title="View all in Live TV"
            data-tv-focusable="true"
            className="inline-flex min-h-10 min-w-10 items-center justify-center gap-1.5 rounded-lg text-sm font-medium text-[#22D3EE] hover:text-[#67E8F9] whitespace-nowrap cursor-pointer"
          >
<span className="hidden sm:inline">View all in Live TV</span>
            <ListVideo className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {filteredPreview.length === 0 ? (
          <div className="bg-[#111111] border border-[#262626] rounded-2xl p-10 text-center">
            <p className="font-display text-lg font-semibold text-[#FFFFFF] mb-1">
              No channels match your filters
            </p>
            <p className="text-sm text-[#A1A1AA]">
              Try a different search term, country, or category.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-4">
            {filteredPreview.slice(0, 24).map((channel) => (
              <ChannelCard
                key={channel.id}
                channel={channel}
                isNowPlaying={nowPlayingChannelId === channel.id}
                isFavorite={favoriteSet.has(channel.id)}
                onPlay={(ch) => onPlay(ch, filteredPreview)}
                onToggleFavorite={onToggleFavorite}
                isDismissed={dismissedSet.has(channel.id)}
                onToggleDismissed={onToggleDismissed}
              />
            ))}
          </div>
        )}
      </div>
    );
  }

  if (!featured && totalChannels === 0) {
    return (
      <div className="bg-[#111111] border border-[#262626] rounded-2xl p-12 text-center flex flex-col items-center">
        <h1 className="font-display text-2xl font-bold text-[#FFFFFF] mb-2">
          No verified online channels right now
        </h1>
        <p className="text-sm text-[#A1A1AA] max-w-md mb-6">
          {showingAvailableOnly
            ? 'The availability list did not match any playable channels. You can browse the full iptv-org catalog instead.'
            : 'No playable channels are currently available.'}
        </p>
        {showingAvailableOnly && onDisableAvailableOnly && (
          <button
            type="button"
            onClick={onDisableAvailableOnly}
            data-tv-focusable="true"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#06B6D4] hover:bg-[#22D3EE] text-[#000000] font-semibold text-sm transition-colors cursor-pointer focus-visible:ring-2 focus-visible:ring-cyan-400"
          >
            Show full catalog
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-10">
      {/* Featured Hero Spotlight */}
      {featured && (
        <section
          aria-label="Featured channel"
          className="relative overflow-hidden rounded-3xl bg-[#111111] border border-[#262626] p-6 sm:p-8 lg:p-10"
        >
          {/* Subtle atmospheric cyan glow over matte black */}
          <div
            className="pointer-events-none absolute -right-24 -top-24 w-96 h-96 rounded-full bg-[#06B6D4]/8 blur-3xl"
            aria-hidden="true"
          />
          <div className="relative flex flex-col xl:flex-row xl:items-center xl:justify-between gap-6 xl:gap-8">
            <div className="flex flex-col sm:flex-row sm:items-center gap-6 w-full min-w-0">
              <ChannelLogo
                name={featured.name}
                logoUrl={featured.logoUrl}
                seed={featured.id}
                size="xl"
              />
              <div className="min-w-0">
                <p className="text-sm font-medium text-[#22D3EE] mb-1.5">
                  {recentChannels[0]?.id === featured.id ? 'Continue Watching' : 'Featured Broadcast'}
                </p>
                <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#FFFFFF] tracking-tight leading-tight break-words">
                  {featured.name}
                </h1>
                <div className="mt-2.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm text-[#A1A1AA]">
                  <span>
                    {featured.countryFlag ? `${featured.countryFlag} ` : ''}
                    {featured.countryName}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{featured.categoryNames.slice(0, 2).join(', ') || 'General'}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">
                    {featured.streams.length}{' '}
                    {featured.streams.length === 1 ? 'stream' : 'streams'}
                  </span>
                </div>
                <p className="mt-4 text-sm text-[#A1A1AA] tabular-nums">
                  {totalChannels.toLocaleString()} live channels across{' '}
                  {totalCountries.toLocaleString()} countries &amp; territories
                </p>
              </div>
            </div>

            <div className="flex w-full flex-wrap items-center gap-3 xl:w-auto xl:shrink-0">
              <button
                type="button"
                onClick={() => onPlay(featured, recommendedChannels)}
                data-tv-focusable="true"
                className="inline-flex items-center gap-2.5 px-7 py-3.5 rounded-xl bg-[#06B6D4] hover:bg-[#22D3EE] text-[#000000] font-semibold text-base transition-colors cursor-pointer whitespace-nowrap focus-visible:ring-2 focus-visible:ring-cyan-400"
              >
                <Play className="w-5 h-5 fill-current" aria-hidden="true" />
                Watch Live
              </button>
              <button
                type="button"
                onClick={() => onDismissChannel(featured.id)}
                aria-label={`Not interested in ${featured.name}`}
                title="Not interested"
                data-tv-focusable="true"
                className="inline-flex items-center justify-center min-h-11 min-w-11 rounded-xl border border-[#262626] bg-[#1A1A1A] text-[#A1A1AA] hover:text-white hover:bg-[#262626] transition-colors cursor-pointer focus-visible:ring-2 focus-visible:ring-cyan-400"
              >
                <ThumbsDown className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onToggleFavorite(featured.id)}
                aria-label={favoriteSet.has(featured.id) ? "Remove from favorites" : "Add to favorites"}
                title={favoriteSet.has(featured.id) ? "Remove from favorites" : "Add to favorites"}
                data-tv-focusable="true"
                aria-pressed={favoriteSet.has(featured.id)}
                className={`inline-flex items-center gap-2 px-5 py-3.5 rounded-xl border text-base font-medium transition-colors cursor-pointer whitespace-nowrap focus-visible:ring-2 focus-visible:ring-cyan-400 ${
                  favoriteSet.has(featured.id)
                    ? 'bg-[#06B6D4]/15 border-[#06B6D4]/45 text-[#22D3EE]'
                    : 'bg-[#1A1A1A] border-[#262626] text-[#FFFFFF] hover:bg-[#262626]'
                }`}
              >
                <Star
                  className={`w-4 h-4 ${favoriteSet.has(featured.id) ? 'fill-current' : ''}`}
                  aria-hidden="true"
                />
                <span className="hidden sm:inline">{favoriteSet.has(featured.id) ? 'Saved' : 'Favorite'}</span>
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Recently Watched row */}
      {recentChannels.length > 0 && (
        <section aria-labelledby="recent-heading" className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <h2 id="recent-heading" className="font-display text-xl sm:text-2xl font-bold text-[#FFFFFF]">
              Recently Watched
            </h2>
            <span className="text-sm text-[#A1A1AA] tabular-nums">
              {recentChannels.length} {recentChannels.length === 1 ? 'channel' : 'channels'}
            </span>
          </div>
          <div className="flex gap-4 overflow-x-auto pb-2 no-scrollbar">
            {recentChannels.slice(0, 12).map((channel) => (
              <ChannelCard
                key={channel.id}
                channel={channel}
                isNowPlaying={nowPlayingChannelId === channel.id}
                layout="row"
                isFavorite={favoriteSet.has(channel.id)}
                onPlay={(ch) => onPlay(ch, recentChannels)}
                onToggleFavorite={onToggleFavorite}
                isDismissed={dismissedSet.has(channel.id)}
                onToggleDismissed={onToggleDismissed}
              />
            ))}
          </div>
        </section>
      )}

      {/* Favorites row */}
      {favoriteChannels.length > 0 && (
        <section aria-labelledby="fav-heading" className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <h2 id="fav-heading" className="font-display text-xl sm:text-2xl font-bold text-[#FFFFFF]">
              Your Favorites
            </h2>
            <button
              type="button"
              onClick={onOpenFavorites}
              aria-label="See all favorites" title="See all favorites" data-tv-focusable="true"
              className="inline-flex min-h-10 min-w-10 justify-center rounded-lg items-center gap-1.5 text-sm font-medium text-[#22D3EE] hover:text-[#67E8F9] whitespace-nowrap cursor-pointer"
            >
  <span className="hidden sm:inline">See all</span>
              <Heart className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
          <div className="flex gap-4 overflow-x-auto pb-2 no-scrollbar">
            {favoriteChannels.slice(0, 12).map((channel) => (
              <ChannelCard
                key={channel.id}
                channel={channel}
                isNowPlaying={nowPlayingChannelId === channel.id}
                layout="row"
                isFavorite={true}
                onPlay={(ch) => onPlay(ch, favoriteChannels)}
                onToggleFavorite={onToggleFavorite}
                isDismissed={dismissedSet.has(channel.id)}
                onToggleDismissed={onToggleDismissed}
              />
            ))}
          </div>
        </section>
      )}

      {/* Quick Browse by Category */}
      <section aria-labelledby="categories-heading" className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <h2 id="categories-heading" className="font-display text-xl sm:text-2xl font-bold text-[#FFFFFF]">
            Browse by Category
          </h2>
          <button
            type="button"
            onClick={() => onOpenLive('all')}
            aria-label="View all channels"
            title="View all channels"
            data-tv-focusable="true"
            className="inline-flex min-h-10 min-w-10 items-center justify-center gap-1.5 rounded-lg text-sm font-medium text-[#22D3EE] hover:text-[#67E8F9] whitespace-nowrap cursor-pointer"
          >
<span className="hidden sm:inline">All Channels</span>
            <Grid2X2 className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
          {quickCategories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => onOpenLive(cat.id.toLowerCase())}
              data-tv-focusable="true"
              className="group flex items-center justify-between gap-3 px-5 py-4 rounded-2xl bg-[#111111] border border-[#262626] hover:bg-[#1A1A1A] hover:border-[#06B6D4]/50 text-left transition-colors cursor-pointer focus-visible:ring-2 focus-visible:ring-cyan-400"
            >
              <span className="font-display text-base font-semibold text-[#FFFFFF] truncate">
                {cat.name}
              </span>
              <ArrowRight
                className="w-4 h-4 text-[#A1A1AA] group-hover:text-[#22D3EE] shrink-0 transition-transform group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </button>
          ))}
        </div>
      </section>

      {/* Recommended Live Channels grid */}
      <section aria-labelledby="live-now-heading" className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <h2 id="live-now-heading" className="font-display text-xl sm:text-2xl font-bold text-[#FFFFFF]">
            Explore Live TV
          </h2>
          <button
            type="button"
            onClick={() => onOpenLive('all')}
            aria-label="Open full guide"
            title="Open full guide"
            data-tv-focusable="true"
            className="inline-flex min-h-10 min-w-10 items-center justify-center gap-1.5 rounded-lg text-sm font-medium text-[#22D3EE] hover:text-[#67E8F9] whitespace-nowrap cursor-pointer"
          >
<span className="hidden sm:inline">Full Guide</span>
            <Tv className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-4">
          {recommendedChannels.slice(0, 12).map((channel) => (
            <ChannelCard
              key={channel.id}
              channel={channel}
              isNowPlaying={nowPlayingChannelId === channel.id}
              isFavorite={favoriteSet.has(channel.id)}
              onPlay={(ch) => onPlay(ch, recommendedChannels)}
              onToggleFavorite={onToggleFavorite}
              isDismissed={dismissedSet.has(channel.id)}
              onToggleDismissed={onToggleDismissed}
            />
          ))}
        </div>
      </section>
    </div>
  );
};
