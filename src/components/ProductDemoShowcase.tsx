import React, { useEffect, useRef, useState } from 'react';
import {
  AnimatePresence,
  motion,
  useReducedMotion,
} from 'framer-motion';
import {
  Check,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  Volume2,
  VolumeX,
  Tv,
  Globe,
  Film,
  Music,
  Trophy,
  Newspaper,
  ListPlus,
  Shield,
} from 'lucide-react';

/**
 * Drop a recording at `public/demo.mp4` (or `.webm`) and set this path to '/demo.mp4'
 * to display your real video clip inside the showcase frame with custom controls.
 */
export const DEFAULT_DEMO_VIDEO_URL: string | null = null;

interface ProductDemoShowcaseProps {
  demoVideoSrc?: string | null;
}

type SceneId = 'browse' | 'pip' | 'customize';

const SCENES: { id: SceneId; index: string; label: string; caption: string }[] = [
  {
    id: 'browse',
    index: '01',
    label: 'Browse',
    caption: 'D-pad and arrow keys glide smoothly across live channels',
  },
  {
    id: 'pip',
    index: '02',
    label: 'Mini Player',
    caption: 'Shrink any broadcast into a floating corner player while browsing',
  },
  {
    id: 'customize',
    index: '03',
    label: 'Customize',
    caption: 'Combine countries, custom M3U lists, and optional Worker proxy',
  },
];

const DEMO_CHANNELS = [
  { id: 'news', title: 'World News', country: 'US', category: 'News', icon: Newspaper },
  { id: 'sports', title: 'Match Day', country: 'GB', category: 'Sports', icon: Trophy },
  { id: 'movies', title: 'Cinema 24', country: 'PH', category: 'Movies', icon: Film },
  { id: 'music', title: 'Studio FM', country: 'JP', category: 'Music', icon: Music },
  { id: 'docs', title: 'Earth Live', country: 'CA', category: 'Documentary', icon: Globe },
  { id: 'general', title: 'Metro TV', country: 'PH', category: 'General', icon: Tv },
];

const SCENE_DURATION_MS = 5200;
const EASE_OUT: [number, number, number, number] = [0.16, 1, 0.3, 1];

export const ProductDemoShowcase: React.FC<ProductDemoShowcaseProps> = ({
  demoVideoSrc = DEFAULT_DEMO_VIDEO_URL,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const [activeScene, setActiveScene] = useState<SceneId>('browse');
  const [isPlaying, setIsPlaying] = useState(!prefersReducedMotion);
  const [mode, setMode] = useState<'interactive' | 'video'>(
    demoVideoSrc ? 'video' : 'interactive'
  );

  // Scene 1: moving TV focus ring
  const [focusedIndex, setFocusedIndex] = useState(0);

  // Scene 2: fullscreen <-> mini player morph
  const [isPip, setIsPip] = useState(false);

  // Scene 3: interactive toggles inside preview
  const [selectedCountries, setSelectedCountries] = useState<string[]>(['PH', 'US']);
  const [availableOnly, setAvailableOnly] = useState(true);
  const [proxyOn, setProxyOn] = useState(false);

  // Optional real video player controls
  const videoRef = useRef<HTMLVideoElement>(null);
  const [videoPlaying, setVideoPlaying] = useState(true);
  const [videoMuted, setVideoMuted] = useState(true);
  const [videoFailed, setVideoFailed] = useState(false);

  // Keep auto-cycle paused if user prefers reduced motion
  useEffect(() => {
    if (prefersReducedMotion) {
      setIsPlaying(false);
    }
  }, [prefersReducedMotion]);

  // Auto-advance scenes while playing interactive tour
  useEffect(() => {
    if (mode !== 'interactive' || !isPlaying || prefersReducedMotion) return;
    const timer = window.setTimeout(() => {
      setActiveScene((prev) => {
        const idx = SCENES.findIndex((s) => s.id === prev);
        return SCENES[(idx + 1) % SCENES.length].id;
      });
    }, SCENE_DURATION_MS);
    return () => window.clearTimeout(timer);
  }, [activeScene, isPlaying, mode, prefersReducedMotion]);

  // Sub-animation for Scene 1 (D-pad gliding across cards)
  useEffect(() => {
    if (mode !== 'interactive' || activeScene !== 'browse' || prefersReducedMotion || !isPlaying) {
      return;
    }
    const interval = window.setInterval(() => {
      setFocusedIndex((prev) => (prev + 1) % DEMO_CHANNELS.length);
    }, 1150);
    return () => window.clearInterval(interval);
  }, [activeScene, isPlaying, mode, prefersReducedMotion]);

  // Reset PiP state only when switching into the PiP scene
  useEffect(() => {
    if (activeScene === 'pip') {
      setIsPip(false);
    }
  }, [activeScene]);

  // Auto-shrink to PiP during auto-playing tour
  useEffect(() => {
    if (mode !== 'interactive' || activeScene !== 'pip' || prefersReducedMotion || !isPlaying) {
      return;
    }
    const timer = window.setTimeout(() => {
      setIsPip(true);
    }, 1450);
    return () => window.clearTimeout(timer);
  }, [activeScene, isPlaying, mode, prefersReducedMotion]);

  const currentScene = SCENES.find((s) => s.id === activeScene) ?? SCENES[0];
  const showVideo = Boolean(demoVideoSrc && !videoFailed && mode === 'video');

  const toggleCountry = (code: string) => {
    setSelectedCountries((prev) =>
      prev.includes(code)
        ? prev.length > 1
          ? prev.filter((c) => c !== code)
          : prev
        : [...prev, code]
    );
  };

  const toggleVideoPlay = () => {
    const el = videoRef.current;
    if (!el) return;
    if (el.paused) {
      void el.play();
      setVideoPlaying(true);
    } else {
      el.pause();
      setVideoPlaying(false);
    }
  };

  const toggleVideoMute = () => {
    const el = videoRef.current;
    if (!el) return;
    el.muted = !el.muted;
    setVideoMuted(el.muted);
  };

  const previewChannelCount =
    (availableOnly ? 1 : 3.2) * selectedCountries.length * 142 + (proxyOn ? 38 : 0);

  return (
    <div
      className="w-full flex flex-col gap-3"
      data-testid="product-demo-showcase"
    >
      {/* Top mode switcher only shown when a real video URL is configured */}
      {demoVideoSrc && !videoFailed && (
        <div className="flex items-center justify-end gap-1">
          <button
            type="button"
            onClick={() => setMode('video')}
            className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap focus-visible:ring-2 focus-visible:ring-cyan-400 ${
              mode === 'video'
                ? 'bg-[#06B6D4]/15 text-[#22D3EE]'
                : 'text-[#A1A1AA] hover:text-[#FFFFFF]'
            }`}
          >
            Video Clip
          </button>
          <button
            type="button"
            onClick={() => setMode('interactive')}
            className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap focus-visible:ring-2 focus-visible:ring-cyan-400 ${
              mode === 'interactive'
                ? 'bg-[#06B6D4]/15 text-[#22D3EE]'
                : 'text-[#A1A1AA] hover:text-[#FFFFFF]'
            }`}
          >
            Interactive Tour
          </button>
        </div>
      )}

      {/* Stage Frame */}
      <div className="relative aspect-[16/10] w-full rounded-2xl bg-[#080808] border border-[#262626] overflow-clip shadow-2xl shadow-black/60">
        {/* Subtle top cyan edge reflection */}
        <div
          className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-[#22D3EE]/50 to-transparent z-20"
          aria-hidden="true"
        />

        {showVideo ? (
          <div className="relative w-full h-full bg-[#000000]">
            <video
              ref={videoRef}
              src={demoVideoSrc!}
              poster="/og-image.jpg"
              autoPlay
              loop
              muted
              playsInline
              onError={() => {
                setVideoFailed(true);
                setMode('interactive');
              }}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-black/85 via-black/40 to-transparent flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[#FFFFFF]/90">
                MyStreamTV walkthrough
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={toggleVideoMute}
                  aria-label={videoMuted ? 'Unmute demo video' : 'Mute demo video'}
                  className="p-2 rounded-lg bg-[#111111]/85 border border-[#262626] text-[#FFFFFF] hover:border-[#06B6D4]/60 cursor-pointer focus-visible:ring-2 focus-visible:ring-cyan-400"
                >
                  {videoMuted ? (
                    <VolumeX className="w-3.5 h-3.5" aria-hidden="true" />
                  ) : (
                    <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={toggleVideoPlay}
                  aria-label={videoPlaying ? 'Pause demo video' : 'Play demo video'}
                  className="p-2 rounded-lg bg-[#111111]/85 border border-[#262626] text-[#FFFFFF] hover:border-[#06B6D4]/60 cursor-pointer focus-visible:ring-2 focus-visible:ring-cyan-400"
                >
                  {videoPlaying ? (
                    <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                  ) : (
                    <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="relative w-full h-full p-4 sm:p-5 flex flex-col">
            {/* Minimal chrome bar inside simulated viewport */}
            <div className="flex items-center justify-between gap-3 pb-3 mb-3 border-b border-[#1E1E1E] shrink-0">
              <div className="flex items-center gap-2 min-w-0">
                <Tv className="w-4 h-4 text-[#22D3EE] shrink-0" aria-hidden="true" />
                <span className="font-display text-xs font-semibold text-[#FFFFFF] truncate">
                  MyStreamTV
                </span>
                <span className="text-[11px] text-[#A1A1AA] hidden sm:inline">
                  · {currentScene.label}
                </span>
              </div>
              <span className="text-[11px] font-mono text-[#A1A1AA] tabular-nums shrink-0">
                {currentScene.index} / 03
              </span>
            </div>

            {/* Scene body */}
            <div className="relative flex-1 min-h-0">
              <AnimatePresence mode="wait">
                {activeScene === 'browse' && (
                  <motion.div
                    key="scene-browse"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.28, ease: EASE_OUT }}
                    className="h-full grid grid-cols-3 grid-rows-2 gap-2.5"
                  >
                    {DEMO_CHANNELS.map((ch, idx) => {
                      const Icon = ch.icon;
                      const isFocused = idx === focusedIndex;
                      return (
                        <button
                          key={ch.id}
                          type="button"
                          onClick={() => {
                            setFocusedIndex(idx);
                            setIsPlaying(false);
                          }}
                          className="relative rounded-xl bg-[#141414] border border-[#242424] p-2.5 sm:p-3 flex flex-col justify-between text-left cursor-pointer overflow-hidden focus-visible:ring-2 focus-visible:ring-cyan-400"
                        >
                          {isFocused && (
                            <motion.div
                              layoutId="demo-tv-focus"
                              transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                              className="pointer-events-none absolute inset-0 rounded-xl ring-2 ring-inset ring-[#22D3EE] bg-[#06B6D4]/8"
                              aria-hidden="true"
                            />
                          )}
                          <div className="relative flex items-center justify-between gap-2">
                            <div
                              className={`w-7 h-7 sm:w-8 sm:h-8 rounded-lg flex items-center justify-center transition-colors ${
                                isFocused
                                  ? 'bg-[#06B6D4]/20 text-[#22D3EE]'
                                  : 'bg-[#1D1D1D] text-[#A1A1AA]'
                              }`}
                            >
                              <Icon className="w-3.5 h-3.5 sm:w-4 sm:h-4" aria-hidden="true" />
                            </div>
                            <span className="text-[10px] font-mono text-[#A1A1AA]">
                              {ch.country}
                            </span>
                          </div>
                          <div className="relative mt-2 min-w-0">
                            <p className="font-display text-xs font-semibold text-[#FFFFFF] truncate">
                              {ch.title}
                            </p>
                            <p className="text-[10px] text-[#A1A1AA] truncate">
                              {ch.category} · HLS
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </motion.div>
                )}

                {activeScene === 'pip' && (
                  <motion.div
                    key="scene-pip"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.28, ease: EASE_OUT }}
                    className="relative h-full w-full"
                  >
                    {/* Underlying grid visible when shrunk to PiP */}
                    <div className="grid grid-cols-3 grid-rows-2 gap-2.5 h-full opacity-55">
                      {DEMO_CHANNELS.map((ch) => (
                        <div
                          key={ch.id}
                          className="rounded-xl bg-[#141414] border border-[#242424] p-2.5 flex flex-col justify-end"
                        >
                          <p className="text-[11px] font-medium text-[#FFFFFF]/70 truncate">
                            {ch.title}
                          </p>
                          <p className="text-[10px] text-[#A1A1AA]/70 truncate">{ch.category}</p>
                        </div>
                      ))}
                    </div>

                    {/* Morphing broadcast surface */}
                    <motion.div
                      animate={
                        isPip
                          ? { scale: 0.44, x: '27%', y: '27%' }
                          : { scale: 1, x: '0%', y: '0%' }
                      }
                      transition={{ type: 'spring', stiffness: 280, damping: 28 }}
                      style={{ transformOrigin: 'center center' }}
                      className="absolute inset-0 rounded-xl overflow-hidden border border-[#22D3EE]/50 bg-[#0A1014] shadow-2xl shadow-black/80"
                    >
                      {/* Broadcast gradient art */}
                      <div
                        className="absolute inset-0 bg-gradient-to-br from-[#0B2C36] via-[#07151A] to-[#050505]"
                        aria-hidden="true"
                      />
                      <motion.div
                        aria-hidden="true"
                        animate={
                          prefersReducedMotion
                            ? undefined
                            : { x: ['-12%', '12%', '-12%'], opacity: [0.35, 0.55, 0.35] }
                        }
                        transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut' }}
                        className="pointer-events-none absolute -top-10 left-1/4 w-48 h-48 rounded-full bg-[#06B6D4]/25 blur-3xl"
                      />
                      <div className="relative h-full p-4 flex flex-col justify-between">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-semibold text-[#FFFFFF]">
                            World News · Live
                          </span>
                          <span className="text-[10px] font-mono text-[#22D3EE]">
                            1080p · HTTPS
                          </span>
                        </div>
                        <div className="flex items-end justify-between gap-2">
                          <div className="min-w-0">
                            <p className="font-display text-base sm:text-lg font-bold text-[#FFFFFF] truncate">
                              Evening Broadcast
                            </p>
                            <p className="text-xs text-[#A1A1AA] truncate">
                              {isPip ? 'Playing in corner mini player' : 'Press P or Esc to minimize'}
                            </p>
                          </div>
                          {!isPip && (
                            <button
                              type="button"
                              data-testid="demo-pip-toggle"
                              onClick={() => {
                                setIsPlaying(false);
                                setIsPip(true);
                              }}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#111111]/90 border border-[#2E2E2E] hover:border-[#22D3EE]/60 text-[11px] font-medium text-[#FFFFFF] cursor-pointer whitespace-nowrap shrink-0 focus-visible:ring-2 focus-visible:ring-cyan-400"
                            >
                              <Minimize2 className="w-3 h-3 text-[#22D3EE]" aria-hidden="true" />
                              Shrink to PiP
                            </button>
                          )}
                        </div>
                      </div>
                    </motion.div>

                    {/* Expand button shown cleanly in bottom-left only when shrunk to PiP */}
                    {isPip && (
                      <button
                        type="button"
                        data-testid="demo-pip-toggle"
                        onClick={() => {
                          setIsPlaying(false);
                          setIsPip(false);
                        }}
                        className="absolute bottom-2.5 left-2.5 z-10 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#111111]/95 border border-[#2E2E2E] hover:border-[#22D3EE]/60 text-[11px] font-medium text-[#FFFFFF] cursor-pointer whitespace-nowrap focus-visible:ring-2 focus-visible:ring-cyan-400"
                      >
                        <Maximize2 className="w-3 h-3 text-[#22D3EE]" aria-hidden="true" />
                        Expand Player
                      </button>
                    )}
                  </motion.div>
                )}

                {activeScene === 'customize' && (
                  <motion.div
                    key="scene-customize"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.28, ease: EASE_OUT }}
                    className="h-full flex flex-col justify-between gap-2.5"
                  >
                    {/* Multi-country interactive selector */}
                    <div className="rounded-xl bg-[#141414] border border-[#242424] p-3 space-y-2">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-medium text-[#FFFFFF]">Regions</span>
                        <span className="font-mono text-[#22D3EE] tabular-nums">
                          {Math.round(previewChannelCount).toLocaleString()} channels
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {[
                          { code: 'PH', label: 'Philippines' },
                          { code: 'US', label: 'United States' },
                          { code: 'GB', label: 'United Kingdom' },
                        ].map((c) => {
                          const active = selectedCountries.includes(c.code);
                          return (
                            <button
                              key={c.code}
                              type="button"
                              onClick={() => {
                                setIsPlaying(false);
                                toggleCountry(c.code);
                              }}
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-medium border transition-colors cursor-pointer whitespace-nowrap focus-visible:ring-2 focus-visible:ring-cyan-400 ${
                                active
                                  ? 'bg-[#06B6D4]/15 border-[#06B6D4]/50 text-[#22D3EE]'
                                  : 'bg-[#1A1A1A] border-[#262626] text-[#A1A1AA] hover:text-[#FFFFFF]'
                              }`}
                            >
                              {active && <Check className="w-3 h-3" aria-hidden="true" />}
                              {c.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Interactive playback switches */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        role="switch"
                        aria-checked={availableOnly}
                        onClick={() => {
                          setIsPlaying(false);
                          setAvailableOnly((v) => !v);
                        }}
                        className="rounded-xl bg-[#141414] border border-[#242424] hover:border-[#343434] p-3 flex items-center justify-between gap-2 text-left cursor-pointer focus-visible:ring-2 focus-visible:ring-cyan-400"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-[#FFFFFF] truncate">
                            Available only
                          </p>
                          <p className="text-[10px] text-[#A1A1AA] truncate">Verified streams</p>
                        </div>
                        <span
                          className={`relative w-9 h-5 rounded-full transition-colors shrink-0 ${
                            availableOnly ? 'bg-[#06B6D4]' : 'bg-[#262626]'
                          }`}
                        >
                          <motion.span
                            animate={{ x: availableOnly ? 18 : 2 }}
                            transition={{ type: 'spring', stiffness: 500, damping: 32 }}
                            className="block w-4 h-4 rounded-full bg-[#FFFFFF] mt-0.5"
                          />
                        </span>
                      </button>

                      <button
                        type="button"
                        role="switch"
                        aria-checked={proxyOn}
                        onClick={() => {
                          setIsPlaying(false);
                          setProxyOn((v) => !v);
                        }}
                        className="rounded-xl bg-[#141414] border border-[#242424] hover:border-[#343434] p-3 flex items-center justify-between gap-2 text-left cursor-pointer focus-visible:ring-2 focus-visible:ring-cyan-400"
                      >
                        <div className="min-w-0 flex items-center gap-2">
                          <Shield className="w-3.5 h-3.5 text-[#22D3EE] shrink-0" aria-hidden="true" />
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-[#FFFFFF] truncate">
                              Worker Proxy
                            </p>
                            <p className="text-[10px] text-[#A1A1AA] truncate">
                              {proxyOn ? 'Proxied HLS' : 'Direct playback'}
                            </p>
                          </div>
                        </div>
                        <span
                          className={`relative w-9 h-5 rounded-full transition-colors shrink-0 ${
                            proxyOn ? 'bg-[#06B6D4]' : 'bg-[#262626]'
                          }`}
                        >
                          <motion.span
                            animate={{ x: proxyOn ? 18 : 2 }}
                            transition={{ type: 'spring', stiffness: 500, damping: 32 }}
                            className="block w-4 h-4 rounded-full bg-[#FFFFFF] mt-0.5"
                          />
                        </span>
                      </button>
                    </div>

                    {/* M3U import line */}
                    <div className="rounded-xl bg-[#141414] border border-[#242424] px-3 py-2 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <ListPlus className="w-3.5 h-3.5 text-[#22D3EE] shrink-0" aria-hidden="true" />
                        <span className="text-[11px] font-medium text-[#FFFFFF] truncate">
                          Custom M3U &amp; JSON Backup
                        </span>
                      </div>
                      <span className="text-[10px] text-[#A1A1AA] whitespace-nowrap shrink-0">
                        Import / Export
                      </span>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Bottom progress indicator inside frame */}
            <div className="pt-3 mt-2 border-t border-[#1E1E1E] flex items-center justify-between gap-3 shrink-0">
              <p className="text-[11px] text-[#A1A1AA] truncate">{currentScene.caption}</p>
              <div className="w-16 h-1 rounded-full bg-[#242424] overflow-hidden shrink-0">
                <motion.div
                  key={`${activeScene}-${isPlaying}`}
                  initial={{ scaleX: isPlaying ? 0 : 1 }}
                  animate={{ scaleX: 1 }}
                  transition={
                    isPlaying && !prefersReducedMotion
                      ? { duration: SCENE_DURATION_MS / 1000, ease: 'linear' }
                      : { duration: 0.2 }
                  }
                  style={{ transformOrigin: 'left center' }}
                  className="h-full w-full bg-[#22D3EE]"
                />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Scene selector & play/pause toolbar */}
      {!showVideo && (
        <div className="flex items-center justify-between gap-2">
          <div
            role="tablist"
            aria-label="Interactive product tour scenes"
            className="flex items-center gap-1 p-1 rounded-xl bg-[#111111] border border-[#262626] overflow-x-auto"
          >
            {SCENES.map((scene) => {
              const isActive = scene.id === activeScene;
              return (
                <button
                  key={scene.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  data-testid={`demo-tab-${scene.id}`}
                  onClick={() => setActiveScene(scene.id)}
                  className={`relative px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:ring-2 focus-visible:ring-cyan-400 ${
                    isActive ? 'text-[#22D3EE]' : 'text-[#A1A1AA] hover:text-[#FFFFFF]'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="demo-active-tab"
                      transition={{ type: 'spring', stiffness: 450, damping: 34 }}
                      className="absolute inset-0 rounded-lg bg-[#06B6D4]/15"
                      aria-hidden="true"
                    />
                  )}
                  <span className="relative z-10">{scene.label}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setIsPlaying((prev) => !prev)}
            aria-label={isPlaying ? 'Pause preview tour' : 'Play preview tour'}
            data-testid="demo-play-toggle"
            className="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl bg-[#111111] border border-[#262626] hover:border-[#06B6D4]/50 text-xs font-medium text-[#FFFFFF] transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:ring-2 focus-visible:ring-cyan-400"
          >
            {isPlaying ? (
              <>
                <Pause className="w-3.5 h-3.5 text-[#22D3EE]" aria-hidden="true" />
                Pause
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5 text-[#22D3EE] fill-current" aria-hidden="true" />
                Play
              </>
            )}
          </button>
        </div>
      )}
    </div>
  );
};
