import test from 'node:test';
import assert from 'node:assert/strict';
import { getDiscoveryCategories, isTalkPodcastChannel } from './discoveryCategories';
import type { PlayableChannel } from '../types/iptv';

function channel(overrides: Partial<PlayableChannel> = {}): PlayableChannel {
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

test('identifies likely talk and podcast channels from channel metadata', () => {
  assert.equal(isTalkPodcastChannel(channel({ name: 'The Daily Podcast' })), true);
  assert.equal(isTalkPodcastChannel(channel({ altNames: ['Evening Interview'] })), true);
  assert.equal(isTalkPodcastChannel(channel({ network: 'The Conversation Network' })), true);
});

test('avoids broad matches for generic radio, music, and live channel names', () => {
  assert.equal(isTalkPodcastChannel(channel({ name: 'Live Music Radio' })), false);
  assert.equal(isTalkPodcastChannel(channel({ name: 'General Entertainment TV' })), false);
});

test('shows the built-in category only when matching channels exist', () => {
  assert.deepEqual(getDiscoveryCategories([channel()]), []);
  assert.deepEqual(getDiscoveryCategories([channel({ name: 'Podcast Central' })]), [
    { id: 'talk-podcasts', name: 'Talk & Podcasts' },
  ]);
});
