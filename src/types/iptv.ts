export interface RawChannel {
  id: string;
  name: string;
  alt_names?: string[];
  network?: string | null;
  owners?: string[];
  country: string;
  categories?: string[];
  is_nsfw?: boolean;
  launched?: string | null;
  closed?: string | null;
  website?: string | null;
}

export interface RawStream {
  channel: string | null;
  feed?: string | null;
  title?: string | null;
  url: string;
  quality?: string | null;
  user_agent?: string | null;
  referrer?: string | null;
}

export interface RawFeed {
  id: string;
  channel: string;
  name?: string;
  languages?: string[];
}

export interface RawLogo {
  channel: string;
  feed?: string | null;
  tags?: string[];
  width?: number;
  height?: number;
  format?: string;
  url: string;
}

export interface RawCategory {
  id: string;
  name: string;
  description?: string;
}

export interface RawCountry {
  name: string;
  code: string;
  languages?: string[];
  flag?: string;
}

export interface RawBlocklistEntry {
  channel: string;
  reason?: string;
  ref?: string;
}

export interface ChannelStream {
  url: string;
  title: string;
  quality: string | null;
  feed: string | null;
  isHttps: boolean;
  isHls: boolean;
  isOnline?: boolean;
  referrer?: string | null;
  userAgent?: string | null;
}

export interface StreamAvailabilityData {
  urls: Set<string>;
  updatedAt: string | null;
  totalVerified: number;
}

export interface CatalogAvailabilitySummary {
  loaded: boolean;
  updatedAt: string | null;
  verifiedStreamCount: number;
  onlineChannelCount: number;
}

export interface PlayableChannel {
  id: string;
  name: string;
  altNames: string[];
  countryCode: string;
  countryName: string;
  countryFlag: string;
  languages: string[];
  feedLanguages?: string[];
  categories: string[];
  categoryNames: string[];
  logoUrl: string | null;
  streams: ChannelStream[];
  hasHttpsStream: boolean;
  hasOnlineStream?: boolean;
  onlineStreamCount?: number;
  isCustom?: boolean;
  sourceDisabled?: boolean;
  playlistId?: string;
  playlistName?: string;
  website: string | null;
  network: string | null;
}

export interface HouseholdProfile {
  id: string;
  name: string;
  color: string;
  favorites: string[];
  recent: string[];
  settings: UserSettings;
  customPlaylists: CustomPlaylist[];
  dismissedChannelIds: string[];
  unavailableChannelIds?: string[];
  unavailablePinHash?: string;
  createdAt: number;
  updatedAt: number;
}

export interface CustomPlaylist {
  id: string;
  name: string;
  source: 'url' | 'file';
  sourceUrl?: string | null;
  enabled: boolean;
  addedAt: number;
  updatedAt: number;
  channelCount: number;
  channels: PlayableChannel[];
}

export interface IptvCatalog {
  channels: PlayableChannel[];
  channelById: Map<string, PlayableChannel>;
  categories: RawCategory[];
  countries: RawCountry[];
  languages: string[];
  totalRawChannels: number;
  blockedCount: number;
  loadedAt: number;
  availability: CatalogAvailabilitySummary;
}

export interface LoadProgress {
  step: number;
  totalSteps: number;
  label: string;
  percent: number;
}

export type NavSection = 'home' | 'live' | 'favorites' | 'unavailable' | 'settings' | 'about';

export interface UserSettings {
  defaultCountries: string[];
  defaultLanguages: string[];
  autoPlay: boolean;
  captionsEnabled: boolean;
  autoAdvanceOnError: boolean;
  showAvailableOnly: boolean;
  proxyEnabled: boolean;
  proxyBaseUrl: string;
}

export interface PlaybackErrorInfo {
  kind: 'mixed-content' | 'cors-or-network' | 'geo-or-offline' | 'media' | 'unsupported';
  title: string;
  message: string;
  hint: string;
}
