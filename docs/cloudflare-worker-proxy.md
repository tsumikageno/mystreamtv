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

// Optional: restrict requests to your deployed frontend origin.
// Set to '*' during local testing, or 'https://mystreamtv.vercel.app' in production.
const ALLOWED_ORIGIN = '*';

const DEFAULT_USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36';

function getCorsHeaders(request) {
  const origin = request.headers.get('Origin');
  const allowOrigin =
    ALLOWED_ORIGIN === '*'
      ? '*'
      : origin && origin === ALLOWED_ORIGIN
        ? origin
        : ALLOWED_ORIGIN;

  return {
    'Access-Control-Allow-Origin': allowOrigin,
    'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS',
    'Access-Control-Allow-Headers': 'Origin, Range, Content-Type, Accept',
    'Access-Control-Expose-Headers': 'Content-Length, Content-Range, Content-Type',
    Vary: 'Origin',
  };
}

function isBlockedHostname(hostname) {
  const host = hostname.toLowerCase();
  if (
    host === 'localhost' ||
    host === '0.0.0.0' ||
    host === '::1' ||
    host === '[::1]' ||
    host.endsWith('.local')
  ) {
    return true;
  }
  // Block obvious private IPv4 ranges to avoid SSRF
  if (/^(10\.|127\.|169\.254\.|192\.168\.)/.test(host)) {
    return true;
  }
  const match172 = host.match(/^172\.(\d{1,3})\./);
  if (match172) {
    const second = Number(match172[1]);
    if (second >= 16 && second <= 31) return true;
  }
  return false;
}

function isPlaylistResponse(targetUrl, contentType) {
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

export default {
  async fetch(request) {
    const corsHeaders = getCorsHeaders(request);

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders });
    }

    if (request.method !== 'GET' && request.method !== 'HEAD') {
      return new Response('Method not allowed', { status: 405, headers: corsHeaders });
    }

    const reqUrl = new URL(request.url);
    const targetParam = reqUrl.searchParams.get('url');
    const referer = reqUrl.searchParams.get('referer')?.trim() || '';
    const ua = reqUrl.searchParams.get('ua')?.trim() || '';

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

    let targetUrl;
    try {
      targetUrl = new URL(targetParam);
    } catch {
      return new Response('Invalid target URL', { status: 400, headers: corsHeaders });
    }

    if (targetUrl.protocol !== 'http:' && targetUrl.protocol !== 'https:') {
      return new Response('Only http and https URLs are supported', {
        status: 400,
        headers: corsHeaders,
      });
    }

    if (isBlockedHostname(targetUrl.hostname)) {
      return new Response('Blocked target host', { status: 403, headers: corsHeaders });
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
    if (range) {
      upstreamHeaders.set('Range', range);
    }

    let upstreamResponse;
    try {
      upstreamResponse = await fetch(targetUrl.toString(), {
        method: request.method,
        headers: upstreamHeaders,
        redirect: 'follow',
      });
    } catch (err) {
      return new Response(`Upstream fetch failed: ${err?.message || 'Unknown error'}`, {
        status: 502,
        headers: corsHeaders,
      });
    }

    const responseHeaders = new Headers(corsHeaders);
    const contentType = upstreamResponse.headers.get('Content-Type') || '';
    const contentRange = upstreamResponse.headers.get('Content-Range');
    const finalUrl = upstreamResponse.url || targetUrl.toString();

    if (contentRange) responseHeaders.set('Content-Range', contentRange);

    if (
      request.method === 'GET' &&
      upstreamResponse.ok &&
      isPlaylistResponse(finalUrl, contentType)
    ) {
      const playlistText = await upstreamResponse.text();
      const rewritten = rewritePlaylist(
        playlistText,
        finalUrl,
        reqUrl.origin,
        referer,
        ua
      );

      responseHeaders.set(
        'Content-Type',
        contentType || 'application/vnd.apple.mpegurl'
      );
      responseHeaders.set('Cache-Control', 'no-store');

      return new Response(rewritten, {
        status: upstreamResponse.status,
        headers: responseHeaders,
      });
    }

    if (contentType) responseHeaders.set('Content-Type', contentType);
    const contentLength = upstreamResponse.headers.get('Content-Length');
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

1. Change `ALLOWED_ORIGIN` in your Worker script from `'*'` to your production origin:
   ```javascript
   const ALLOWED_ORIGIN = 'https://mystreamtv.vercel.app';
   ```
   (If you also test locally, you can check an array containing both `https://mystreamtv.vercel.app` and `http://localhost:3000`.)
2. Re-deploy the Worker so random third-party websites can't use your quota.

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
