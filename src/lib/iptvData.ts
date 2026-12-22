import type {
  ChannelStream,
  IptvCatalog,
  LoadProgress,
  PlayableChannel,
  PlaybackErrorInfo,
  RawBlocklistEntry,
  RawCategory,
  RawChannel,
  RawCountry,
  RawFeed,
  RawLogo,
  RawStream,
  StreamAvailabilityData,
} from '../types/iptv';

export const AVAILABLE_STREAMS_URL = '/data/available-streams.json';

export const IPTV_API_ENDPOINTS = {
  channels: 'https://iptv-org.github.io/api/channels.json',
  streams: 'https://iptv-org.github.io/api/streams.json',
  feeds: 'https://iptv-org.github.io/api/feeds.json',
  logos: 'https://iptv-org.github.io/api/logos.json',
  categories: 'https://iptv-org.github.io/api/categories.json',
  countries: 'https://iptv-org.github.io/api/countries.json',
  blocklist: 'https://iptv-org.github.io/api/blocklist.json',
} as const;

let memoryCache: IptvCatalog | null = null;
let inflightPromise: Promise<IptvCatalog> | null = null;

export function clearCatalogMemoryCache(): void {
  memoryCache = null;
  inflightPromise = null;
}

export function getCachedCatalog(): IptvCatalog | null {
  return memoryCache;
}

export function isPlayableHttpUrl(url: string | null | undefined): url is string {
  if (!url || typeof url !== 'string') return false;
  const trimmed = url.trim();
  return /^https?:\/\/.+/i.test(trimmed);
}

function parseQualityScore(quality: string | null | undefined): number {
  if (!quality) return 0;
  const match = quality.match(/(\d{3,4})p/i);
  if (!match) return 0;
  return Number.parseInt(match[1], 10) || 0;
}

function isHlsUrl(url: string): boolean {
  return /\.m3u8(\?|$|#)/i.test(url) || /\/hls\//i.test(url) || /m3u8/i.test(url);
}

function scoreLogoCandidate(logo: RawLogo): number {
  let score = 0;
  if (/^https:\/\//i.test(logo.url)) score += 100;
  if (logo.format && /png|svg|webp/i.test(logo.format)) score += 20;
  if (logo.url.match(/\.(svg|png|webp)(\?|$)/i)) score += 15;
  if (logo.width && logo.width >= 100 && logo.width <= 1200) score += 10;
  if (logo.feed === null || logo.feed === undefined) score += 8;
  return score;
}

export function parseAvailableStreamsPayload(payload: unknown): StreamAvailabilityData | null {
  let rawList: unknown[] | null = null;
  let updatedAt: string | null = null;

  if (Array.isArray(payload)) {
    rawList = payload;
  } else if (payload && typeof payload === 'object') {
    const obj = payload as Record<string, unknown>;
    if (typeof obj.updatedAt === 'string' && obj.updatedAt.trim()) {
      updatedAt = obj.updatedAt.trim();
    } else if (typeof obj.updated_at === 'string' && obj.updated_at.trim()) {
      updatedAt = obj.updated_at.trim();
    }

    const candidate =
      obj.availableUrls ?? obj.streams ?? obj.urls ?? obj.available ?? obj.availableStreams;
    if (Array.isArray(candidate)) {
      rawList = candidate;
    }
  }

  if (!rawList) return null;

  const urls = new Set<string>();
  for (const item of rawList) {
    const rawUrl =
      typeof item === 'string'
        ? item
        : item && typeof item === 'object' && typeof (item as { url?: unknown }).url === 'string'
          ? (item as { url: string }).url
          : null;
    if (isPlayableHttpUrl(rawUrl)) {
      urls.add(rawUrl.trim());
    }
  }

  return {
    urls,
    updatedAt,
    totalVerified: urls.size,
  };
}

export function formatAvailabilityDate(updatedAt: string | null | undefined): string | null {
  if (!updatedAt) return null;
  const parsed = new Date(updatedAt);
  if (Number.isNaN(parsed.getTime())) return null;
  try {
    return new Intl.DateTimeFormat(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    }).format(parsed);
  } catch {
    return updatedAt;
  }
}

export interface JoinInput {
  channels: RawChannel[];
  streams: RawStream[];
  feeds?: RawFeed[];
  logos: RawLogo[];
  categories: RawCategory[];
  countries: RawCountry[];
  blocklist: RawBlocklistEntry[];
  availability?: StreamAvailabilityData | null;
}

export function joinIptvCatalog(input: JoinInput): IptvCatalog {
  const availability = input.availability ?? null;
  const availableUrls = availability?.urls ?? null;
  const blockedIds = new Set<string>();
  for (const entry of input.blocklist) {
    if (entry && entry.channel) {
      blockedIds.add(entry.channel);
    }
  }

  const countryMap = new Map<string, RawCountry>();
  for (const country of input.countries) {
    if (country && country.code) {
      countryMap.set(country.code.toUpperCase(), country);
    }
  }

  const feedLanguageMap = new Map<string, string[]>();
  for (const feed of input.feeds ?? []) {
    if (!feed?.id) continue;
    feedLanguageMap.set(feed.id, (feed.languages ?? []).map((language) => language.trim().toLowerCase()).filter(Boolean));
  }

  const categoryMap = new Map<string, RawCategory>();
  for (const cat of input.categories) {
    if (cat && cat.id) {
      categoryMap.set(cat.id.toLowerCase(), cat);
    }
  }

  // Pick the highest-scoring logo URL per channel ID
  const logoScores = new Map<string, number>();
  const logoMap = new Map<string, string>();
  for (const logo of input.logos) {
    if (!logo || !logo.channel || !isPlayableHttpUrl(logo.url)) continue;
    if (blockedIds.has(logo.channel)) continue;
    const score = scoreLogoCandidate(logo);
    const prevScore = logoScores.get(logo.channel);
    if (prevScore === undefined || score > prevScore) {
      logoScores.set(logo.channel, score);
      logoMap.set(logo.channel, logo.url.trim());
    }
  }

  // Group streams by channel ID, deduplicating identical URLs
  const streamsByChannel = new Map<string, ChannelStream[]>();
  const seenUrlsByChannel = new Map<string, Set<string>>();

  for (const stream of input.streams) {
    if (!stream || !stream.channel || !isPlayableHttpUrl(stream.url)) continue;
    const channelId = stream.channel;
    if (blockedIds.has(channelId)) continue;

    const cleanUrl = stream.url.trim();
    let seen = seenUrlsByChannel.get(channelId);
    if (!seen) {
      seen = new Set<string>();
      seenUrlsByChannel.set(channelId, seen);
    }
    if (seen.has(cleanUrl)) continue;
    seen.add(cleanUrl);

    const entry: ChannelStream = {
      url: cleanUrl,
      title: (stream.title && stream.title.trim()) || '',
      quality: stream.quality ? String(stream.quality).trim() : null,
      feed: stream.feed ? String(stream.feed).trim() : null,
      isHttps: /^https:\/\//i.test(cleanUrl),
      isHls: isHlsUrl(cleanUrl),
      isOnline: availableUrls ? availableUrls.has(cleanUrl) : false,
      referrer: stream.referrer ?? null,
      userAgent: stream.user_agent ?? null,
    };

    const list = streamsByChannel.get(channelId);
    if (list) {
      list.push(entry);
    } else {
      streamsByChannel.set(channelId, [entry]);
    }
  }

  const playableChannels: PlayableChannel[] = [];
  const channelById = new Map<string, PlayableChannel>();
  const activeCountryCodes = new Set<string>();
  const activeCategoryIds = new Set<string>();
  const activeLanguages = new Set<string>();

  for (const raw of input.channels) {
    if (!raw || !raw.id || !raw.name) continue;
    if (blockedIds.has(raw.id)) continue;
    if (raw.is_nsfw) continue;

    const streams = streamsByChannel.get(raw.id);
    if (!streams || streams.length === 0) continue;

    // Prioritize verified online streams, then HTTPS, then HLS (.m3u8), then higher vertical resolution
    streams.sort((a, b) => {
      if (Boolean(a.isOnline) !== Boolean(b.isOnline)) return a.isOnline ? -1 : 1;
      if (a.isHttps !== b.isHttps) return a.isHttps ? -1 : 1;
      if (a.isHls !== b.isHls) return a.isHls ? -1 : 1;
      const qa = parseQualityScore(a.quality);
      const qb = parseQualityScore(b.quality);
      return qb - qa;
    });

    const countryCode = (raw.country || '').toUpperCase();
    const countryInfo = countryMap.get(countryCode);
    const categories = (raw.categories ?? []).map((c) => c.toLowerCase());
    const categoryNames = categories.map((id) => categoryMap.get(id)?.name || capitalize(id));
    const languages = (countryInfo?.languages ?? []).map((l) => l.toLowerCase());
    const feedLanguages = Array.from(new Set(streams.flatMap((stream) => stream.feed ? feedLanguageMap.get(stream.feed) ?? [] : []))).sort((a, b) => a.localeCompare(b));

    if (countryCode) activeCountryCodes.add(countryCode);
    for (const c of categories) activeCategoryIds.add(c);
    for (const l of languages) activeLanguages.add(l);

    const onlineStreamCount = streams.reduce((acc, s) => acc + (s.isOnline ? 1 : 0), 0);

    const channel: PlayableChannel = {
      id: raw.id,
      name: raw.name.trim(),
      altNames: raw.alt_names ?? [],
      countryCode,
      countryName: countryInfo?.name || countryCode || 'International',
      countryFlag: countryInfo?.flag || '',
      languages,
      feedLanguages,
      categories,
      categoryNames,
      logoUrl: logoMap.get(raw.id) ?? null,
      streams,
      hasHttpsStream: streams.some((s) => s.isHttps),
      hasOnlineStream: onlineStreamCount > 0,
      onlineStreamCount,
      website: raw.website ?? null,
      network: raw.network ?? null,
    };

    playableChannels.push(channel);
    channelById.set(channel.id, channel);
  }

  // Sort channels cleanly: prioritize verified online channels, then HTTPS + logo, then alphabetically
  playableChannels.sort((a, b) => {
    if (Boolean(a.hasOnlineStream) !== Boolean(b.hasOnlineStream)) {
      return a.hasOnlineStream ? -1 : 1;
    }
    if (a.hasHttpsStream !== b.hasHttpsStream) return a.hasHttpsStream ? -1 : 1;
    const aHasLogo = Boolean(a.logoUrl);
    const bHasLogo = Boolean(b.logoUrl);
    if (aHasLogo !== bHasLogo) return aHasLogo ? -1 : 1;
    return a.name.localeCompare(b.name);
  });

  const onlineChannelCount = playableChannels.reduce(
    (acc, ch) => acc + (ch.hasOnlineStream ? 1 : 0),
    0
  );

  const activeCategories = input.categories
    .filter((c) => activeCategoryIds.has(c.id.toLowerCase()))
    .sort((a, b) => a.name.localeCompare(b.name));

  const activeCountries = input.countries
    .filter((c) => activeCountryCodes.has(c.code.toUpperCase()))
    .sort((a, b) => a.name.localeCompare(b.name));

  const sortedLanguages = Array.from(activeLanguages).sort((a, b) => a.localeCompare(b));

  return {
    channels: playableChannels,
    channelById,
    categories: activeCategories,
    countries: activeCountries,
    languages: sortedLanguages,
    totalRawChannels: input.channels.length,
    blockedCount: blockedIds.size,
    loadedAt: Date.now(),
    availability: {
      loaded: Boolean(availability),
      updatedAt: availability?.updatedAt ?? null,
      verifiedStreamCount: availability?.totalVerified ?? 0,
      onlineChannelCount,
    },
  };
}

function capitalize(value: string): string {
  if (!value) return value;
  return value.charAt(0).toUpperCase() + value.slice(1);
}

export interface ChannelFilterOptions {
  search?: string;
  country?: string;
  countries?: string[];
  category?: string;
  language?: string;
  languages?: string[];
  availableOnly?: boolean;
  hasAvailabilityData?: boolean;
}

export function filterChannels(
  channels: PlayableChannel[],
  options: ChannelFilterOptions
): PlayableChannel[] {
  const query = (options.search ?? '').trim().toLowerCase();
  const category = (options.category ?? '').trim().toLowerCase();
  const requireOnline = Boolean(options.availableOnly && options.hasAvailabilityData);

  const countryList: string[] = [];
  if (Array.isArray(options.countries)) {
    for (const c of options.countries) {
      const normalized = c.trim().toUpperCase();
      if (normalized && normalized !== 'ALL') countryList.push(normalized);
    }
  } else if (options.country) {
    const normalized = options.country.trim().toUpperCase();
    if (normalized && normalized !== 'ALL') countryList.push(normalized);
  }
  const countrySet = countryList.length > 0 ? new Set(countryList) : null;

  const languageList: string[] = [];
  if (Array.isArray(options.languages)) {
    for (const l of options.languages) {
      const normalized = l.trim().toLowerCase();
      if (normalized && normalized !== 'all') languageList.push(normalized);
    }
  } else if (options.language) {
    const normalized = options.language.trim().toLowerCase();
    if (normalized && normalized !== 'all') languageList.push(normalized);
  }
  const languageSet = languageList.length > 0 ? new Set(languageList) : null;

  if (
    !requireOnline &&
    !query &&
    !countrySet &&
    (!category || category === 'all') &&
    !languageSet
  ) {
    return channels;
  }

  return channels.filter((channel) => {
    if (requireOnline && !channel.hasOnlineStream && !channel.isCustom) {
      return false;
    }
    if (countrySet && !countrySet.has(channel.countryCode)) {
      return false;
    }
    if (category && category !== 'all' && !channel.categories.includes(category)) {
      return false;
    }
    if (languageSet && !channel.languages.some((lang) => languageSet.has(lang))) {
      return false;
    }
    if (query) {
      const nameMatch = channel.name.toLowerCase().includes(query);
      if (nameMatch) return true;
      const altMatch = channel.altNames.some((alt) => alt.toLowerCase().includes(query));
      if (altMatch) return true;
      const countryMatch = channel.countryName.toLowerCase().includes(query);
      if (countryMatch) return true;
      return false;
    }
    return true;
  });
}

export function getChannelInitials(name: string): string {
  const cleaned = name
    .replace(/[^a-zA-Z0-9\s]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (cleaned.length === 0) return 'TV';
  if (cleaned.length === 1) return cleaned[0].slice(0, 2).toUpperCase();
  return (cleaned[0][0] + cleaned[1][0]).toUpperCase();
}

export function getChannelBadgeHue(seed: string): number {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) | 0;
  }
  const paletteHues = [188, 198, 210, 222, 174, 240, 204, 166];
  return paletteHues[Math.abs(hash) % paletteHues.length];
}

export function formatLanguageCode(code: string): string {
  if (!code) return 'Unknown';
  try {
    if (typeof Intl !== 'undefined' && typeof Intl.DisplayNames === 'function') {
      const display = new Intl.DisplayNames(['en'], { type: 'language' });
      const resolved = display.of(code);
      if (resolved) return capitalize(resolved);
    }
  } catch {
    // Fallback below
  }
  return code.toUpperCase();
}

export function classifyPlaybackError(params: {
  streamUrl: string;
  pageProtocol: string;
  errorType?: string;
  errorDetails?: string;
  httpStatus?: number;
}): PlaybackErrorInfo {
  const isMixedContent =
    params.pageProtocol === 'https:' && /^http:\/\//i.test(params.streamUrl);

  if (isMixedContent) {
    return {
      kind: 'mixed-content',
      title: 'Blocked by Mixed Content Security',
      message:
        'This stream uses an unencrypted HTTP link while MyStreamTV is running over HTTPS.',
      hint: 'Try switching to another stream for this channel or skip to the next channel.',
    };
  }

  if (params.httpStatus === 403 || params.httpStatus === 451) {
    return {
      kind: 'geo-or-offline',
      title: 'Stream Restricted or Geo-Blocked',
      message: `The broadcaster returned HTTP ${params.httpStatus}, which usually means regional or access restrictions apply.`,
      hint: 'Try an alternate stream feed or tune into another channel.',
    };
  }

  if (params.httpStatus === 404 || params.httpStatus === 410 || params.httpStatus === 503) {
    return {
      kind: 'geo-or-offline',
      title: 'Channel Stream Offline',
      message: `The stream server responded with HTTP ${params.httpStatus} and is currently unavailable.`,
      hint: 'Pick another stream feed if available or switch to the next channel.',
    };
  }

  if (params.errorType === 'unsupported') {
    return {
      kind: 'unsupported',
      title: 'Stream Format Not Supported',
      message: 'This browser cannot decode this video format directly.',
      hint: 'Try another stream source or select a different channel.',
    };
  }

  if (params.errorType === 'mediaError') {
    return {
      kind: 'media',
      title: 'Video Decode Interrupted',
      message: 'The broadcast media stream encountered a playback error.',
      hint: 'Retry loading the stream or move to the next channel.',
    };
  }

  return {
    kind: 'cors-or-network',
    title: 'Unable to Load Stream',
    message:
      'The stream may be offline, geo-blocked, or blocking direct browser playback (CORS).',
    hint: 'Try the next stream option if listed, retry, or continue to another channel.',
  };
}

async function fetchAvailableStreams(forceRefresh = false): Promise<StreamAvailabilityData | null> {
  try {
    const res = await fetch(AVAILABLE_STREAMS_URL, {
      cache: forceRefresh ? 'reload' : 'default',
    });
    if (!res.ok) return null;
    const rawText = (await res.text()).trim();
    // Guard against SPA HTML fallbacks returning HTTP 200 when file is absent
    if (!rawText || rawText.startsWith('<')) return null;
    const parsed: unknown = JSON.parse(rawText);
    return parseAvailableStreamsPayload(parsed);
  } catch {
    return null;
  }
}

export async function loadIptvCatalog(
  onProgress?: (progress: LoadProgress) => void,
  forceRefresh = false
): Promise<IptvCatalog> {
  if (!forceRefresh && memoryCache) {
    return memoryCache;
  }
  if (!forceRefresh && inflightPromise) {
    return inflightPromise;
  }

  const totalSteps = 7;

  const task = (async (): Promise<IptvCatalog> => {
    try {
      let completed = 0;
      const track = async <T,>(url: string, label: string): Promise<T> => {
        const res = await fetch(url, {
          cache: forceRefresh ? 'reload' : 'default',
        });
        if (!res.ok) {
          throw new Error(`Failed to load ${label} (HTTP ${res.status})`);
        }
        const data = (await res.json()) as T;
        completed += 1;
        onProgress?.({
          step: completed,
          totalSteps,
          label: `Loaded ${label}`,
          percent: Math.min(90, Math.round((completed / totalSteps) * 100)),
        });
        return data;
      };

      onProgress?.({
        step: 1,
        totalSteps,
        label: 'Connecting to iptv-org channel directory...',
        percent: 8,
      });

      const [categories, countries, blocklist, logos, channels, streams, feeds, availability] =
        await Promise.all([
          track<RawCategory[]>(IPTV_API_ENDPOINTS.categories, 'categories'),
          track<RawCountry[]>(IPTV_API_ENDPOINTS.countries, 'countries'),
          track<RawBlocklistEntry[]>(IPTV_API_ENDPOINTS.blocklist, 'blocklist'),
          track<RawLogo[]>(IPTV_API_ENDPOINTS.logos, 'channel logos'),
          track<RawChannel[]>(IPTV_API_ENDPOINTS.channels, 'channel directory'),
          track<RawStream[]>(IPTV_API_ENDPOINTS.streams, 'live streams'),
          track<RawFeed[]>(IPTV_API_ENDPOINTS.feeds, 'feed languages'),
          fetchAvailableStreams(forceRefresh),
        ]);

      onProgress?.({
        step: 7,
        totalSteps,
        label: 'Indexing playable streams & filtering blocklist...',
        percent: 96,
      });

      const catalog = joinIptvCatalog({
        channels,
        streams,
        feeds,
        logos,
        categories,
        countries,
        blocklist,
        availability,
      });

      memoryCache = catalog;
      onProgress?.({
        step: 7,
        totalSteps,
        label: `Ready with ${catalog.channels.length.toLocaleString()} live channels`,
        percent: 100,
      });

      return catalog;
    } finally {
      inflightPromise = null;
    }
  })();

  inflightPromise = task;
  return task;
}

/** Deterministic Home ranking; country is intentionally never a scoring signal. */
export function sortChannelsForHome(channels: PlayableChannel[]): PlayableChannel[] {
  const score = (channel: PlayableChannel): number =>
    ((channel.feedLanguages ?? []).includes('eng') ? 100 : 0) +
    (channel.hasOnlineStream ? 40 : 0) +
    (channel.hasHttpsStream ? 15 : 0) +
    (channel.logoUrl ? 10 : 0) +
    (channel.categories.length > 0 ? 5 : 0) +
    (channel.name.trim().length >= 3 ? 2 : 0);

  return channels
    .map((channel, index) => ({ channel, index, score: score(channel) }))
    .sort((a, b) => b.score - a.score || a.channel.name.localeCompare(b.channel.name) || a.index - b.index)
    .map(({ channel }) => channel);
}

export const PREFERRED_CATEGORY_ORDER = [
  'news',
  'sports',
  'movies',
  'music',
  'documentary',
  'entertainment',
  'kids',
  'general',
  'lifestyle',
  'education',
  'science',
  'business',
  'culture',
  'animation',
  'classic',
  'comedy',
  'cooking',
  'travel',
  'weather',
];

export function sortCategoriesForFilterBar(categories: RawCategory[]): RawCategory[] {
  const rank = new Map<string, number>();
  PREFERRED_CATEGORY_ORDER.forEach((id, index) => rank.set(id, index));

  return [...categories].sort((a, b) => {
    const ra = rank.get(a.id.toLowerCase());
    const rb = rank.get(b.id.toLowerCase());
    if (ra !== undefined && rb !== undefined) return ra - rb;
    if (ra !== undefined) return -1;
    if (rb !== undefined) return 1;
    return a.name.localeCompare(b.name);
  });
}

export function pickFeaturedChannel(
  channels: PlayableChannel[],
  recentIds: string[],
  favoriteIds: string[]
): PlayableChannel | null {
  if (channels.length === 0) return null;

  // 1. Prefer most recently watched channel if it has HTTPS + logo
  for (const id of recentIds) {
    const match = channels.find((ch) => ch.id === id && ch.hasHttpsStream);
    if (match) return match;
  }

  // 2. Otherwise prefer a favorite with HTTPS
  for (const id of favoriteIds) {
    const match = channels.find((ch) => ch.id === id && ch.hasHttpsStream);
    if (match) return match;
  }

  // 3. Otherwise pick a well-known broadcast-style channel with logo, HTTPS, and news/documentary/movies/sports
  const preferred = channels.find(
    (ch) =>
      ch.hasHttpsStream &&
      ch.logoUrl &&
      ch.streams.length >= 2 &&
      (ch.categories.includes('news') ||
        ch.categories.includes('documentary') ||
        ch.categories.includes('sports') ||
        ch.categories.includes('movies'))
  );
  return preferred || channels[0];
}
