import fs from 'node:fs/promises';
import path from 'node:path';

const STREAMS_API = 'https://iptv-org.github.io/api/streams.json';
const OUTPUT_PATH = path.resolve('public/data/available-streams.json');
const CONCURRENCY = 50;
const TIMEOUT_MS = 4000;
const SNIFF_BYTES = 512;

async function readPrefix(res, maxBytes) {
  if (!res.body || typeof res.body.getReader !== 'function') {
    const text = await res.text();
    return text.slice(0, maxBytes);
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let bytesRead = 0;
  let result = '';

  try {
    while (bytesRead < maxBytes) {
      const { value, done } = await reader.read();
      if (done || !value) break;
      bytesRead += value.byteLength;
      result += decoder.decode(value, { stream: true });
    }
  } finally {
    await reader.cancel().catch(() => {});
  }

  return result;
}

async function isStreamAlive(stream) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const headers = {
      'User-Agent':
        stream.user_agent ||
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
    };
    if (stream.referrer) {
      headers.Referer = stream.referrer;
    }

    const res = await fetch(stream.url, {
      method: 'GET',
      headers,
      signal: controller.signal,
      redirect: 'follow',
    });

    if (!res.ok) return false;

    const ct = (res.headers.get('content-type') || '').toLowerCase();
    // Avoid buffering infinite binary streams; only sniff text/unknown bodies for #EXTM3U
    if (ct.includes('video/') || ct.includes('octet-stream')) {
      await res.body?.cancel?.().catch(() => {});
      return true;
    }

    const prefix = (await readPrefix(res, SNIFF_BYTES)).trimStart();
    if (prefix.startsWith('#EXTM3U')) return true;

    return ct.includes('mpegurl');
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

async function main() {
  console.log('Fetching iptv-org streams.json...');
  const res = await fetch(STREAMS_API);
  if (!res.ok) throw new Error(`Failed to fetch streams: ${res.status}`);

  const streams = await res.json();
  const validStreams = streams.filter(
    (s) => s && typeof s.url === 'string' && /^https?:\/\//i.test(s.url)
  );
  console.log(`Checking ${validStreams.length} streams (concurrency=${CONCURRENCY})...`);

  const aliveUrls = [];
  let index = 0;

  async function worker() {
    while (index < validStreams.length) {
      const current = index++;
      const stream = validStreams[current];
      const ok = await isStreamAlive(stream);
      if (ok) aliveUrls.push(stream.url);

      if ((current + 1) % 500 === 0 || current + 1 === validStreams.length) {
        console.log(
          `Progress: ${current + 1}/${validStreams.length} checked | ${aliveUrls.length} alive`
        );
      }
    }
  }

  await Promise.all(Array.from({ length: CONCURRENCY }, () => worker()));

  const uniqueAliveUrls = Array.from(new Set(aliveUrls));
  const output = {
    updatedAt: new Date().toISOString(),
    totalChecked: validStreams.length,
    totalAvailable: uniqueAliveUrls.length,
    availableUrls: uniqueAliveUrls,
  };

  await fs.mkdir(path.dirname(OUTPUT_PATH), { recursive: true });
  await fs.writeFile(OUTPUT_PATH, JSON.stringify(output, null, 2), 'utf-8');
  console.log(`Saved ${uniqueAliveUrls.length} working streams to ${OUTPUT_PATH}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
