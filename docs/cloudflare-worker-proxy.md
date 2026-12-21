# Cloudflare Worker Proxy Setup

MyStreamTV includes an optional **Cloudflare Worker Proxy** mode that routes HLS (`.m3u8`) playlists and video segments through your own Cloudflare Worker. This helps browsers bypass:

- **CORS restrictions** from broadcasters that omit `Access-Control-Allow-Origin`
- **Mixed-content blocks** when playing `http://` streams inside `https://mystreamtv.vercel.app/`
- **Custom header requirements** (`Referer` and `User-Agent` values provided by `iptv-org`)

> **Tip:** Cloudflare's free Workers tier includes 100,000 requests/day, which is plenty for personal viewing. For heavier usage, deploy under your own domain or restrict origins as shown below.

---

## Query Parameter Contract

MyStreamTV sends requests to your Worker using this format:

```text
https://<your-worker>.workers.dev/?url=<encodedStreamUrl>&referer=<encodedReferer>&ua=<encodedUserAgent>
```

| Parameter | Required | Description |
| --- | --- | --- |
| `url` | Yes | Target stream or playlist URL (`http://` or `https://`) |
| `referer` | No | Optional `Referer` header from `iptv-org` `streams.json` |
| `ua` | No | Optional `User-Agent` header from `iptv-org` `streams.json` |

The Worker must also rewrite relative and absolute URLs inside `.m3u8` playlists (segments, sub-playlists, and `URI="..."` attributes) so every follow-up request stays proxied.

---

## Option 1: Deploy via Cloudflare Dashboard (Fastest)

1. Sign in to the [Cloudflare Dashboard](https://dash.cloudflare.com/).
2. Go to **Workers & Pages** → **Create** → **Create Worker**.
3. Give it a name (for example, `mystreamtv-proxy`) and click **Deploy**.
4. Click **Edit code**, replace the default template with the Worker script below, and click **Deploy** again.
5. Copy your Worker URL (e.g. `https://mystreamtv-proxy.<your-subdomain>.workers.dev`).

---

## Option 2: Deploy via Wrangler CLI

```bash
npm create cloudflare@latest mystreamtv-proxy -- --type=hello-world
cd mystreamtv-proxy
```

Replace `src/index.js` (or `src/index.ts`) with the Worker script below, then run:

```bash
npx wrangler deploy
```

Wrangler will print your live `https://<worker-name>.<subdomain>.workers.dev` URL.

---

## Worker Script (`src/index.js`)

```javascript
/**
 * MyStreamTV HLS CORS & Mixed-Content Proxy for Cloudflare Workers
 *
 * Query params:
 *   ?url=<encoded_target_url>   (required)
 *   &referer=<encoded_referer>  (optional)
 *   &ua=<encoded_user_agent>    (optional)
 */

// Restrict browser access to your own frontend origin(s).
// Add 'http://localhost:3000' temporarily if testing locally.
const ALLOWED_ORIGINS = ['https://mystreamtv.vercel.app'];

const DEFAULT_USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36';

const MAX_REDIRECTS = 5;
const UPSTREAM_TIMEOUT_MS = 15000;
const MAX_PLAYLIST_BYTES = 5 * 1024 * 1024; // 5 MB safety cap

function getAllowedOrigin(request) {
  const origin = request.headers.get('Origin');
  if (ALLOWED_ORIGINS.includes('*')) return origin || '*';
  if (origin && ALLOWED_ORIGINS.includes(origin)) return origin;
  return null;
}

function getCorsHeaders(allowedOrigin) {
  return {
    'Access-Control-Allow-Origin': allowedOrigin || ALLOWED_ORIGINS[0] || '',
    'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS',
    'Access-Control-Allow-Headers': 'Origin, Range, Content-Type, Accept',
    'Access-Control-Expose-Headers': 'Content-Length, Content-Range, Content-Type, Accept-Ranges',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
}

function isOriginPermitted(request) {
  if (ALLOWED_ORIGINS.includes('*')) return true;

  const origin = request.headers.get('Origin');
  if (origin) return ALLOWED_ORIGINS.includes(origin);

  const referer = request.headers.get('Referer');
  if (referer) {
    try {
      return ALLOWED_ORIGINS.includes(new URL(referer).origin);
    } catch {
      return false;
    }
  }

  // Block direct hotlinking / non-browser scripts with no Origin or Referer
  return false;
}

function isBlockedHostname(hostname) {
  const host = hostname.toLowerCase().replace(/\.$/, '');
  if (
    host === 'localhost' ||
    host === '0.0.0.0' ||
    host === '::' ||
    host === '::1' ||
    host === '[::1]' ||
    host.endsWith('.local') ||
    host.endsWith('.internal')
  ) {
    return true;
  }

  // Block private IPv4 ranges
  if (/^(10\.|127\.|169\.254\.|192\.168\.|0\.)/.test(host)) {
    return true;
  }
  const match172 = host.match(/^172\.(\d{1,3})\./);
  if (match172) {
    const second = Number(match172[1]);
    if (second >= 16 && second <= 31) return true;
  }

  // Block private / link-local IPv6 ranges
  const bareIpv6 = host.replace(/^\[|\]$/g, '');
  if (/^(fc|fd|fe8|fe9|fea|feb|::ffff:(127\.|10\.|192\.168\.|169\.254\.))/i.test(bareIpv6)) {
    return true;
  }

  return false;
}

function validateTargetUrl(rawUrl, workerHostname) {
  let parsed;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return { error: 'Invalid target URL', status: 400 };
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return { error: 'Only http and https URLs are supported', status: 400 };
  }

  if (parsed.hostname.toLowerCase() === workerHostname.toLowerCase()) {
    return { error: 'Recursive proxy requests are blocked', status: 400 };
  }

  if (isBlockedHostname(parsed.hostname)) {
    return { error: 'Blocked target host', status: 403 };
  }

  return { url: parsed };
}

function isPlaylistHint(targetUrl, contentType) {
  const ct = (contentType || '').toLowerCase();
  if (
    ct.includes('mpegurl') ||
    ct.includes('x-mpegurl') ||
    ct.includes('vnd.apple.mpegurl')
  ) {
    return true;
  }
  return /\.m3u8(\?|$|#)/i.test(targetUrl);
}

function buildProxyUrl(workerOrigin, absoluteUrl, referer, ua) {
  let proxied = `${workerOrigin}/?url=${encodeURIComponent(absoluteUrl)}`;
  if (referer) proxied += `&referer=${encodeURIComponent(referer)}`;
  if (ua) proxied += `&ua=${encodeURIComponent(ua)}`;
  return proxied;
}

function rewritePlaylist(playlistText, baseUrl, workerOrigin, referer, ua) {
  const resolveAndWrap = (rawRef) => {
    const trimmed = rawRef.trim();
    if (!trimmed || trimmed.startsWith('data:')) return rawRef;
    try {
      const absolute = new URL(trimmed, baseUrl).toString();
      if (!/^https?:\/\//i.test(absolute)) return rawRef;
      return buildProxyUrl(workerOrigin, absolute, referer, ua);
    } catch {
      return rawRef;
    }
  };

  return playlistText
    .split(/\r?\n/)
    .map((line) => {
      const trimmed = line.trim();
      if (!trimmed) return line;

      // Rewrite URI="..." inside tags such as #EXT-X-KEY, #EXT-X-MAP, #EXT-X-MEDIA
      if (trimmed.startsWith('#')) {
        return line.replace(/URI="([^"]+)"/gi, (_match, uri) => {
          return `URI="${resolveAndWrap(uri)}"`;
        });
      }

      // Rewrite standalone playlist / media segment lines
      return resolveAndWrap(trimmed);
    })
    .join('\n');
}

async function fetchWithSafeRedirects(initialUrl, init, workerHostname) {
  let currentUrl = initialUrl;

  for (let hop = 0; hop <= MAX_REDIRECTS; hop += 1) {
    const res = await fetch(currentUrl, {
      ...init,
      redirect: 'manual',
      signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
    });

    if (res.status >= 300 && res.status < 400) {
      const location = res.headers.get('Location');
      if (!location) return { response: res, finalUrl: currentUrl };

      const nextUrl = new URL(location, currentUrl).toString();
      const check = validateTargetUrl(nextUrl, workerHostname);
      if (check.error) {
        return { error: check.error, status: check.status };
      }

      currentUrl = check.url.toString();
      continue;
    }

    return { response: res, finalUrl: currentUrl };
  }

  return { error: 'Too many redirects', status: 502 };
}

export default {
  async fetch(request) {
    const reqUrl = new URL(request.url);
    const allowedOrigin = getAllowedOrigin(request);
    const corsHeaders = getCorsHeaders(allowedOrigin);

    if (request.method === 'OPTIONS') {
      if (!allowedOrigin) {
        return new Response('Forbidden origin', { status: 403 });
      }
      return new Response(null, { status: 204, headers: corsHeaders });
    }

    if (request.method !== 'GET' && request.method !== 'HEAD') {
      return new Response('Method not allowed', { status: 405, headers: corsHeaders });
    }

    const targetParam = reqUrl.searchParams.get('url');
    const referer = reqUrl.searchParams.get('referer')?.trim() || '';
    const ua = reqUrl.searchParams.get('ua')?.trim() || '';

    // Public health check endpoint
    if (!targetParam) {
      return new Response(
        JSON.stringify({
          ok: true,
          message: 'MyStreamTV proxy is running. Pass ?url=<encoded_stream_url>.',
        }),
        {
          status: 200,
          headers: {
            ...corsHeaders,
            'Content-Type': 'application/json; charset=utf-8',
          },
        }
      );
    }

    // Enforce origin check on actual proxy requests
    if (!isOriginPermitted(request)) {
      return new Response('Forbidden origin', { status: 403, headers: corsHeaders });
    }

    const validation = validateTargetUrl(targetParam, reqUrl.hostname);
    if (validation.error) {
      return new Response(validation.error, {
        status: validation.status,
        headers: corsHeaders,
      });
    }

    const upstreamHeaders = new Headers();
    upstreamHeaders.set('User-Agent', ua || DEFAULT_USER_AGENT);
    upstreamHeaders.set('Accept', '*/*');

    if (referer) {
      upstreamHeaders.set('Referer', referer);
      try {
        upstreamHeaders.set('Origin', new URL(referer).origin);
      } catch {
        // Ignore invalid referer origin
      }
    }

    const range = request.headers.get('Range');
    if (range) upstreamHeaders.set('Range', range);

    let result;
    try {
      result = await fetchWithSafeRedirects(
        validation.url.toString(),
        { method: request.method, headers: upstreamHeaders },
        reqUrl.hostname
      );
    } catch (err) {
      return new Response(`Upstream fetch failed: ${err?.message || 'Unknown error'}`, {
        status: 502,
        headers: corsHeaders,
      });
    }

    if (result.error) {
      return new Response(result.error, {
        status: result.status,
        headers: corsHeaders,
      });
    }

    const { response: upstreamResponse, finalUrl } = result;
    const responseHeaders = new Headers(corsHeaders);
    const contentType = upstreamResponse.headers.get('Content-Type') || '';
    const contentRange = upstreamResponse.headers.get('Content-Range');
    const acceptRanges = upstreamResponse.headers.get('Accept-Ranges');
    const contentLength = upstreamResponse.headers.get('Content-Length');
    const parsedLength = contentLength ? Number(contentLength) : 0;

    if (contentRange) responseHeaders.set('Content-Range', contentRange);
    if (acceptRanges) responseHeaders.set('Accept-Ranges', acceptRanges);

    const shouldInspectPlaylist =
      request.method === 'GET' &&
      upstreamResponse.ok &&
      isPlaylistHint(finalUrl, contentType) &&
      (!parsedLength || parsedLength <= MAX_PLAYLIST_BYTES);

    if (shouldInspectPlaylist) {
      const playlistText = await upstreamResponse.text();
      if (playlistText.trimStart().startsWith('#EXTM3U')) {
        const rewritten = rewritePlaylist(
          playlistText,
          finalUrl,
          reqUrl.origin,
          referer,
          ua
        );
        responseHeaders.set('Content-Type', 'application/vnd.apple.mpegurl; charset=utf-8');
        responseHeaders.set('Cache-Control', 'no-store');
        return new Response(rewritten, {
          status: upstreamResponse.status,
          headers: responseHeaders,
        });
      }

      // Not actually an M3U8 playlist — return unmodified
      if (contentType) responseHeaders.set('Content-Type', contentType);
      responseHeaders.set('Cache-Control', 'no-store');
      return new Response(playlistText, {
        status: upstreamResponse.status,
        headers: responseHeaders,
      });
    }

    if (contentType) responseHeaders.set('Content-Type', contentType);
    if (contentLength) responseHeaders.set('Content-Length', contentLength);
    responseHeaders.set('Cache-Control', 'public, max-age=15');

    return new Response(upstreamResponse.body, {
      status: upstreamResponse.status,
      headers: responseHeaders,
    });
  },
};
```

---

## Connect the Worker to MyStreamTV

1. Open MyStreamTV and go to **Settings** → **Playback**.
2. Toggle **Use Cloudflare Worker Proxy** to **ON**.
3. Paste your Worker base URL (without a trailing slash or `?url=`), for example:
   ```text
   https://mystreamtv-proxy.your-subdomain.workers.dev
   ```
4. Confirm you see **Proxy active for HLS stream playback** below the input.
5. Play any channel — MyStreamTV automatically wraps streams without double-proxying and shows `· Proxied` in the player header.

---

## Securing Your Proxy (Recommended)

Once you've verified everything works:

1. Set `ALLOWED_ORIGINS` in your Worker script to only your trusted frontend origin(s):
   ```javascript
   const ALLOWED_ORIGINS = ['https://mystreamtv.vercel.app'];
   ```
   (Add `'http://localhost:3000'` temporarily if you also want to test locally.)
2. Re-deploy the Worker so other websites and direct scripts are rejected with `403 Forbidden`.

---

## Troubleshooting

- **HTTP 403 / Geo-Blocked even with Proxy ON**: Cloudflare Workers execute at an edge location near your browser. If a broadcaster restricts access by country or blocks datacenter IPs, the stream may still return `403`. Try another stream feed for that channel.
- **Mixed-content error disappears?**: Yes — MyStreamTV checks the effective proxied URL (`https://...workers.dev/?url=http://...`), allowing `http://` sources to load safely on HTTPS pages.
- **Segments fail to load (`.ts` / `.m4s` 404 or CORS)**: Double-check that your Worker URL does **not** end with `/api` or `?url=` and that the `rewritePlaylist` step runs on `.m3u8` responses.
- **Invalid URL warning in Settings**: Make sure the URL begins with `https://` (or `http://` for local `wrangler dev` testing at `http://localhost:8787`).
- **Quick health check**: Open `https://<your-worker>.workers.dev/` directly in your browser. You should see:
  ```json
  { "ok": true, "message": "MyStreamTV proxy is running. Pass ?url=<encoded_stream_url>." }
  ```
