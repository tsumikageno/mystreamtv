import assert from 'node:assert/strict';
import test from 'node:test';
import { getDiscoveryCategories, isTalkPodcastChannel } from '../src/lib/discoveryCategories';
import type { PlayableChannel } from '../src/types/iptv';

function makeChannel(overrides: Partial<PlayableChannel> = {}): PlayableChannel {
  return {
    id: 'sample.us',
    name: 'Sample TV',
    altNames: [],
    countryCode: 'US',
    countryName: 'United States',
    countryFlag: '🇺🇸',
    languages: ['eng'],
    categories: ['general'],
    categoryNames: ['General'],
    logoUrl: null,
    streams: [],
    hasHttpsStream: true,
    website: null,
    network: null,
    ...overrides,
  };
}

test('matches likely podcast and talk formats from channel metadata', () => {
  assert.equal(isTalkPodcastChannel(makeChannel({ name: 'The Daily Podcast' })), true);
  assert.equal(isTalkPodcastChannel(makeChannel({ altNames: ['Evening Interview'] })), true);
  assert.equal(isTalkPodcastChannel(makeChannel({ network: 'The Conversation Network' })), true);
});

test('does not classify generic radio, music, or live channel names', () => {
  assert.equal(isTalkPodcastChannel(makeChannel({ name: 'Live Music Radio' })), false);
  assert.equal(isTalkPodcastChannel(makeChannel({ name: 'General Entertainment TV' })), false);
});

test('only exposes the discovery category when matching channels exist', () => {
  assert.deepEqual(getDiscoveryCategories([makeChannel()]), []);
  assert.deepEqual(getDiscoveryCategories([makeChannel({ name: 'Podcast Central' })]), [
    { id: 'talk-podcasts', name: 'Talk & Podcasts' },
  ]);
});
