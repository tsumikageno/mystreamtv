import React from 'react';
import { motion, MotionConfig } from 'framer-motion';
import {
  ArrowRight,
  ExternalLink,
  Gamepad2,
  Globe,
  ListPlus,
  PictureInPicture2,
  Play,
  Shield,
  SlidersHorizontal,
  Lock,
} from 'lucide-react';
import { BrandLogo } from '../BrandLogo';
import { ProductDemoShowcase } from '../ProductDemoShowcase';

interface AboutViewProps {
  totalChannels: number;
  totalCountries: number;
  onlineChannelCount: number;
  availabilityLoaded: boolean;
  onBrowseLive: () => void;
  onOpenCustomPlaylists: () => void;
  onOpenSettings: () => void;
}

const FEATURES = [
  {
    icon: Globe,
    title: 'Global Live Directory',
    description:
      'Browse thousands of free public broadcasts from iptv-org with instant search, country, language, and category filtering.',
  },
  {
    icon: PictureInPicture2,
    title: 'HLS & Picture-in-Picture',
    description:
      'Smooth .m3u8 streaming with Safari fallback, stream switching, and a floating corner mini player while you keep browsing.',
  },
  {
    icon: Gamepad2,
    title: 'TV Remote & D-Pad Ready',
    description:
      'Built for 10-foot viewing with high-contrast true-black surfaces, crisp cyan focus rings, and spatial arrow-key navigation.',
  },
  {
    icon: ListPlus,
    title: 'Bring Your Own M3U',
    description:
      'Import custom .m3u or .m3u8 playlists from a link or local file and toggle, refresh, or remove them anytime in Settings.',
  },
  {
    icon: Shield,
    title: 'Optional Worker Proxy',
    description:
      'Route blocked streams through your own Cloudflare Worker to bypass CORS and mixed-content restrictions with one toggle.',
  },
  {
    icon: Lock,
    title: 'Private & Local First',
    description:
      'No accounts, ads, or tracking. Favorites, watch history, imported playlists, and preferences stay right in your browser.',
  },
];

const QUICK_STEPS = [
  {
    step: '01',
    title: 'Pick a channel',
    description: 'Search by name, choose countries, or scroll categories in the pinned sidebar.',
  },
  {
    step: '02',
    title: 'Multitask with PiP',
    description: 'Press Back, P, or Escape while watching to shrink the broadcast into the corner.',
  },
  {
    step: '03',
    title: 'Customize your guide',
    description: 'Add your own M3U playlists, backups, or Cloudflare Worker proxy inside Settings.',
  },
];

const EASE_OUT: [number, number, number, number] = [0.16, 1, 0.3, 1];

export const AboutView: React.FC<AboutViewProps> = ({
  totalChannels,
  totalCountries,
  onlineChannelCount,
  availabilityLoaded,
  onBrowseLive,
  onOpenCustomPlaylists,
  onOpenSettings,
}) => {
  return (
    <MotionConfig reducedMotion="user">
      <div className="max-w-6xl space-y-10 pb-4">
        {/* Mini Landing Hero Split */}
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.38, ease: EASE_OUT }}
          className="relative overflow-clip rounded-3xl bg-[#111111] border border-[#262626] p-6 sm:p-8 lg:p-10"
        >
          <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-3xl" aria-hidden="true">
            <div className="absolute -top-28 -right-24 w-[28rem] h-[28rem] rounded-full bg-[#06B6D4]/10 blur-3xl" />
            <div className="absolute -bottom-32 -left-24 w-72 h-72 rounded-full bg-[#06B6D4]/5 blur-3xl" />
          </div>

          <div className="relative space-y-8">
            <div className="grid grid-cols-1 xl:grid-cols-[1.02fr_1fr] items-center gap-8 lg:gap-10">
              {/* Left Copy & CTAs */}
              <div className="space-y-6">
                <BrandLogo />

                <div className="max-w-xl space-y-3">
                  <h1 className="font-display text-3xl sm:text-5xl font-bold text-[#FFFFFF] tracking-tight leading-[1.08] text-balance">
                    Live TV worldwide, right in your browser.
                  </h1>
                  <p className="text-base sm:text-lg text-[#A1A1AA] leading-relaxed">
                    MyStreamTV is a fast, distraction-free IPTV player for desktops, phones, and
                    smart TV browsers—with zero sign-ups and built-in Picture-in-Picture.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={onBrowseLive}
                    data-tv-focusable="true"
                    className="inline-flex items-center gap-2.5 px-6 py-3.5 rounded-xl bg-[#06B6D4] hover:bg-[#22D3EE] text-[#000000] font-semibold text-sm sm:text-base transition-colors cursor-pointer whitespace-nowrap focus-visible:ring-2 focus-visible:ring-cyan-400"
                  >
                    <Play className="w-4 h-4 fill-current" aria-hidden="true" />
                    Browse Live TV
                  </button>

                  <button
                    type="button"
                    onClick={onOpenCustomPlaylists}
                    data-tv-focusable="true"
                    className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl bg-[#1A1A1A] border border-[#262626] hover:bg-[#262626] text-[#FFFFFF] font-medium text-sm sm:text-base transition-colors cursor-pointer whitespace-nowrap focus-visible:ring-2 focus-visible:ring-cyan-400"
                  >
                    <ListPlus className="w-4 h-4 text-[#22D3EE]" aria-hidden="true" />
                    Import M3U Playlist
                  </button>
                </div>
              </div>

              {/* Right Interactive Demo Showcase (swappable to public/demo.mp4) */}
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, delay: 0.08, ease: EASE_OUT }}
                className="w-full"
              >
                <ProductDemoShowcase />
              </motion.div>
            </div>

            {/* Live Stats Strip */}
            <div className="pt-6 border-t border-[#262626] flex flex-wrap items-baseline gap-x-10 gap-y-4">
              <div>
                <p className="font-display text-2xl sm:text-3xl font-bold text-[#FFFFFF] tabular-nums">
                  {totalChannels.toLocaleString()}
                </p>
                <p className="text-xs text-[#A1A1AA] mt-0.5">Playable channels</p>
              </div>
              <div>
                <p className="font-display text-2xl sm:text-3xl font-bold text-[#FFFFFF] tabular-nums">
                  {totalCountries.toLocaleString()}
                </p>
                <p className="text-xs text-[#A1A1AA] mt-0.5">Countries &amp; territories</p>
              </div>
              {availabilityLoaded && (
                <div>
                  <p className="font-display text-2xl sm:text-3xl font-bold text-[#22D3EE] tabular-nums">
                    {onlineChannelCount.toLocaleString()}
                  </p>
                  <p className="text-xs text-[#A1A1AA] mt-0.5">Verified online</p>
                </div>
              )}
              <div>
                <p className="font-display text-2xl sm:text-3xl font-bold text-[#FFFFFF]">Free</p>
                <p className="text-xs text-[#A1A1AA] mt-0.5">Open-source · MIT</p>
              </div>
            </div>
          </div>
        </motion.section>

        {/* Feature Grid */}
        <section aria-labelledby="about-features-heading" className="space-y-4">
          <div className="flex items-end justify-between gap-4">
            <h2
              id="about-features-heading"
              className="font-display text-xl sm:text-2xl font-bold text-[#FFFFFF]"
            >
              Built for effortless streaming
            </h2>
            <button
              type="button"
              onClick={onOpenSettings}
              data-tv-focusable="true"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#22D3EE] hover:text-[#67E8F9] cursor-pointer whitespace-nowrap rounded-lg focus-visible:ring-2 focus-visible:ring-cyan-400"
            >
              <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
              Settings &amp; shortcuts
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {FEATURES.map((feature, idx) => {
              const Icon = feature.icon;
              return (
                <motion.div
                  key={feature.title}
                  initial={{ opacity: 0, y: 12 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 'some' }}
                  transition={{ duration: 0.32, delay: idx * 0.04, ease: EASE_OUT }}
                  whileHover={{ y: -2 }}
                  className="bg-[#111111] border border-[#262626] hover:border-[#343434] rounded-2xl p-6 space-y-3 transition-colors"
                >
                  <div className="w-10 h-10 rounded-xl bg-[#06B6D4]/12 border border-[#06B6D4]/25 flex items-center justify-center text-[#22D3EE]">
                    <Icon className="w-5 h-5" aria-hidden={true} />
                  </div>
                  <h3 className="font-display text-base font-semibold text-[#FFFFFF]">
                    {feature.title}
                  </h3>
                  <p className="text-sm text-[#A1A1AA] leading-relaxed">
                    {feature.description}
                  </p>
                </motion.div>
              );
            })}
          </div>
        </section>

        {/* Quick Start Steps */}
        <motion.section
          aria-labelledby="about-steps-heading"
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 'some' }}
          transition={{ duration: 0.35, ease: EASE_OUT }}
          className="bg-[#111111] border border-[#262626] rounded-2xl p-6 sm:p-8 space-y-6"
        >
          <h2
            id="about-steps-heading"
            className="font-display text-xl font-bold text-[#FFFFFF]"
          >
            How it works
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {QUICK_STEPS.map((item) => (
              <div key={item.step} className="space-y-1.5">
                <span className="font-mono text-xs font-semibold text-[#22D3EE]">
                  {item.step}
                </span>
                <h3 className="font-display text-base font-semibold text-[#FFFFFF]">
                  {item.title}
                </h3>
                <p className="text-sm text-[#A1A1AA] leading-relaxed">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </motion.section>

        {/* Data Attribution & Disclaimer */}
        <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-[#262626] pt-6 text-sm text-[#A1A1AA]">
          <div className="space-y-1 max-w-2xl">
            <p className="font-medium text-[#FFFFFF]/90">
              Public Broadcast Guide · Data from{' '}
              <a
                href="https://github.com/iptv-org/api"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#22D3EE] hover:text-[#67E8F9] underline underline-offset-4 focus-visible:ring-2 focus-visible:ring-cyan-400 rounded"
              >
                iptv-org directory
              </a>
            </p>
            <p className="text-xs text-[#A1A1AA] leading-relaxed">
              MyStreamTV does not host, upload, or control any video streams. Availability and
              regional access depend on each broadcaster. Licensed under MIT.
            </p>
          </div>

          <a
            href="https://mystreamtv.vercel.app/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-xs font-mono text-[#A1A1AA] hover:text-[#FFFFFF] whitespace-nowrap shrink-0 focus-visible:ring-2 focus-visible:ring-cyan-400 rounded"
          >
            mystreamtv.vercel.app
            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
          </a>
        </section>

        {/* Bottom CTA Shortcut */}
        <div className="flex items-center justify-end">
          <button
            type="button"
            onClick={onBrowseLive}
            data-tv-focusable="true"
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#22D3EE] hover:text-[#67E8F9] cursor-pointer rounded-lg focus-visible:ring-2 focus-visible:ring-cyan-400"
          >
            Start watching channels
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </MotionConfig>
  );
};
