import type { ChannelStream, PlayableChannel } from '../types/iptv';
import { isPlayableHttpUrl } from './iptvData';
import { buildProxiedStreamUrl, isProxyActiveForOptions, type StreamProxyOptions } from './streamProxy';

function parseExtinfAttributes(headerPart: string): Record<string, string> {
  const attrs: Record<string, string> = {};
  const regex = /([a-zA-Z0-9_-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s,]+))/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(headerPart)) !== null) {
    const key = match[1].toLowerCase();
    const val = (match[2] ?? match[3] ?? match[4] ?? '').trim();
    if (key && val) {
      attrs[key] = val;
    }
  }
  return attrs;
}

function splitExtinfHeader(line: string): { attrs: Record<string, string>; displayName: string } {
  const body = line.replace(/^#EXTINF:[^\s,]*/i, '');
  let inQuotes: '"' | "'" | null = null;
  let commaIndex = -1;

  for (let i = 0; i < body.length; i += 1) {
    const ch = body[i];
    if ((ch === '"' || ch === "'") && body[i - 1] !== '\\') {
      if (inQuotes === ch) {
        inQuotes = null;
      } else if (!inQuotes) {
        inQuotes = ch;
      }
    } else if (ch === ',' && !inQuotes) {
      commaIndex = i;
      break;
    }
  }

  const attrPart = commaIndex >= 0 ? body.slice(0, commaIndex) : body;
  const displayName = commaIndex >= 0 ? body.slice(commaIndex + 1).trim() : '';
  return { attrs: parseExtinfAttributes(attrPart), displayName };
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
}

function isHlsStreamUrl(url: string): boolean {
  return /\.m3u8(\?|$|#)/i.test(url) || /\/hls\//i.test(url) || /m3u8/i.test(url);
}

function fallbackNameFromUrl(url: string, index: number): string {
  try {
    const parsed = new URL(url);
    const segment = parsed.pathname.split('/').filter(Boolean).pop();
    if (segment) {
      const cleaned = segment.replace(/\.(m3u8|m3u|ts|mp4)$/i, '').replace(/[_-]+/g, ' ').trim();
      if (cleaned) return cleaned;
    }
    return parsed.hostname || `Stream ${index + 1}`;
  } catch {
    return `Stream ${index + 1}`;
  }
}

export function derivePlaylistNameFromUrl(url: string): string {
  try {
    const parsed = new URL(url);
    const lastSeg = parsed.pathname.split('/').filter(Boolean).pop();
    if (lastSeg) {
      const cleaned = lastSeg.replace(/\.(m3u8|m3u|txt)$/i, '').replace(/[_-]+/g, ' ').trim();
      if (cleaned) return cleaned;
    }
    return parsed.hostname.replace(/^www\./i, '');
  } catch {
    return 'Custom Playlist';
  }
}

export function derivePlaylistNameFromFilename(filename: string): string {
  const cleaned = filename.replace(/\.(m3u8|m3u|txt)$/i, '').replace(/[_-]+/g, ' ').trim();
  return cleaned || 'Imported Playlist';
}

export function createPlaylistId(): string {
  return `pl-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

/**
 * Parses an M3U / M3U8 playlist text into PlayableChannel items compatible with MyStreamTV.
 * Supports EXTINF metadata (tvg-id, tvg-name, tvg-logo, group-title, tvg-country, tvg-language),
 * EXTVLCOPT http-referrer / http-user-agent directives, and stream grouping by tvg-id.
 */
export function parseM3uPlaylist(
  content: string,
  playlist: { id: string; name: string }
): PlayableChannel[] {
  const lines = content.split(/\r?\n/);

  let pendingAttrs: Record<string, string> = {};
  let pendingName = '';
  let pendingReferrer: string | null = null;
  let pendingUserAgent: string | null = null;

  const groupedByKey = new Map<string, PlayableChannel>();
  const seenUrlsByKey = new Map<string, Set<string>>();
  const channels: PlayableChannel[] = [];

  let unnamedIndex = 0;

  const resetPending = () => {
    pendingAttrs = {};
    pendingName = '';
    pendingReferrer = null;
    pendingUserAgent = null;
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    if (/^#EXTINF:/i.test(line)) {
      const parsed = splitExtinfHeader(line);
      pendingAttrs = parsed.attrs;
      pendingName = parsed.displayName;
      pendingReferrer = null;
      pendingUserAgent = null;
      continue;
    }

    if (/^#EXTVLCOPT:/i.test(line)) {
      const directive = line.slice('#EXTVLCOPT:'.length).trim();
      const uaMatch = directive.match(/^http-user-agent\s*=\s*(.+)$/i);
      if (uaMatch) {
        pendingUserAgent = uaMatch[1].trim() || null;
        continue;
      }
      const refMatch = directive.match(/^http-referrer\s*=\s*(.+)$/i);
      if (refMatch) {
        pendingReferrer = refMatch[1].trim() || null;
      }
      continue;
    }

    if (line.startsWith('#')) {
      continue;
    }

    if (!isPlayableHttpUrl(line)) {
      resetPending();
      continue;
    }

    const cleanUrl = line.trim();
    const tvgId = pendingAttrs['tvg-id'] || '';
    const displayName =
      pendingName || pendingAttrs['tvg-name'] || fallbackNameFromUrl(cleanUrl, unnamedIndex);
    unnamedIndex += 1;

    const groupTitle = pendingAttrs['group-title'] || 'Custom';
    const categoryNames = groupTitle
      .split(/[;,]/)
      .map((g) => g.trim())
      .filter(Boolean);
    const categories = categoryNames.map((g) => g.toLowerCase());
    const finalCategoryNames = categoryNames.length > 0 ? categoryNames : ['Custom'];
    const finalCategories = categories.length > 0 ? categories : ['custom'];

    const countryCode = (pendingAttrs['tvg-country'] || '').toUpperCase().slice(0, 2);
    const languages = (pendingAttrs['tvg-language'] || '')
      .split(/[;,]/)
      .map((l) => l.trim().toLowerCase())
      .filter(Boolean);
    const logoUrl = isPlayableHttpUrl(pendingAttrs['tvg-logo'])
      ? pendingAttrs['tvg-logo'].trim()
      : null;

    const streamEntry: ChannelStream = {
      url: cleanUrl,
      title: pendingName && pendingName !== displayName ? pendingName : '',
      quality: null,
      feed: null,
      isHttps: /^https:\/\//i.test(cleanUrl),
      isHls: isHlsStreamUrl(cleanUrl),
      isOnline: false,
      referrer: pendingReferrer,
      userAgent: pendingUserAgent,
    };

    // Group multiple feeds together when they share an explicit tvg-id; otherwise keep unique entry per URL
    const groupKey = tvgId
      ? `id:${tvgId.toLowerCase()}`
      : `name:${displayName.toLowerCase()}|${finalCategories[0]}`;

    const existing = groupedByKey.get(groupKey);
    if (existing) {
      let seen = seenUrlsByKey.get(groupKey);
      if (!seen) {
        seen = new Set(existing.streams.map((s) => s.url));
        seenUrlsByKey.set(groupKey, seen);
      }
      if (!seen.has(cleanUrl)) {
        seen.add(cleanUrl);
        existing.streams.push(streamEntry);
        existing.hasHttpsStream = existing.hasHttpsStream || streamEntry.isHttps;
      }
      if (!existing.logoUrl && logoUrl) {
        existing.logoUrl = logoUrl;
      }
    } else {
      const slug = slugify(tvgId || displayName) || `ch-${channels.length + 1}`;
      const channelId = `custom:${playlist.id}:${slug}-${channels.length + 1}`;
      const channel: PlayableChannel = {
        id: channelId,
        name: displayName,
        altNames: tvgId ? [tvgId] : [],
        countryCode: countryCode || '',
        countryName: countryCode || playlist.name,
        countryFlag: '',
        languages,
        categories: finalCategories,
        categoryNames: finalCategoryNames,
        logoUrl,
        streams: [streamEntry],
        hasHttpsStream: streamEntry.isHttps,
        hasOnlineStream: false,
        onlineStreamCount: 0,
        isCustom: true,
        playlistId: playlist.id,
        playlistName: playlist.name,
        website: null,
        network: playlist.name,
      };
      groupedByKey.set(groupKey, channel);
      seenUrlsByKey.set(groupKey, new Set([cleanUrl]));
      channels.push(channel);
    }

    resetPending();
  }

  return channels;
}

export async function fetchM3uTextFromUrl(
  url: string,
  proxyOptions?: StreamProxyOptions
): Promise<string> {
  const cleanUrl = url.trim();
  if (!isPlayableHttpUrl(cleanUrl)) {
    throw new Error('Enter a valid http:// or https:// playlist URL.');
  }

  const shouldUseProxy = Boolean(proxyOptions && isProxyActiveForOptions(proxyOptions));
  const target = shouldUseProxy
    ? buildProxiedStreamUrl({ url: cleanUrl }, proxyOptions!)
    : cleanUrl;

  const res = await fetch(target, { cache: 'no-store' });
  if (!res.ok) {
    throw new Error(`Playlist request failed (HTTP ${res.status}).`);
  }

  const text = await res.text();
  if (!text.trim()) {
    throw new Error('The playlist URL returned an empty response.');
  }

  return text;
}
