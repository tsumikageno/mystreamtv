import type { PlayableChannel, RawCategory } from '../types/iptv';

export const TALK_PODCASTS_CATEGORY_ID = 'talk-podcasts';

export const TALK_PODCASTS_CATEGORY: RawCategory = {
  id: TALK_PODCASTS_CATEGORY_ID,
  name: 'Talk & Podcasts',
};

// Intentionally conservative: metadata keywords are clues, not proof of a channel's format.
// Avoid generic terms such as "radio", "live", or "music" that would create noisy matches.
const TALK_PODCAST_PATTERN =
  /\b(?:podcasts?|talk\s*(?:shows?|tv)|interviews?|conversations?|discussions?|debates?|round\s*tables?|panel\s*discussions?|chat\s*shows?|late\s*night|morning\s*shows?|breakfast\s*shows?)\b/i;

export function isTalkPodcastChannel(channel: PlayableChannel): boolean {
  const metadata = [channel.name, ...channel.altNames, channel.network ?? ''];
  return metadata.some((value) => TALK_PODCAST_PATTERN.test(value));
}

export function getDiscoveryCategories(channels: PlayableChannel[]): RawCategory[] {
  return channels.some(isTalkPodcastChannel) ? [TALK_PODCASTS_CATEGORY] : [];
}
