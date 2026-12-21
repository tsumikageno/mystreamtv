import type { ChannelStream } from '../types/iptv';

export function normalizeProxyBaseUrl(raw: string): string {
  return raw.trim().replace(/\/+$/, '');
}

export function isValidProxyBaseUrl(raw: string): boolean {
  const normalized = normalizeProxyBaseUrl(raw);
  if (!normalized) return false;
  try {
    const parsed = new URL(normalized);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export interface StreamProxyOptions {
  enabled: boolean;
  baseUrl: string;
}

export function isProxyActiveForOptions(options: StreamProxyOptions): boolean {
  return options.enabled && isValidProxyBaseUrl(options.baseUrl);
}

/**
 * Wraps a stream URL through a Cloudflare Worker proxy without double-proxying.
 * Appends optional referer and user-agent query params when provided by iptv-org.
 */
export function buildProxiedStreamUrl(
  stream: Pick<ChannelStream, 'url' | 'referrer' | 'userAgent'>,
  options: StreamProxyOptions
): string {
  if (!isProxyActiveForOptions(options)) {
    return stream.url;
  }

  const base = normalizeProxyBaseUrl(options.baseUrl);
  const target = stream.url.trim();

  // Guard against double-proxying URLs that already point at the configured Worker
  if (
    target === base ||
    target.startsWith(`${base}/`) ||
    target.startsWith(`${base}?`)
  ) {
    return target;
  }

  let proxied = `${base}/?url=${encodeURIComponent(target)}`;

  const referer = stream.referrer?.trim();
  if (referer) {
    proxied += `&referer=${encodeURIComponent(referer)}`;
  }

  const ua = stream.userAgent?.trim();
  if (ua) {
    proxied += `&ua=${encodeURIComponent(ua)}`;
  }

  return proxied;
}
