import type { ChannelStream, PlayableChannel } from '../types/iptv';
import { isPlayableHttpUrl } from './iptvData';
import { downloadTextFile } from './backup';

export interface M3uExportOptions {
  /** Export only the best stream per channel ('primary') or every valid stream ('all'). Default: 'primary'. */
  streamMode?: 'primary' | 'all';
  /** When true, prefers streams flagged as verified online. */
  preferOnline?: boolean;
}

function cleanSingleLine(value: string): string {
  return value.replace(/[\r\n]+/g, ' ').trim();
}

function escapeAttrValue(value: string): string {
  return cleanSingleLine(value).replace(/"/g, "'");
}

function pickPrimaryStream(
  streams: ChannelStream[],
  preferOnline: boolean
): ChannelStream | null {
  const valid = streams.filter((s) => isPlayableHttpUrl(s.url));
  if (valid.length === 0) return null;

  if (preferOnline) {
    const onlineHttps = valid.find((s) => s.isOnline && s.isHttps);
    if (onlineHttps) return onlineHttps;
    const onlineAny = valid.find((s) => s.isOnline);
    if (onlineAny) return onlineAny;
  }

  const https = valid.find((s) => s.isHttps);
  return https || valid[0];
}

function slugifyFilenamePart(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
}

export function buildM3uFilename(
  scope: string,
  filterSummary?: string | null,
  date: Date = new Date()
): string {
  const stamp = date.toISOString().slice(0, 10);
  const parts = ['mystreamtv', slugifyFilenamePart(scope) || 'channels'];
  if (filterSummary) {
    const slug = slugifyFilenamePart(filterSummary);
    if (slug) parts.push(slug);
  }
  parts.push(stamp);
  return `${parts.join('-')}.m3u`;
}

/**
 * Serializes channels into a standards-compatible extended M3U playlist using raw stream URLs
 * (never embedding private Worker proxy base URLs). Output round-trips cleanly with parseM3uPlaylist.
 */
export function serializeChannelsToM3u(
  channels: PlayableChannel[],
  options: M3uExportOptions = {}
): { content: string; exportedStreamCount: number; exportedChannelCount: number } {
  const streamMode = options.streamMode ?? 'primary';
  const preferOnline = options.preferOnline ?? false;

  const lines: string[] = ['#EXTM3U'];
  let exportedStreamCount = 0;
  let exportedChannelCount = 0;

  for (const channel of channels) {
    let selectedStreams: ChannelStream[];
    if (streamMode === 'all') {
      selectedStreams = channel.streams.filter((s) => isPlayableHttpUrl(s.url));
      if (preferOnline && selectedStreams.some((s) => s.isOnline)) {
        selectedStreams = selectedStreams.filter((s) => s.isOnline || channel.isCustom);
      }
    } else {
      const primary = pickPrimaryStream(channel.streams, preferOnline);
      selectedStreams = primary ? [primary] : [];
    }

    if (selectedStreams.length === 0) continue;

    const seenUrls = new Set<string>();
    let addedForChannel = 0;

    for (const stream of selectedStreams) {
      const cleanUrl = stream.url.trim();
      if (!isPlayableHttpUrl(cleanUrl) || seenUrls.has(cleanUrl)) continue;
      seenUrls.add(cleanUrl);

      const attrs: string[] = [];
      const tvgId = channel.isCustom ? channel.altNames[0] || '' : channel.id;
      if (tvgId) {
        attrs.push(`tvg-id="${escapeAttrValue(tvgId)}"`);
      }
      attrs.push(`tvg-name="${escapeAttrValue(channel.name)}"`);
      if (channel.logoUrl && isPlayableHttpUrl(channel.logoUrl)) {
        attrs.push(`tvg-logo="${escapeAttrValue(channel.logoUrl)}"`);
      }
      if (channel.countryCode) {
        attrs.push(`tvg-country="${escapeAttrValue(channel.countryCode)}"`);
      }
      if (channel.languages.length > 0) {
        attrs.push(`tvg-language="${escapeAttrValue(channel.languages.join(';'))}"`);
      }
      const groupTitle =
        channel.categoryNames.length > 0
          ? channel.categoryNames.join(';')
          : channel.playlistName || 'General';
      attrs.push(`group-title="${escapeAttrValue(groupTitle)}"`);

      const displayName = cleanSingleLine(channel.name) || 'Channel';
      lines.push(`#EXTINF:-1 ${attrs.join(' ')},${displayName}`);

      if (stream.userAgent && cleanSingleLine(stream.userAgent)) {
        lines.push(`#EXTVLCOPT:http-user-agent=${cleanSingleLine(stream.userAgent)}`);
      }
      if (stream.referrer && cleanSingleLine(stream.referrer)) {
        lines.push(`#EXTVLCOPT:http-referrer=${cleanSingleLine(stream.referrer)}`);
      }

      lines.push(cleanUrl);
      exportedStreamCount += 1;
      addedForChannel += 1;
    }

    if (addedForChannel > 0) {
      exportedChannelCount += 1;
    }
  }

  return {
    content: `${lines.join('\n')}\n`,
    exportedStreamCount,
    exportedChannelCount,
  };
}

export function exportChannelsAsM3u(
  channels: PlayableChannel[],
  scope: string,
  filterSummary?: string | null,
  options?: M3uExportOptions
): { ok: boolean; exportedChannelCount: number; exportedStreamCount: number; filename: string } {
  const result = serializeChannelsToM3u(channels, options);
  const filename = buildM3uFilename(scope, filterSummary);
  if (result.exportedStreamCount === 0) {
    return { ok: false, exportedChannelCount: 0, exportedStreamCount: 0, filename };
  }
  downloadTextFile(filename, result.content, 'audio/x-mpegurl;charset=utf-8');
  return {
    ok: true,
    exportedChannelCount: result.exportedChannelCount,
    exportedStreamCount: result.exportedStreamCount,
    filename,
  };
}
