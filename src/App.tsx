import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  IptvCatalog,
  LoadProgress,
  NavSection,
  PlayableChannel,
  UserSettings,
} from './types/iptv';
import {
  clearCatalogMemoryCache,
  filterChannels,
  loadIptvCatalog,
  pickFeaturedChannel,
} from './lib/iptvData';
import {
  loadFavorites,
  loadRecent,
  loadSettings,
  loadSidebarCollapsed,
  recordRecentId,
  saveFavorites,
  saveRecent,
  saveSettings,
  saveSidebarCollapsed,
  toggleFavoriteId,
} from './lib/storage';
import { useDpadNavigation } from './hooks/useDpadNavigation';
import { LoadingScreen } from './components/LoadingScreen';
import { ErrorScreen } from './components/ErrorScreen';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { HomeView } from './components/views/HomeView';
import { LiveTvView } from './components/views/LiveTvView';
import { FavoritesView } from './components/views/FavoritesView';
import { SettingsView } from './components/views/SettingsView';
import { VideoPlayerOverlay } from './components/VideoPlayerOverlay';

const PAGE_SIZE = 48;

export default function App() {
  const mainScrollRef = useRef<HTMLElement>(null);
  const [catalog, setCatalog] = useState<IptvCatalog | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [progress, setProgress] = useState<LoadProgress>({
    step: 0,
    totalSteps: 7,
    label: 'Initializing MyStreamTV...',
    percent: 4,
  });

  const [settings, setSettings] = useState<UserSettings>(() => loadSettings());
  const [favoriteIds, setFavoriteIds] = useState<string[]>(() => loadFavorites());
  const [recentIds, setRecentIds] = useState<string[]>(() => loadRecent());
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() =>
    loadSidebarCollapsed()
  );

  const [activeSection, setActiveSection] = useState<NavSection>('home');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCountry, setSelectedCountry] = useState<string>(() => settings.defaultCountry);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  // Active playback queue, channel & full/mini Picture-in-Picture mode
  const [activeQueue, setActiveQueue] = useState<PlayableChannel[]>([]);
  const [activeChannelId, setActiveChannelId] = useState<string | null>(null);
  const [playerMode, setPlayerMode] = useState<'full' | 'mini'>('full');
  const [focusProxyNonce, setFocusProxyNonce] = useState(0);

  const fetchCatalog = useCallback(async (forceRefresh = false) => {
    setLoadError(null);
    setProgress({
      step: 0,
      totalSteps: 7,
      label: forceRefresh ? 'Refreshing channel guide...' : 'Initializing MyStreamTV...',
      percent: 6,
    });
    if (forceRefresh) {
      clearCatalogMemoryCache();
      setCatalog(null);
    }
    try {
      const data = await loadIptvCatalog((p) => setProgress(p), forceRefresh);
      setCatalog(data);
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Unable to connect to the public iptv-org API. Check your connection and try again.';
      setLoadError(message);
    }
  }, []);

  useEffect(() => {
    void fetchCatalog(false);
  }, [fetchCatalog]);

  // Reset pagination whenever filters change
  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [
    searchQuery,
    selectedCountry,
    selectedCategory,
    settings.defaultLanguage,
    settings.showAvailableOnly,
    activeSection,
  ]);

  const favoriteSet = useMemo(() => new Set(favoriteIds), [favoriteIds]);

  const handleToggleCollapse = useCallback(() => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      saveSidebarCollapsed(next);
      return next;
    });
  }, []);

  const handleToggleFavorite = useCallback((channelId: string) => {
    setFavoriteIds((prev) => {
      const next = toggleFavoriteId(prev, channelId);
      saveFavorites(next);
      return next;
    });
  }, []);

  const handleUpdateSettings = useCallback((next: UserSettings) => {
    setSettings((prev) => {
      saveSettings(next);
      if (prev.defaultCountry !== next.defaultCountry) {
        setSelectedCountry(next.defaultCountry);
      }
      return next;
    });
  }, []);

  const handleClearRecent = useCallback(() => {
    setRecentIds([]);
    saveRecent([]);
  }, []);

  const handleClearFavorites = useCallback(() => {
    setFavoriteIds([]);
    saveFavorites([]);
  }, []);

  const handlePlayChannel = useCallback((channel: PlayableChannel, queue: PlayableChannel[]) => {
    setActiveQueue(queue.length > 0 ? queue : [channel]);
    setActiveChannelId(channel.id);
    setPlayerMode('full');
    setRecentIds((prev) => {
      const next = recordRecentId(prev, channel.id);
      saveRecent(next);
      return next;
    });
  }, []);

  const activeChannel = useMemo(() => {
    if (!activeChannelId || !catalog) return null;
    return catalog.channelById.get(activeChannelId) || null;
  }, [activeChannelId, catalog]);

  const activeQueueIndex = useMemo(() => {
    if (!activeChannelId) return -1;
    return activeQueue.findIndex((ch) => ch.id === activeChannelId);
  }, [activeChannelId, activeQueue]);

  const handlePrevChannel = useCallback(() => {
    if (activeQueue.length <= 1 || activeQueueIndex === -1) return;
    const nextIdx = (activeQueueIndex - 1 + activeQueue.length) % activeQueue.length;
    const nextChannel = activeQueue[nextIdx];
    setActiveChannelId(nextChannel.id);
    setRecentIds((prev) => {
      const next = recordRecentId(prev, nextChannel.id);
      saveRecent(next);
      return next;
    });
  }, [activeQueue, activeQueueIndex]);

  const handleNextChannel = useCallback(() => {
    if (activeQueue.length <= 1 || activeQueueIndex === -1) return;
    const nextIdx = (activeQueueIndex + 1) % activeQueue.length;
    const nextChannel = activeQueue[nextIdx];
    setActiveChannelId(nextChannel.id);
    setRecentIds((prev) => {
      const next = recordRecentId(prev, nextChannel.id);
      saveRecent(next);
      return next;
    });
  }, [activeQueue, activeQueueIndex]);

  // Global D-pad spatial navigation when full player isn't capturing keys
  useDpadNavigation({
    enabled: Boolean(catalog) && (!activeChannel || playerMode === 'mini'),
    onEscape: () => {
      if (mobileMenuOpen) {
        setMobileMenuOpen(false);
      } else if (searchQuery) {
        setSearchQuery('');
      }
    },
  });

  const availabilityFilterActive = Boolean(
    catalog?.availability.loaded && settings.showAvailableOnly
  );

  const discoverableChannels = useMemo(() => {
    if (!catalog) return [];
    return filterChannels(catalog.channels, {
      availableOnly: settings.showAvailableOnly,
      hasAvailabilityData: catalog.availability.loaded,
    });
  }, [catalog, settings.showAvailableOnly]);

  const filteredChannels = useMemo(() => {
    if (!catalog) return [];
    return filterChannels(catalog.channels, {
      search: searchQuery,
      country: selectedCountry,
      category: selectedCategory,
      language: settings.defaultLanguage,
      availableOnly: settings.showAvailableOnly,
      hasAvailabilityData: catalog.availability.loaded,
    });
  }, [
    catalog,
    searchQuery,
    selectedCountry,
    selectedCategory,
    settings.defaultLanguage,
    settings.showAvailableOnly,
  ]);

  const favoriteChannels = useMemo(() => {
    if (!catalog) return [];
    return favoriteIds
      .map((id) => catalog.channelById.get(id))
      .filter((ch): ch is PlayableChannel => Boolean(ch));
  }, [catalog, favoriteIds]);

  const homeFavoriteChannels = useMemo(() => {
    if (!availabilityFilterActive) return favoriteChannels;
    return favoriteChannels.filter((ch) => ch.hasOnlineStream);
  }, [favoriteChannels, availabilityFilterActive]);

  const filteredFavorites = useMemo(() => {
    if (!searchQuery.trim() && selectedCountry === 'ALL' && selectedCategory === 'all') {
      return favoriteChannels;
    }
    return filterChannels(favoriteChannels, {
      search: searchQuery,
      country: selectedCountry,
      category: selectedCategory,
    });
  }, [favoriteChannels, searchQuery, selectedCountry, selectedCategory]);

  const recentChannels = useMemo(() => {
    if (!catalog) return [];
    const list = recentIds
      .map((id) => catalog.channelById.get(id))
      .filter((ch): ch is PlayableChannel => Boolean(ch));
    return availabilityFilterActive ? list.filter((ch) => ch.hasOnlineStream) : list;
  }, [catalog, recentIds, availabilityFilterActive]);

  const featuredChannel = useMemo(() => {
    if (!catalog) return null;
    return pickFeaturedChannel(discoverableChannels, recentIds, favoriteIds);
  }, [catalog, discoverableChannels, recentIds, favoriteIds]);

  const recommendedChannels = useMemo(() => {
    if (!catalog) return [];
    return filterChannels(discoverableChannels, {
      country: settings.defaultCountry,
      language: settings.defaultLanguage,
    });
  }, [catalog, discoverableChannels, settings.defaultCountry, settings.defaultLanguage]);

  const activeFilterSummary = useMemo(() => {
    const parts: string[] = [];
    if (searchQuery.trim()) parts.push(`"${searchQuery.trim()}"`);
    if (selectedCountry !== 'ALL' && catalog) {
      const country = catalog.countries.find((c) => c.code === selectedCountry);
      parts.push(country ? country.name : selectedCountry);
    }
    if (selectedCategory !== 'all' && catalog) {
      const cat = catalog.categories.find((c) => c.id.toLowerCase() === selectedCategory);
      parts.push(cat ? cat.name : selectedCategory);
    }
    if (settings.defaultLanguage !== 'all') {
      parts.push(`Language: ${settings.defaultLanguage.toUpperCase()}`);
    }
    return parts.length > 0 ? parts.join(' · ') : null;
  }, [searchQuery, selectedCountry, selectedCategory, settings.defaultLanguage, catalog]);

  const handleResetFilters = useCallback(() => {
    setSearchQuery('');
    setSelectedCountry('ALL');
    setSelectedCategory('all');
    if (settings.defaultLanguage !== 'all' || settings.defaultCountry !== 'ALL') {
      handleUpdateSettings({
        ...settings,
        defaultCountry: 'ALL',
        defaultLanguage: 'all',
      });
    }
  }, [settings, handleUpdateSettings]);

  const scrollMainToTop = useCallback(() => {
    mainScrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleOpenLive = useCallback(
    (categoryId?: string) => {
      if (categoryId) {
        setSelectedCategory(categoryId);
      }
      setActiveSection('live');
      scrollMainToTop();
    },
    [scrollMainToTop]
  );

  const handleSelectCategory = useCallback(
    (categoryId: string) => {
      setSelectedCategory(categoryId);
      if (activeSection !== 'live' && activeSection !== 'favorites') {
        setActiveSection('live');
      }
      scrollMainToTop();
    },
    [activeSection, scrollMainToTop]
  );

  const handleOpenProxySettings = useCallback(() => {
    setActiveChannelId(null);
    setPlayerMode('full');
    setActiveSection('settings');
    setFocusProxyNonce((n) => n + 1);
  }, []);

  const hasActiveSearchOrFilter =
    Boolean(searchQuery.trim()) ||
    selectedCountry !== settings.defaultCountry ||
    selectedCategory !== 'all';

  if (loadError) {
    return <ErrorScreen message={loadError} onRetry={() => void fetchCatalog(true)} />;
  }

  if (!catalog) {
    return <LoadingScreen progress={progress} />;
  }

  return (
    <div className="h-dvh w-full overflow-hidden bg-[#000000] text-[#FFFFFF] flex">
      <Sidebar
        activeSection={activeSection}
        onSelectSection={(section) => {
          setActiveSection(section);
          scrollMainToTop();
        }}
        totalChannels={discoverableChannels.length}
        favoritesCount={favoriteChannels.length}
        categories={catalog.categories}
        selectedCategory={selectedCategory}
        onSelectCategory={handleSelectCategory}
        isCollapsed={sidebarCollapsed}
        onToggleCollapse={handleToggleCollapse}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 min-w-0 h-full flex flex-col overflow-hidden">
        <TopBar
          activeSection={activeSection}
          searchQuery={searchQuery}
          onSearchChange={(value) => {
            setSearchQuery(value);
            if (activeSection === 'settings' && value.trim()) {
              setActiveSection('live');
            }
          }}
          selectedCountry={selectedCountry}
          onCountryChange={(code) => {
            setSelectedCountry(code);
            if (activeSection === 'settings') {
              setActiveSection('live');
            }
          }}
          countries={catalog.countries}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
        />

        <main
          ref={mainScrollRef}
          className={`flex-1 min-h-0 overflow-y-auto px-4 sm:px-6 lg:px-8 pt-6 lg:pt-8 w-full ${
            activeChannel && playerMode === 'mini' ? 'pb-52 sm:pb-44' : 'pb-8'
          }`}
        >
          {activeSection === 'home' && (
            <HomeView
              featured={featuredChannel}
              recentChannels={recentChannels}
              favoriteChannels={homeFavoriteChannels}
              recommendedChannels={recommendedChannels}
              favoriteSet={favoriteSet}
              categories={catalog.categories}
              totalChannels={discoverableChannels.length}
              totalCountries={catalog.countries.length}
              onPlay={handlePlayChannel}
              onToggleFavorite={handleToggleFavorite}
              onOpenLive={handleOpenLive}
              onOpenFavorites={() => setActiveSection('favorites')}
              hasActiveSearchOrFilter={hasActiveSearchOrFilter}
              filteredPreview={filteredChannels}
              showingAvailableOnly={availabilityFilterActive}
              onDisableAvailableOnly={() =>
                handleUpdateSettings({ ...settings, showAvailableOnly: false })
              }
            />
          )}

          {activeSection === 'live' && (
            <LiveTvView
              channels={filteredChannels}
              visibleCount={visibleCount}
              onLoadMore={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
              favoriteSet={favoriteSet}
              onPlay={handlePlayChannel}
              onToggleFavorite={handleToggleFavorite}
              activeFilterSummary={activeFilterSummary}
              onResetFilters={handleResetFilters}
              showingAvailableOnly={availabilityFilterActive}
              onDisableAvailableOnly={() =>
                handleUpdateSettings({ ...settings, showAvailableOnly: false })
              }
            />
          )}

          {activeSection === 'favorites' && (
            <FavoritesView
              channels={filteredFavorites}
              onPlay={handlePlayChannel}
              onToggleFavorite={handleToggleFavorite}
              onBrowseLive={() => handleOpenLive('all')}
            />
          )}

          {activeSection === 'settings' && (
            <SettingsView
              settings={settings}
              onUpdateSettings={handleUpdateSettings}
              countries={catalog.countries}
              languages={catalog.languages}
              totalChannels={catalog.channels.length}
              blockedCount={catalog.blockedCount}
              availability={catalog.availability}
              favoritesCount={favoriteChannels.length}
              recentCount={recentChannels.length}
              focusProxyNonce={focusProxyNonce}
              onClearCacheAndReload={() => void fetchCatalog(true)}
              onClearRecent={handleClearRecent}
              onClearFavorites={handleClearFavorites}
            />
          )}
        </main>
      </div>

      {activeChannel && (
        <VideoPlayerOverlay
          channel={activeChannel}
          mode={playerMode}
          autoPlay={settings.autoPlay}
          proxyEnabled={settings.proxyEnabled}
          proxyBaseUrl={settings.proxyBaseUrl}
          isFavorite={favoriteSet.has(activeChannel.id)}
          canSwitchPrev={activeQueue.length > 1}
          canSwitchNext={activeQueue.length > 1}
          onToggleFavorite={handleToggleFavorite}
          onPrevChannel={handlePrevChannel}
          onNextChannel={handleNextChannel}
          onOpenProxySettings={handleOpenProxySettings}
          onMinimize={() => setPlayerMode('mini')}
          onExpand={() => setPlayerMode('full')}
          onClose={() => {
            setActiveChannelId(null);
            setPlayerMode('full');
          }}
        />
      )}
    </div>
  );
}
