import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildProxiedStreamUrl,
  isProxyActiveForOptions,
  isValidProxyBaseUrl,
  normalizeProxyBaseUrl,
} from './streamProxy';

test('normalizeProxyBaseUrl trims whitespace and trailing slashes', () => {
  assert.equal(normalizeProxyBaseUrl('  https://my-proxy.workers.dev/// '), 'https://my-proxy.workers.dev');
  assert.equal(normalizeProxyBaseUrl('https://my-proxy.workers.dev'), 'https://my-proxy.workers.dev');
});

test('isValidProxyBaseUrl accepts http/https URLs and rejects invalid values', () => {
  assert.equal(isValidProxyBaseUrl('https://my-proxy.workers.dev'), true);
  assert.equal(isValidProxyBaseUrl('http://localhost:8787/'), true);
  assert.equal(isValidProxyBaseUrl(''), false);
  assert.equal(isValidProxyBaseUrl('my-proxy.workers.dev'), false);
  assert.equal(isValidProxyBaseUrl('ftp://example.com'), false);
});

test('buildProxiedStreamUrl leaves URL untouched when proxy is disabled or invalid', () => {
  const stream = { url: 'https://live.example.com/index.m3u8' };
  assert.equal(
    buildProxiedStreamUrl(stream, { enabled: false, baseUrl: 'https://my-proxy.workers.dev' }),
    stream.url
  );
  assert.equal(
    buildProxiedStreamUrl(stream, { enabled: true, baseUrl: 'not-a-url' }),
    stream.url
  );
  assert.equal(
    isProxyActiveForOptions({ enabled: true, baseUrl: 'https://my-proxy.workers.dev' }),
    true
  );
  assert.equal(isProxyActiveForOptions({ enabled: false, baseUrl: 'https://my-proxy.workers.dev' }), false);
});

test('buildProxiedStreamUrl wraps stream URL, strips trailing slash, and appends referer/ua', () => {
  const result = buildProxiedStreamUrl(
    {
      url: 'http://live.example.com/channel.m3u8?token=abc',
      referrer: 'https://broadcaster.example.com/',
      userAgent: 'CustomTV/1.0',
    },
    { enabled: true, baseUrl: 'https://my-proxy.workers.dev/' }
  );

  assert.equal(
    result,
    'https://my-proxy.workers.dev/?url=' +
      encodeURIComponent('http://live.example.com/channel.m3u8?token=abc') +
      '&referer=' +
      encodeURIComponent('https://broadcaster.example.com/') +
      '&ua=' +
      encodeURIComponent('CustomTV/1.0')
  );
});

test('buildProxiedStreamUrl omits empty referer and userAgent params', () => {
  const result = buildProxiedStreamUrl(
    {
      url: 'https://live.example.com/channel.m3u8',
      referrer: '   ',
      userAgent: null,
    },
    { enabled: true, baseUrl: 'https://my-proxy.workers.dev' }
  );

  assert.equal(
    result,
    `https://my-proxy.workers.dev/?url=${encodeURIComponent('https://live.example.com/channel.m3u8')}`
  );
});

test('buildProxiedStreamUrl prevents double-proxying URLs already using the proxy base URL', () => {
  const alreadyProxied =
    'https://my-proxy.workers.dev/?url=https%3A%2F%2Flive.example.com%2Fchannel.m3u8';
  assert.equal(
    buildProxiedStreamUrl(
      { url: alreadyProxied },
      { enabled: true, baseUrl: 'https://my-proxy.workers.dev/' }
    ),
    alreadyProxied
  );
});
