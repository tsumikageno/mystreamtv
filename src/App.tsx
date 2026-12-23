import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  CustomPlaylist,
  IptvCatalog,
  HouseholdProfile,
  LoadProgress,
  NavSection,
  PlayableChannel,
  RawCategory,
  UserSettings,
} from './types/iptv';
import {
  clearCatalogMemoryCache,
  filterChannels,
  formatLanguageCode,
  loadIptvCatalog,
  pickFeaturedChannel,
  sortChannelsForHome,
} from './lib/iptvData';
import { getDiscoveryCategories } from './lib/discoveryCategories';
import {
  createHouseholdProfile,
  loadActiveProfileId,
  loadCustomPlaylists,
  loadDismissedChannels,
  loadFavorites,
  loadHouseholdProfiles,
  loadRecent,
  loadSettings,
  loadSidebarCollapsed,
  DEFAULT_UNAVAILABLE_PIN_HASH,
  recordRecentId,
  saveActiveProfileId,
  saveCustomPlaylists,
  saveDismissedChannels,
  saveFavorites,
  saveHouseholdProfiles,
  saveRecent,
  saveSettings,
  saveSidebarCollapsed,
  toggleFavoriteId,
  toggleDismissedChannel,
} from './lib/storage';
import type { CurrentAppState } from './lib/backup';
import { useDpadNavigation } from './hooks/useDpadNavigation';
import { LoadingScreen } from './components/LoadingScreen';
import { ErrorScreen } from './components/ErrorScreen';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { MobileBottomNav } from './components/MobileBottomNav';
import { ToastProvider } from './components/ToastProvider';
import { UnavailableView } from './components/views/UnavailableView';

const HomeView = lazy(() =>
  import('./components/views/HomeView').then((module) => ({ default: module.HomeView }))
);
const LiveTvView = lazy(() =>
  import('./components/views/LiveTvView').then((module) => ({ default: module.LiveTvView }))
);
const FavoritesView = lazy(() =>
  import('./components/views/FavoritesView').then((module) => ({ default: module.FavoritesView }))
);
const SettingsView = lazy(() =>
  import('./components/views/SettingsView').then((module) => ({ default: module.SettingsView }))
);
const AboutView = lazy(() =>
  import('./components/views/AboutView').then((module) => ({ default: module.AboutView }))
);
const VideoPlayerOverlay = lazy(() =>
  import('./components/VideoPlayerOverlay').then((module) => ({ default: module.VideoPlayerOverlay }))
);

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

  const [profiles, setProfiles] = useState<HouseholdProfile[]>(() => loadHouseholdProfiles());
  const [activeProfileId, setActiveProfileId] = useState(() => loadActiveProfileId(profiles));
  const initialProfile = profiles.find((profile) => profile.id === activeProfileId) ?? profiles[0];
  const [settings, setSettings] = useState<UserSettings>(() => initialProfile?.settings ?? loadSettings());
  const [favoriteIds, setFavoriteIds] = useState<string[]>(() => initialProfile?.favorites ?? loadFavorites());
  const [dismissedChannelIds, setDismissedChannelIds] = useState<string[]>(
    () => initialProfile?.dismissedChannelIds ?? loadDismissedChannels()
  );
  const [recentIds, setRecentIds] = useState<string[]>(() => initialProfile?.recent ?? loadRecent());
  const [unavailableChannelIds, setUnavailableChannelIds] = useState<string[]>(() => initialProfile?.unavailableChannelIds ?? []);
  const [unavailablePinHash, setUnavailablePinHash] = useState<string>(() => initialProfile?.unavailablePinHash ?? DEFAULT_UNAVAILABLE_PIN_HASH);
  const [customPlaylists, setCustomPlaylists] = useState<CustomPlaylist[]>(() =>
    initialProfile?.customPlaylists ?? loadCustomPlaylists()
  );
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() =>
    loadSidebarCollapsed()
  );

  const [activeSection, setActiveSection] = useState<NavSection>('home');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCountries, setSelectedCountries] = useState<string[]>(
    () => settings.defaultCountries
  );
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  // Active playback queue, channel & full/mini Picture-in-Picture mode
  const [activeQueue, setActiveQueue] = useState<PlayableChannel[]>([]);
  const [activeChannelId, setActiveChannelId] = useState<string | null>(null);
  const [isPlaybackPlaying, setIsPlaybackPlaying] = useState(false);
  const [playerMode, setPlayerMode] = useState<'full' | 'mini'>('full');
  const [focusProxyNonce, setFocusProxyNonce] = useState(0);
  const [focusPlaylistsNonce, setFocusPlaylistsNonce] = useState(0);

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

  useEffect(() => {
    const activeProfile = profiles.find((profile) => profile.id === activeProfileId);
    if (!activeProfile) return;
    saveActiveProfileId(activeProfileId);
    if (
      activeProfile.settings === settings &&
      activeProfile.favorites === favoriteIds &&
      activeProfile.recent === recentIds &&
      activeProfile.dismissedChannelIds === dismissedChannelIds &&
      activeProfile.unavailableChannelIds === unavailableChannelIds &&
      activeProfile.unavailablePinHash === unavailablePinHash &&
      activeProfile.customPlaylists === customPlaylists
    ) return;
    const nextProfiles = profiles.map((profile) =>
      profile.id === activeProfileId
        ? { ...profile, settings, favorites: favoriteIds, recent: recentIds, dismissedChannelIds, unavailableChannelIds, unavailablePinHash, customPlaylists, updatedAt: Date.now() }
        : profile
    );
    if (saveHouseholdProfiles(nextProfiles).ok) setProfiles(nextProfiles);
  }, [profiles, activeProfileId, settings, favoriteIds, recentIds, dismissedChannelIds, unavailableChannelIds, unavailablePinHash, customPlaylists]);



  // Reset pagination whenever filters change
  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [
    searchQuery,
    selectedCountries,
    selectedCategory,
    settings.defaultLanguages,
    settings.showAvailableOnly,
    activeSection,
  ]);

  const unavailableSet = useMemo(() => new Set(unavailableChannelIds), [unavailableChannelIds]);
  const handleAddToUnavailable = useCallback((channelId: string) => {
    setUnavailableChannelIds((prev) => prev.includes(channelId) ? prev : [channelId, ...prev]);
    setActiveQueue((prev) => prev.filter((channel) => channel.id !== channelId));
  }, []);
  const handleRemoveFromUnavailable = useCallback((channelId: string) => setUnavailableChannelIds((prev) => prev.filter((id) => id !== channelId)), []);
  const favoriteSet = useMemo(() => new Set(favoriteIds), [favoriteIds]);
  const dismissedChannelSet = useMemo(() => new Set(dismissedChannelIds), [dismissedChannelIds]);

  const handleToggleDismissed = useCallback((channelId: string) => {
    setDismissedChannelIds((prev) => {
      const next = toggleDismissedChannel(prev, channelId);
      saveDismissedChannels(next);
      return next;
    });
  }, []);

  const handleSwitchProfile = useCallback((profileId: string) => {
    const profile = profiles.find((item) => item.id === profileId);
    if (!profile || profile.id === activeProfileId) return;
    setActiveProfileId(profile.id);
    saveActiveProfileId(profile.id);
    setSettings(profile.settings);
    setFavoriteIds(profile.favorites);
    setRecentIds(profile.recent);
    setDismissedChannelIds(profile.dismissedChannelIds ?? []);
    setUnavailableChannelIds(profile.unavailableChannelIds ?? []);
    setUnavailablePinHash(profile.unavailablePinHash ?? DEFAULT_UNAVAILABLE_PIN_HASH);
    setCustomPlaylists(profile.customPlaylists);
    setSelectedCountries(profile.settings.defaultCountries);
    setSearchQuery('');
    setSelectedCategory('all');
    setActiveSection('home');
    setActiveChannelId(null);
    setPlayerMode('full');
    setIsPlaybackPlaying(false);
  }, [profiles, activeProfileId]);

  const handleCreateProfile = useCallback((name: string) => {
    if (profiles.length >= 12) return;
    const profile = createHouseholdProfile(name);
    const next = [...profiles, profile];
    if (!saveHouseholdProfiles(next).ok) return;
    setProfiles(next);
    setActiveProfileId(profile.id);
    saveActiveProfileId(profile.id);
    setSettings(profile.settings);
    setFavoriteIds([]);
    setRecentIds([]);
    setDismissedChannelIds([]);
    setUnavailableChannelIds([]);
    setUnavailablePinHash(DEFAULT_UNAVAILABLE_PIN_HASH);
    setCustomPlaylists([]);
    setSelectedCountries([]);
    setSearchQuery('');
    setSelectedCategory('all');
    setActiveSection('home');
  }, [profiles]);

  const handleRenameProfile = useCallback((profileId: string, name: string) => {
    const cleanName = name.trim().slice(0, 32);
    if (!cleanName) return;
    setProfiles((prev) => {
      const next = prev.map((profile) =>
        profile.id === profileId ? { ...profile, name: cleanName, updatedAt: Date.now() } : profile
      );
      saveHouseholdProfiles(next);
      return next;
    });
  }, []);

  const handleDeleteProfile = useCallback((profileId: string) => {
    if (profiles.length <= 1) return;
    const next = profiles.filter((profile) => profile.id !== profileId);
    if (!saveHouseholdProfiles(next).ok) return;
    setProfiles(next);
    if (profileId === activeProfileId) {
      const fallback = next[0];
      setActiveProfileId(fallback.id);
      saveActiveProfileId(fallback.id);
      setSettings(fallback.settings);
      setFavoriteIds(fallback.favorites);
      setRecentIds(fallback.recent);
      setDismissedChannelIds(fallback.dismissedChannelIds ?? []);
      setUnavailableChannelIds(fallback.unavailableChannelIds ?? []);
      setUnavailablePinHash(fallback.unavailablePinHash ?? DEFAULT_UNAVAILABLE_PIN_HASH);
      setCustomPlaylists(fallback.customPlaylists);
      setSelectedCountries(fallback.settings.defaultCountries);
      setActiveSection('home');
      setActiveChannelId(null);
    }
  }, [profiles, activeProfileId]);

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
      const prevKey = prev.defaultCountries.join(',');
      const nextKey = next.defaultCountries.join(',');
      if (prevKey !== nextKey) {
        setSelectedCountries(next.defaultCountries);
      }
      return next;
    });
  }, []);

  const handleDismissChannel = useCallback((channelId: string) => {
    setDismissedChannelIds((prev) => prev.includes(channelId) ? prev : [...prev, channelId]);
  }, []);

  const handleRestoreDismissedChannel = useCallback((channelId: string) => {
    setDismissedChannelIds((prev) => prev.filter((id) => id !== channelId));
  }, []);

  const handleClearRecent = useCallback(() => {
    setRecentIds([]);
    saveRecent([]);
  }, []);

  const handleClearFavorites = useCallback(() => {
    setFavoriteIds([]);
    saveFavorites([]);
  }, []);

  const handleAddPlaylist = useCallback(
    (playlist: CustomPlaylist): { ok: boolean; error?: string } => {
      const next = [playlist, ...customPlaylists];
      const result = saveCustomPlaylists(next);
      if (result.ok) {
        setCustomPlaylists(next);
      }
      return result;
    },
    [customPlaylists]
  );

  const handleUpdatePlaylist = useCallback(
    (updated: CustomPlaylist): { ok: boolean; error?: string } => {
      const next = customPlaylists.map((pl) => (pl.id === updated.id ? updated : pl));
      const result = saveCustomPlaylists(next);
      if (result.ok) {
        setCustomPlaylists(next);
      }
      return result;
    },
    [customPlaylists]
  );

  const handleTogglePlaylist = useCallback((playlistId: string) => {
    setCustomPlaylists((prev) => {
      const next = prev.map((pl) =>
        pl.id === playlistId ? { ...pl, enabled: !pl.enabled } : pl
      );
      saveCustomPlaylists(next);
      return next;
    });
  }, []);

  const handleDeletePlaylist = useCallback((playlistId: string) => {
    setCustomPlaylists((prev) => {
      const next = prev.filter((pl) => pl.id !== playlistId);
      saveCustomPlaylists(next);
      return next;
    });
  }, []);

  const handleApplyBackup = useCallback(
    (nextState: CurrentAppState): { ok: boolean; error?: string } => {
      const plResult = saveCustomPlaylists(nextState.customPlaylists);
      if (!plResult.ok) {
        return plResult;
      }
      saveSettings(nextState.settings);
      saveFavorites(nextState.favorites);
      saveRecent(nextState.recent);
      saveSidebarCollapsed(nextState.sidebarCollapsed);

      setCustomPlaylists(nextState.customPlaylists);
      setSettings(nextState.settings);
      setSelectedCountries(nextState.settings.defaultCountries);
      setFavoriteIds(nextState.favorites);
      setRecentIds(nextState.recent);
      setDismissedChannelIds(nextState.dismissedChannelIds);
      setUnavailableChannelIds(nextState.unavailableChannelIds ?? []);
      setSidebarCollapsed(nextState.sidebarCollapsed);
      return { ok: true };
    },
    []
  );

  const enabledCustomChannels = useMemo(() => {
    const out: PlayableChannel[] = [];
    for (const pl of customPlaylists) {
      if (pl.enabled) {
        out.push(...pl.channels);
      }
    }
    return out;
  }, [customPlaylists]);

  const combinedChannels = useMemo(() => {
    if (!catalog) return enabledCustomChannels;
    if (enabledCustomChannels.length === 0) return catalog.channels;
    return [...enabledCustomChannels, ...catalog.channels];
  }, [catalog, enabledCustomChannels]);

  const combinedChannelById = useMemo(() => {
    const map = new Map<string, PlayableChannel>(catalog?.channelById);
    for (const ch of enabledCustomChannels) {
      map.set(ch.id, ch);
    }
    return map;
  }, [catalog, enabledCustomChannels]);

  // Keep disabled custom channels addressable for Favorites and direct playback,
  // without adding them back into Home or Live TV browsing.
  const allCustomChannelById = useMemo(() => {
    const map = new Map<string, PlayableChannel>();
    for (const playlist of customPlaylists) {
      for (const channel of playlist.channels) {
        map.set(channel.id, channel);
      }
    }
    return map;
  }, [customPlaylists]);

  const allChannelById = useMemo(() => {
    const map = new Map(combinedChannelById);
    for (const [id, channel] of allCustomChannelById) {
      if (!map.has(id)) map.set(id, channel);
    }
    return map;
  }, [combinedChannelById, allCustomChannelById]);

  const combinedCategories = useMemo((): RawCategory[] => {
    if (!catalog) return [];
    const seen = new Set(catalog.categories.map((category) => category.id.toLowerCase()));
    const categories = [...catalog.categories];

    for (const channel of enabledCustomChannels) {
      channel.categories.forEach((categoryId, index) => {
        const normalizedId = categoryId.toLowerCase();
        if (!seen.has(normalizedId)) {
          seen.add(normalizedId);
          categories.push({
            id: categoryId,
            name: channel.categoryNames[index] || categoryId,
          });
        }
      });
    }

    for (const category of getDiscoveryCategories(combinedChannels)) {
      if (!seen.has(category.id)) {
        seen.add(category.id);
        categories.push(category);
      }
    }

    return categories.sort((a, b) => a.name.localeCompare(b.name));
  }, [catalog, combinedChannels, enabledCustomChannels]);

  const handlePlayChannel = useCallback((channel: PlayableChannel, queue: PlayableChannel[]) => {
    setActiveQueue(queue.length > 0 ? queue : [channel]);
    setActiveChannelId(channel.id);
    setIsPlaybackPlaying(false);
    setPlayerMode('full');
    setRecentIds((prev) => {
      const next = recordRecentId(prev, channel.id);
      saveRecent(next);
      return next;
    });
  }, []);

  const activeChannel = useMemo(() => {
    if (!activeChannelId) return null;
    return allChannelById.get(activeChannelId) || null;
  }, [activeChannelId, allChannelById]);

  const activeQueueIndex = useMemo(() => {
    if (!activeChannelId) return -1;
    return activeQueue.findIndex((ch) => ch.id === activeChannelId);
  }, [activeChannelId, activeQueue]);

  const handlePrevChannel = useCallback(() => {
    if (activeQueue.length <= 1 || activeQueueIndex === -1) return;
    const nextIdx = (activeQueueIndex - 1 + activeQueue.length) % activeQueue.length;
    const nextChannel = activeQueue[nextIdx];
    setActiveChannelId(nextChannel.id);
    setIsPlaybackPlaying(false);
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

  // Automatic fallback only moves forward through the queue; it never wraps
  // around and retries channels that have already failed.
  const handleAutoNextChannel = useCallback(() => {
    if (activeQueueIndex < 0 || activeQueueIndex >= activeQueue.length - 1) return;
    const nextChannel = activeQueue[activeQueueIndex + 1];
    setActiveChannelId(nextChannel.id);
    setIsPlaybackPlaying(false);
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
    return filterChannels(combinedChannels.filter((channel) => !unavailableSet.has(channel.id) && !dismissedChannelSet.has(channel.id)), {
      availableOnly: settings.showAvailableOnly,
      hasAvailabilityData: catalog.availability.loaded,
    });
  }, [catalog, combinedChannels, settings.showAvailableOnly, unavailableSet]);

  const filteredChannels = useMemo(() => {
    if (!catalog) return [];
    return filterChannels(combinedChannels.filter((channel) => !unavailableSet.has(channel.id) && !dismissedChannelSet.has(channel.id)), {
      search: searchQuery,
      countries: selectedCountries,
      category: selectedCategory,
      languages: settings.defaultLanguages,
      availableOnly: settings.showAvailableOnly,
      hasAvailabilityData: catalog.availability.loaded,
    });
  }, [
    catalog,
    combinedChannels,
    searchQuery,
    selectedCountries,
    selectedCategory,
    settings.defaultLanguages,
    settings.showAvailableOnly,
    unavailableSet,
    dismissedChannelSet,
  ]);

  const favoriteChannels = useMemo(() => {
    if (!catalog) return [];
    return favoriteIds
      .map((id) => {
        const channel = allChannelById.get(id);
        if (!channel?.isCustom) return channel;
        const sourcePlaylist = customPlaylists.find((playlist) => playlist.id === channel.playlistId);
        return sourcePlaylist && !sourcePlaylist.enabled
          ? { ...channel, sourceDisabled: true }
          : channel;
      })
      .filter((ch): ch is PlayableChannel => Boolean(ch && !unavailableSet.has(ch.id)));
  }, [catalog, allChannelById, customPlaylists, favoriteIds, unavailableSet]);

  const unavailableFavoriteCount = Math.max(0, favoriteIds.length - favoriteChannels.length - favoriteIds.filter((id) => unavailableSet.has(id)).length);

  const handleClearUnavailableFavorites = useCallback(() => {
    const availableIds = new Set(favoriteChannels.map((channel) => channel.id));
    const next = favoriteIds.filter((id) => availableIds.has(id));
    setFavoriteIds(next);
    saveFavorites(next);
  }, [favoriteChannels, favoriteIds]);

  const homeFavoriteChannels = useMemo(() => {
    return favoriteChannels.filter(
      (ch) => !dismissedChannelSet.has(ch.id) && !ch.sourceDisabled && (!availabilityFilterActive || ch.hasOnlineStream || ch.isCustom),
    );
  }, [favoriteChannels, availabilityFilterActive, dismissedChannelSet]);

  const filteredFavorites = useMemo(() => {
    if (!searchQuery.trim() && selectedCountries.length === 0 && selectedCategory === 'all') {
      return favoriteChannels.filter((channel) => !dismissedChannelSet.has(channel.id));
    }
    return filterChannels(favoriteChannels.filter((channel) => !dismissedChannelSet.has(channel.id)), {
      search: searchQuery,
      countries: selectedCountries,
      category: selectedCategory,
    });
  }, [favoriteChannels, searchQuery, selectedCountries, selectedCategory, dismissedChannelSet]);

  const recentChannels = useMemo(() => {
    if (!catalog) return [];
    const list = recentIds
      .map((id) => combinedChannelById.get(id))
      .filter((ch): ch is PlayableChannel => Boolean(ch && !unavailableSet.has(ch.id) && !dismissedChannelSet.has(ch.id)));
    return availabilityFilterActive
      ? list.filter((ch) => ch.hasOnlineStream || ch.isCustom)
      : list;
  }, [catalog, combinedChannelById, recentIds, availabilityFilterActive, unavailableSet, dismissedChannelSet]);

  const recommendationCandidates = useMemo(
    () => discoverableChannels.filter((channel) => !dismissedChannelIds.includes(channel.id) && !unavailableSet.has(channel.id)),
    [discoverableChannels, dismissedChannelIds, unavailableSet]
  );

  const featuredChannel = useMemo(() => {
    if (!catalog) return null;
    return pickFeaturedChannel(sortChannelsForHome(discoverableChannels.filter((channel) => !dismissedChannelSet.has(channel.id) && !unavailableSet.has(channel.id))), recentIds, favoriteIds);
  }, [catalog, discoverableChannels, recentIds, favoriteIds, dismissedChannelSet, unavailableSet]);

  const recommendedChannels = useMemo(() => {
    if (!catalog) return [];
    return sortChannelsForHome(filterChannels(discoverableChannels.filter((channel) => !dismissedChannelSet.has(channel.id)), {
      countries: settings.defaultCountries,
      languages: settings.defaultLanguages,
    }));
  }, [catalog, discoverableChannels, settings.defaultCountries, settings.defaultLanguages, dismissedChannelSet, unavailableSet]);

  const activeFilterSummary = useMemo(() => {
    const parts: string[] = [];
    if (searchQuery.trim()) parts.push(`"${searchQuery.trim()}"`);
    if (selectedCountries.length > 0 && catalog) {
      if (selectedCountries.length <= 2) {
        const names = selectedCountries.map((code) => {
          const match = catalog.countries.find((c) => c.code === code);
          return match ? match.name : code;
        });
        parts.push(names.join(', '));
      } else {
        parts.push(`${selectedCountries.length} countries`);
      }
    }
    if (selectedCategory !== 'all' && catalog) {
      const cat = combinedCategories.find((c) => c.id.toLowerCase() === selectedCategory);
      parts.push(cat ? cat.name : selectedCategory);
    }
    if (settings.defaultLanguages.length > 0) {
      if (settings.defaultLanguages.length <= 2) {
        parts.push(settings.defaultLanguages.map((code) => formatLanguageCode(code)).join(', '));
      } else {
        parts.push(`${settings.defaultLanguages.length} languages`);
      }
    }
    return parts.length > 0 ? parts.join(' · ') : null;
  }, [searchQuery, selectedCountries, selectedCategory, settings.defaultLanguages, catalog, combinedCategories]);

  const handleResetFilters = useCallback(() => {
    setSearchQuery('');
    setSelectedCountries([]);
    setSelectedCategory('all');
    if (settings.defaultLanguages.length > 0 || settings.defaultCountries.length > 0) {
      handleUpdateSettings({
        ...settings,
        defaultCountries: [],
        defaultLanguages: [],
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

  const handleOpenCustomPlaylists = useCallback(() => {
    setActiveSection('settings');
    setFocusPlaylistsNonce((n) => n + 1);
  }, []);

  const hasActiveSearchOrFilter =
    Boolean(searchQuery.trim()) ||
    selectedCountries.join(',') !== settings.defaultCountries.join(',') ||
    selectedCategory !== 'all';

  if (loadError) {
    return <ErrorScreen message={loadError} onRetry={() => void fetchCatalog(true)} />;
  }

  if (!catalog) {
    return <LoadingScreen progress={progress} />;
  }

  return (
    <ToastProvider>
      <div className="h-dvh w-full overflow-hidden bg-[#000000] text-[#FFFFFF] flex">
      <Sidebar
        activeSection={activeSection}
        onSelectSection={(section) => {
          setActiveSection(section);
          scrollMainToTop();
        }}
        totalChannels={discoverableChannels.length}
        favoritesCount={favoriteChannels.length}
        categories={combinedCategories}
        selectedCategory={selectedCategory}
        onSelectCategory={handleSelectCategory}
        isCollapsed={sidebarCollapsed}
        onToggleCollapse={handleToggleCollapse}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 min-w-0 h-full flex flex-col overflow-hidden">
        <TopBar
          profiles={profiles}
          activeProfileId={activeProfileId}
          onSwitchProfile={handleSwitchProfile}
          onCreateProfile={handleCreateProfile}
          onRenameProfile={handleRenameProfile}
          onDeleteProfile={handleDeleteProfile}
          activeSection={activeSection}
          searchQuery={searchQuery}
          onSearchChange={(value) => {
            setSearchQuery(value);
            if ((activeSection === 'settings' || activeSection === 'about') && value.trim()) {
              setActiveSection('live');
            }
          }}
          selectedCountries={selectedCountries}
          onCountriesChange={(codes) => {
            setSelectedCountries(codes);
            if (activeSection === 'settings' || activeSection === 'about') {
              setActiveSection('live');
            }
          }}
          countries={catalog.countries}
        />

        <main
          ref={mainScrollRef}
          className={`flex-1 min-h-0 overflow-y-auto px-4 sm:px-6 lg:px-8 pt-6 lg:pt-8 w-full ${
            activeChannel && playerMode === 'mini' ? 'pb-52 sm:pb-44' : 'pb-8'
          }`}
        >
          <Suspense fallback={<div className="min-h-48 flex items-center justify-center text-sm text-[#A1A1AA]" role="status">Loading view…</div>}>
          {activeSection === 'home' && (
            <HomeView
              featured={featuredChannel}
              recentChannels={recentChannels}
              favoriteChannels={homeFavoriteChannels}
              recommendedChannels={recommendedChannels}
              favoriteSet={favoriteSet}
              nowPlayingChannelId={isPlaybackPlaying ? activeChannelId : null}
              categories={combinedCategories}
              totalChannels={discoverableChannels.length}
              totalCountries={catalog.countries.length}
              onPlay={handlePlayChannel}
              onToggleFavorite={handleToggleFavorite}
              onDismissChannel={handleDismissChannel}
              dismissedSet={dismissedChannelSet}
              onToggleDismissed={handleToggleDismissed}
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
              nowPlayingChannelId={isPlaybackPlaying ? activeChannelId : null}
              onPlay={handlePlayChannel}
              onToggleFavorite={handleToggleFavorite}
              onAddToUnavailable={handleAddToUnavailable}
              dismissedSet={dismissedChannelSet}
              onToggleDismissed={handleToggleDismissed}
              unavailableSet={unavailableSet}
              activeFilterSummary={activeFilterSummary}
              onResetFilters={handleResetFilters}
              showingAvailableOnly={availabilityFilterActive}
              onDisableAvailableOnly={() =>
                handleUpdateSettings({ ...settings, showAvailableOnly: false })
              }
            />
          )}

          {activeSection === 'unavailable' && (
            <UnavailableView
              channels={unavailableChannelIds.map((id) => allChannelById.get(id)).filter((channel): channel is PlayableChannel => Boolean(channel))}
              pinHash={unavailablePinHash}
              onChangePin={setUnavailablePinHash}
              onRemove={handleRemoveFromUnavailable}
              onPlay={(channel) => handlePlayChannel(channel, [channel])}
            />
          )}

          {activeSection === 'favorites' && (
            <FavoritesView
              channels={filteredFavorites}
              nowPlayingChannelId={isPlaybackPlaying ? activeChannelId : null}
              onPlay={handlePlayChannel}
              onToggleFavorite={handleToggleFavorite}
              dismissedSet={dismissedChannelSet}
              onToggleDismissed={handleToggleDismissed}
              onBrowseLive={() => handleOpenLive('all')}
              unavailableCount={unavailableFavoriteCount}
              onClearUnavailable={handleClearUnavailableFavorites}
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
              favoriteIds={favoriteIds}
              recentIds={recentIds}
              dismissedChannels={dismissedChannelIds.map((id) => allChannelById.get(id)).filter((ch): ch is PlayableChannel => Boolean(ch))}
              unavailableChannelIds={unavailableChannelIds}
              onRestoreDismissedChannel={handleRestoreDismissedChannel}
              sidebarCollapsed={sidebarCollapsed}
              focusProxyNonce={focusProxyNonce}
              focusPlaylistsNonce={focusPlaylistsNonce}
              customPlaylists={customPlaylists}
              onAddPlaylist={handleAddPlaylist}
              onUpdatePlaylist={handleUpdatePlaylist}
              onTogglePlaylist={handleTogglePlaylist}
              onDeletePlaylist={handleDeletePlaylist}
              onApplyBackup={handleApplyBackup}
              onClearCacheAndReload={() => void fetchCatalog(true)}
              onClearRecent={handleClearRecent}
              onClearFavorites={handleClearFavorites}
            />
          )}

          {activeSection === 'about' && (
            <AboutView
              totalChannels={combinedChannels.length}
              totalCountries={catalog.countries.length}
              onlineChannelCount={catalog.availability.onlineChannelCount}
              availabilityLoaded={catalog.availability.loaded}
              onBrowseLive={() => handleOpenLive('all')}
              onOpenCustomPlaylists={handleOpenCustomPlaylists}
              onOpenSettings={() => {
                setActiveSection('settings');
                scrollMainToTop();
              }}
            />
          )}
          </Suspense>
        </main>
        <MobileBottomNav
          activeSection={activeSection}
          onSelectSection={(section) => {
            setActiveSection(section);
            scrollMainToTop();
          }}
          onOpenMore={() => setMobileMenuOpen(true)}
        />
      </div>

      {activeChannel && (
        <Suspense fallback={<div className="fixed inset-0 z-50 flex items-center justify-center bg-black text-sm text-[#A1A1AA]" role="status">Preparing player…</div>}>
        <VideoPlayerOverlay
          channel={activeChannel}
          mode={playerMode}
          autoPlay={settings.autoPlay}
          captionsEnabled={settings.captionsEnabled}
          autoAdvanceOnError={settings.autoAdvanceOnError}
          canAutoAdvanceNext={activeQueueIndex >= 0 && activeQueueIndex < activeQueue.length - 1}
          onAutoNextChannel={handleAutoNextChannel}
          proxyEnabled={settings.proxyEnabled}
          proxyBaseUrl={settings.proxyBaseUrl}
          isFavorite={favoriteSet.has(activeChannel.id)}
          isDismissed={dismissedChannelSet.has(activeChannel.id)}
          onPlaybackStateChange={setIsPlaybackPlaying}
          canSwitchPrev={activeQueue.length > 1}
          canSwitchNext={activeQueue.length > 1}
          onToggleFavorite={handleToggleFavorite}
          onToggleDismissed={handleToggleDismissed}
          onPrevChannel={handlePrevChannel}
          onNextChannel={handleNextChannel}
          onOpenProxySettings={handleOpenProxySettings}
          onMinimize={() => setPlayerMode('mini')}
          onExpand={() => setPlayerMode('full')}
          onClose={() => {
            setIsPlaybackPlaying(false);
            setActiveChannelId(null);
            setPlayerMode('full');
          }}
        />
        </Suspense>
      )}
      </div>
    </ToastProvider>
  );
}
