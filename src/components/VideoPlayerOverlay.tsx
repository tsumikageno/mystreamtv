import React, { useCallback, useEffect, useRef, useState } from 'react';
import Hls from 'hls.js';
import {
  AlertTriangle,
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Maximize2,
  Minimize2,
  Pause,
  PictureInPicture2,
  Play,
  RefreshCw,
  Shield,
  SkipForward,
  Star,
  ThumbsDown,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { PlayableChannel, PlaybackErrorInfo } from '../types/iptv';
import { classifyPlaybackError } from '../lib/iptvData';
import { buildProxiedStreamUrl, isProxyActiveForOptions } from '../lib/streamProxy';
import { ChannelLogo } from './ChannelLogo';
import { MyStreamFallback } from './MyStreamFallback';

interface VideoPlayerOverlayProps {
  channel: PlayableChannel;
  mode: 'full' | 'mini';
  autoPlay: boolean;
  captionsEnabled: boolean;
  autoAdvanceOnError: boolean;
  canAutoAdvanceNext: boolean;
  onAutoNextChannel: () => void;
  proxyEnabled: boolean;
  proxyBaseUrl: string;
  isFavorite: boolean;
  onPlaybackStateChange: (isPlaying: boolean) => void;
  canSwitchPrev: boolean;
  canSwitchNext: boolean;
  onToggleFavorite: (channelId: string) => void;
  isDismissed: boolean;
  onToggleDismissed: (channelId: string) => void;
  onPrevChannel: () => void;
  onNextChannel: () => void;
  onOpenProxySettings: () => void;
  onMinimize: () => void;
  onExpand: () => void;
  onClose: () => void;
}

export const VideoPlayerOverlay: React.FC<VideoPlayerOverlayProps> = ({
  channel,
  mode,
  autoPlay,
  captionsEnabled,
  autoAdvanceOnError,
  canAutoAdvanceNext,
  onAutoNextChannel,
  proxyEnabled,
  proxyBaseUrl,
  isFavorite,
  onPlaybackStateChange,
  canSwitchPrev,
  canSwitchNext,
  onToggleFavorite,
  isDismissed,
  onToggleDismissed,
  onPrevChannel,
  onNextChannel,
  onOpenProxySettings,
  onMinimize,
  onExpand,
  onClose,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const hlsRef = useRef<Hls | null>(null);
  const hideTimerRef = useRef<number | null>(null);
  const autoAdvanceInProgressRef = useRef(false);

  const [streamIndex, setStreamIndex] = useState(0);
  const [reloadNonce, setReloadNonce] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isBuffering, setIsBuffering] = useState(true);
  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolume] = useState(0.85);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isNativePip, setIsNativePip] = useState(false);
  const [controlsVisible, setControlsVisible] = useState(true);
  const [errorInfo, setErrorInfo] = useState<PlaybackErrorInfo | null>(null);
  const [autoAdvanceNotice, setAutoAdvanceNotice] = useState<string | null>(null);
  const [resolvedQuality, setResolvedQuality] = useState<string | null>(null);

  const isMini = mode === 'mini';
  const canUseNativePip =
    typeof document !== 'undefined' &&
    'pictureInPictureEnabled' in document &&
    Boolean(document.pictureInPictureEnabled);

  const activeStream = channel.streams[streamIndex] || channel.streams[0];
  const proxyActive = isProxyActiveForOptions({
    enabled: proxyEnabled,
    baseUrl: proxyBaseUrl,
  });
  const playbackUrl = activeStream
    ? buildProxiedStreamUrl(activeStream, {
        enabled: proxyEnabled,
        baseUrl: proxyBaseUrl,
      })
    : '';

  // Reset stream index when channel changes
  useEffect(() => {
    const wasAutoAdvancing = autoAdvanceInProgressRef.current;
    autoAdvanceInProgressRef.current = false;
    if (!wasAutoAdvancing) setAutoAdvanceNotice(null);
    setStreamIndex(0);
    setErrorInfo(null);
    setResolvedQuality(null);
    setControlsVisible(true);
  }, [channel.id]);

  // Keep video volume & mute synced
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    video.volume = volume;
    video.muted = isMuted;
  }, [volume, isMuted]);

  const scheduleHideControls = useCallback(() => {
    if (hideTimerRef.current) {
      window.clearTimeout(hideTimerRef.current);
    }
    setControlsVisible(true);
    hideTimerRef.current = window.setTimeout(() => {
      setControlsVisible(false);
    }, 3800);
  }, []);

  useEffect(() => {
    if (!isPlaying || errorInfo || isBuffering) {
      if (hideTimerRef.current) {
        window.clearTimeout(hideTimerRef.current);
      }
      setControlsVisible(true);
      return;
    }
    scheduleHideControls();
    return () => {
      if (hideTimerRef.current) {
        window.clearTimeout(hideTimerRef.current);
      }
    };
  }, [isPlaying, errorInfo, isBuffering, scheduleHideControls]);

  const handlePlaybackFailure = useCallback(
    (failure: PlaybackErrorInfo) => {
      setIsBuffering(false);
      setIsPlaying(false);
      onPlaybackStateChange(false);

      if (!autoAdvanceOnError) {
        setErrorInfo(failure);
        return;
      }

      // Exhaust alternate URLs for this channel before moving to another channel.
      if (streamIndex < channel.streams.length - 1) {
        setAutoAdvanceNotice('Stream unavailable — trying another feed…');
        setErrorInfo(null);
        setIsBuffering(true);
        setStreamIndex((current) => current + 1);
        return;
      }

      // Move forward only. The app supplies the next queue item without wrapping,
      // so each channel is attempted at most once during automatic fallback.
      if (canAutoAdvanceNext) {
        autoAdvanceInProgressRef.current = true;
        setAutoAdvanceNotice('Channel unavailable — trying next channel…');
        setErrorInfo(null);
        setIsBuffering(true);
        onAutoNextChannel();
        return;
      }

      setAutoAdvanceNotice(null);
      setErrorInfo(failure);
    },
    [autoAdvanceOnError, canAutoAdvanceNext, channel.streams.length, onAutoNextChannel, onPlaybackStateChange, streamIndex]
  );

  // Attach HLS.js or native HTML5 playback
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !activeStream) return;

    // Tear down prior HLS instance
    if (hlsRef.current) {
      hlsRef.current.destroy();
      hlsRef.current = null;
    }

    setErrorInfo(null);
    setIsBuffering(true);
    setResolvedQuality(activeStream.quality);

    const pageProtocol =
      typeof window !== 'undefined' ? window.location.protocol : 'https:';

    // Proactively report mixed-content error on HTTPS pages when effective URL is still HTTP
    if (pageProtocol === 'https:' && /^http:\/\//i.test(playbackUrl)) {
      handlePlaybackFailure(
        classifyPlaybackError({
          streamUrl: playbackUrl,
          pageProtocol,
        })
      );
      return;
    }

    const attemptPlay = () => {
      if (!autoPlay) {
        setIsBuffering(false);
        return;
      }
      const promise = video.play();
      if (promise && typeof promise.catch === 'function') {
        promise.catch(() => {
          // Autoplay was likely blocked by browser policy; user can click Play
          setIsPlaying(false);
          setIsBuffering(false);
        });
      }
    };

    let cancelled = false;
    const applyNativeCaptionPreference = () => {
      for (let index = 0; index < video.textTracks.length; index += 1) {
        video.textTracks[index].mode = captionsEnabled ? 'showing' : 'disabled';
      }
    };

    const handleNativeError = () => {
      if (cancelled) return;
      handlePlaybackFailure(
        classifyPlaybackError({
          streamUrl: playbackUrl,
          pageProtocol,
          errorType: 'networkError',
        })
      );
    };

    if (Hls.isSupported() && activeStream.isHls) {
      const hls = new Hls({
        enableWorker: true,
        lowLatencyMode: true,
        backBufferLength: 60,
        manifestLoadingTimeOut: 12000,
        levelLoadingTimeOut: 12000,
      });
      hlsRef.current = hls;
      hls.subtitleDisplay = captionsEnabled;

      hls.on(Hls.Events.MANIFEST_PARSED, (_event, data) => {
        if (cancelled) return;
        const bestLevel = data.levels?.[data.levels.length - 1];
        if (bestLevel?.height) {
          setResolvedQuality(`${bestLevel.height}p`);
        }
        attemptPlay();
      });

      hls.on(Hls.Events.ERROR, (_event, data) => {
        if (cancelled || !data.fatal) return;

        if (data.type === Hls.ErrorTypes.MEDIA_ERROR) {
          hls.recoverMediaError();
          return;
        }

        const httpStatus = data.response?.code;
        handlePlaybackFailure(
          classifyPlaybackError({
            streamUrl: playbackUrl,
            pageProtocol,
            errorType: data.type,
            errorDetails: data.details,
            httpStatus,
          })
        );
        hls.destroy();
        if (hlsRef.current === hls) {
          hlsRef.current = null;
        }
      });

      hls.loadSource(playbackUrl);
      hls.attachMedia(video);
    } else if (
      video.canPlayType('application/vnd.apple.mpegurl') ||
      !activeStream.isHls
    ) {
      video.src = playbackUrl;
      video.addEventListener('loadedmetadata', applyNativeCaptionPreference);
      video.addEventListener('error', handleNativeError);
      video.addEventListener('loadedmetadata', attemptPlay, { once: true });
    } else {
      handlePlaybackFailure(
        classifyPlaybackError({
          streamUrl: playbackUrl,
          pageProtocol,
          errorType: 'unsupported',
        })
      );
    }

    return () => {
      cancelled = true;
      video.removeEventListener('error', handleNativeError);
      video.removeEventListener('loadedmetadata', applyNativeCaptionPreference);
      video.textTracks && Array.from(video.textTracks).forEach((track) => {
        if (track.mode === 'showing') track.mode = 'disabled';
      });
      video.removeEventListener('loadedmetadata', attemptPlay);
      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }
      video.removeAttribute('src');
      video.load();
    };
  }, [activeStream, playbackUrl, autoPlay, captionsEnabled, reloadNonce, handlePlaybackFailure]);

  // Listen to browser fullscreen changes
  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const togglePlayPause = useCallback(() => {
    const video = videoRef.current;
    if (!video || errorInfo) return;
    if (video.paused) {
      video.play().catch(() => {
        setIsPlaying(false);
      });
    } else {
      video.pause();
    }
    scheduleHideControls();
  }, [errorInfo, scheduleHideControls]);

  const toggleMute = useCallback(() => {
    setIsMuted((prev) => !prev);
    scheduleHideControls();
  }, [scheduleHideControls]);

  const toggleFullscreen = useCallback(async () => {
    const el = containerRef.current;
    if (!el) return;
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else if (el.requestFullscreen) {
        await el.requestFullscreen();
      }
    } catch {
      // Fullscreen may be disallowed in some sandboxes
    }
    scheduleHideControls();
  }, [scheduleHideControls]);

  const tryNextStream = useCallback(() => {
    if (channel.streams.length <= 1) return;
    setStreamIndex((prev) => (prev + 1) % channel.streams.length);
  }, [channel.streams.length]);

  const handleExitFullView = useCallback(() => {
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
      return;
    }
    if (errorInfo) {
      onClose();
    } else {
      onMinimize();
    }
  }, [errorInfo, onClose, onMinimize]);

  const handleEnterNativePip = useCallback(async () => {
    const video = videoRef.current;
    if (!video || !canUseNativePip) return;
    try {
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture();
      } else {
        await video.requestPictureInPicture();
      }
    } catch {
      // Browser or iframe may block native OS PiP; stay in floating mini player
    }
  }, [canUseNativePip]);

  // Track native browser Picture-in-Picture state
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const onEnter = () => setIsNativePip(true);
    const onLeave = () => setIsNativePip(false);
    video.addEventListener('enterpictureinpicture', onEnter);
    video.addEventListener('leavepictureinpicture', onLeave);
    return () => {
      video.removeEventListener('enterpictureinpicture', onEnter);
      video.removeEventListener('leavepictureinpicture', onLeave);
    };
  }, []);

  // Clean up native PiP if player unmounts
  useEffect(() => {
    return () => {
      if (typeof document !== 'undefined' && document.pictureInPictureElement) {
        document.exitPictureInPicture().catch(() => {});
      }
    };
  }, []);

  // Keyboard shortcuts while full player is active (disabled in mini PiP so D-pad browsing works)
  useEffect(() => {
    if (isMini) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      const activeTag = (document.activeElement as HTMLElement | null)?.tagName?.toLowerCase();

      if (event.key === 'Escape') {
        event.preventDefault();
        handleExitFullView();
        return;
      }

      if ((event.key === 'p' || event.key === 'P') && activeTag !== 'input') {
        event.preventDefault();
        onMinimize();
        return;
      }

      if (event.key === 'PageUp' || (event.key === 'ArrowUp' && activeTag !== 'select')) {
        if (canSwitchPrev) {
          event.preventDefault();
          onPrevChannel();
        }
        return;
      }

      if (event.key === 'PageDown' || (event.key === 'ArrowDown' && activeTag !== 'select')) {
        if (canSwitchNext) {
          event.preventDefault();
          onNextChannel();
        }
        return;
      }

      if (event.key === ' ' && activeTag !== 'button' && activeTag !== 'select' && activeTag !== 'input') {
        event.preventDefault();
        togglePlayPause();
        return;
      }

      if ((event.key === 'm' || event.key === 'M') && activeTag !== 'input') {
        event.preventDefault();
        toggleMute();
        return;
      }

      if ((event.key === 'f' || event.key === 'F') && activeTag !== 'input') {
        event.preventDefault();
        void toggleFullscreen();
        return;
      }

      scheduleHideControls();
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    canSwitchNext,
    canSwitchPrev,
    handleExitFullView,
    isMini,
    onMinimize,
    onNextChannel,
    onPrevChannel,
    scheduleHideControls,
    toggleFullscreen,
    toggleMute,
    togglePlayPause,
  ]);

  const showControls = controlsVisible || !isPlaying || Boolean(errorInfo) || isBuffering;
  const hasMultipleStreams = channel.streams.length > 1;

  return (
    <div
      ref={containerRef}
      role={isMini ? 'region' : 'dialog'}
      aria-modal={isMini ? undefined : true}
      aria-label={
        isMini
          ? `Picture-in-Picture player: ${channel.name}`
          : `Playing ${channel.name}`
      }
      data-testid={isMini ? 'pip-mini-player' : 'video-player-overlay'}
      onMouseMove={isMini ? undefined : scheduleHideControls}
      onTouchStart={isMini ? undefined : scheduleHideControls}
      className={
        isMini
          ? 'fixed bottom-20 sm:bottom-4 right-4 z-40 w-[290px] sm:w-[344px] aspect-video rounded-2xl bg-[#111111] border border-[#262626] shadow-2xl overflow-hidden select-none group'
          : 'fixed inset-0 z-50 bg-black flex flex-col justify-between overflow-hidden select-none'
      }
    >
      {/* Persistent Video Element (never remounts when toggling full <-> mini PiP) */}
      <video
        ref={videoRef}
        playsInline
        controls={false}
        onClick={isMini ? onExpand : togglePlayPause}
        onPlay={() => {
          onPlaybackStateChange(true);
          setIsPlaying(true);
          setIsBuffering(false);
        }}
        onPause={() => {
          onPlaybackStateChange(false);
          setIsPlaying(false);
        }}
        onWaiting={() => {
          onPlaybackStateChange(false);
          setIsBuffering(true);
        }}
        onPlaying={() => {
          onPlaybackStateChange(true);
          setAutoAdvanceNotice(null);
          setIsBuffering(false);
          setIsPlaying(true);
          setErrorInfo(null);
        }}
        onCanPlay={() => setIsBuffering(false)}
        className="absolute inset-0 w-full h-full object-contain bg-black cursor-pointer"
      />

      {autoAdvanceNotice && isBuffering && !errorInfo && (
        <div
          role="status"
          aria-live="polite"
          className="absolute top-4 left-1/2 z-40 -translate-x-1/2 max-w-[calc(100%-2rem)] rounded-full border border-[#06B6D4]/35 bg-[#071B20]/95 px-4 py-2 text-center text-xs sm:text-sm font-medium text-[#A5F3FC] shadow-lg backdrop-blur-sm"
          data-testid="auto-advance-notice"
        >
          {autoAdvanceNotice}
        </div>
      )}

      {/* MINI PICTURE-IN-PICTURE OVERLAY */}
      {isMini && (
        <>
          {isBuffering && !errorInfo && (
            <MyStreamFallback variant="mini" status="buffering" channelName={channel.name} />
          )}

          {errorInfo && (
            <div className="absolute inset-0 z-20 bg-[#111111]/95 flex flex-col items-center justify-center p-3 text-center">
              <AlertTriangle className="w-5 h-5 text-amber-400 mb-1" aria-hidden="true" />
              <p className="text-xs font-semibold text-[#FFFFFF] line-clamp-1 mb-2">
                {errorInfo.title}
              </p>
              <div className="flex items-center gap-2">
                {hasMultipleStreams && (
                  <button
                    type="button"
                    onClick={tryNextStream}
                    className="px-2.5 py-1 rounded-lg bg-[#06B6D4] text-[#000000] text-[11px] font-semibold cursor-pointer"
                  >
                    Next Stream
                  </button>
                )}
                <button
                  type="button"
                  onClick={onExpand}
                  className="px-2.5 py-1 rounded-lg bg-[#1A1A1A] border border-[#262626] text-[#FFFFFF] text-[11px] font-medium cursor-pointer"
                >
                  Open
                </button>
              </div>
            </div>
          )}

          {/* Top bar of Mini Player */}
          <div className="relative z-30 flex items-center justify-between gap-2 px-2.5 py-2 bg-gradient-to-b from-black/90 via-black/60 to-transparent">
            <button
              type="button"
              onClick={onExpand}
              className="flex items-center gap-2 min-w-0 text-left cursor-pointer rounded-md focus-visible:ring-2 focus-visible:ring-cyan-400"
              aria-label={`Return to full player for ${channel.name}`}
              title="Expand to full player"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-[#22D3EE] shrink-0" aria-hidden="true" />
              <span className="text-xs font-semibold text-[#FFFFFF] truncate">
                {channel.name}
              </span>
            </button>

            <div className="flex items-center gap-1 shrink-0">
              {canUseNativePip && (
                <button
                  type="button"
                  onClick={() => void handleEnterNativePip()}
                  className={`h-10 w-10 rounded-xl inline-flex items-center justify-center transition-colors cursor-pointer focus-visible:ring-2 focus-visible:ring-cyan-400 ${
                    isNativePip
                      ? 'bg-[#06B6D4]/25 text-[#22D3EE]'
                      : 'bg-black/60 text-[#FFFFFF] hover:bg-[#1A1A1A]'
                  }`}
                  aria-label="Pop out browser Picture-in-Picture window"
                  title="Pop out browser PiP"
                >
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              )}
              <button
                type="button"
                onClick={onExpand}
                className="h-10 w-10 rounded-xl inline-flex items-center justify-center bg-black/60 text-[#FFFFFF] hover:bg-[#1A1A1A] transition-colors cursor-pointer focus-visible:ring-2 focus-visible:ring-cyan-400"
                aria-label="Expand player"
                title="Expand player"
              >
                <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={onClose}
                className="h-10 w-10 rounded-xl inline-flex items-center justify-center bg-black/60 text-[#A1A1AA] hover:text-[#FFFFFF] hover:bg-red-500/80 transition-colors cursor-pointer focus-visible:ring-2 focus-visible:ring-cyan-400"
                aria-label="Close Picture-in-Picture player"
                title="Close player"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Bottom bar of Mini Player */}
          <div className="absolute inset-x-0 bottom-0 z-30 flex items-center justify-between gap-2 px-2.5 py-2 bg-gradient-to-t from-black/90 via-black/55 to-transparent">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={togglePlayPause}
                disabled={Boolean(errorInfo)}
                className="h-10 w-10 rounded-xl inline-flex items-center justify-center bg-[#06B6D4] hover:bg-[#22D3EE] text-[#000000] transition-colors cursor-pointer disabled:opacity-40 focus-visible:ring-2 focus-visible:ring-cyan-400"
                aria-label={isPlaying ? 'Pause mini player' : 'Play mini player'}
              >
                {isPlaying ? (
                  <Pause className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                ) : (
                  <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                )}
              </button>
              <button
                type="button"
                onClick={toggleMute}
                className="h-10 w-10 rounded-xl inline-flex items-center justify-center bg-black/60 text-[#FFFFFF] hover:bg-[#1A1A1A] transition-colors cursor-pointer focus-visible:ring-2 focus-visible:ring-cyan-400"
                aria-label={isMuted || volume === 0 ? 'Unmute mini player' : 'Mute mini player'}
              >
                {isMuted || volume === 0 ? (
                  <VolumeX className="w-3.5 h-3.5 text-[#A1A1AA]" aria-hidden="true" />
                ) : (
                  <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                )}
              </button>
            </div>

            <button
              type="button"
              onClick={onExpand}
              className="min-h-10 px-3 rounded-xl bg-black/65 border border-[#262626] hover:border-[#06B6D4]/60 text-xs font-medium text-[#22D3EE] transition-colors cursor-pointer focus-visible:ring-2 focus-visible:ring-cyan-400"
            >
              Back to Player
            </button>
          </div>
        </>
      )}

      {/* FULL PLAYER OVERLAYS */}
      {!isMini && (
        <>

      {/* Buffering Indicator */}
      {isBuffering && !errorInfo && (
        <MyStreamFallback variant="player" status="buffering" channelName={channel.name} />
      )}

      {/* Graceful Error Overlay */}
      {errorInfo && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-[#000000]/92 backdrop-blur-sm p-6">
          <div className="w-full max-w-lg bg-[#111111] border border-[#262626] rounded-3xl p-7 sm:p-8 text-center flex flex-col items-center shadow-2xl">
            <div className="w-14 h-14 rounded-2xl bg-amber-500/12 border border-amber-500/30 flex items-center justify-center text-amber-400 mb-5">
              <AlertTriangle className="w-7 h-7" aria-hidden="true" />
            </div>

            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#FFFFFF] mb-2">
              {errorInfo.title}
            </h2>
            <p className="text-sm text-[#A1A1AA] leading-relaxed mb-2">{errorInfo.message}</p>
            <p className="text-xs text-[#A1A1AA]/80 leading-relaxed mb-6">{errorInfo.hint}</p>

            <div className="flex flex-wrap items-center justify-center gap-3">
              {hasMultipleStreams && (
                <button
                  type="button"
                  onClick={tryNextStream}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#06B6D4] hover:bg-[#22D3EE] text-[#000000] font-semibold text-sm transition-colors cursor-pointer"
                >
                  <SkipForward className="w-4 h-4" aria-hidden="true" />
                  Try Next Stream ({streamIndex + 1}/{channel.streams.length})
                </button>
              )}

              <button
                type="button"
                onClick={() => setReloadNonce((n) => n + 1)}
                className={`inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
                  hasMultipleStreams
                    ? 'bg-[#1A1A1A] border border-[#262626] text-[#FFFFFF] hover:bg-[#262626]'
                    : 'bg-[#06B6D4] hover:bg-[#22D3EE] text-[#000000]'
                }`}
              >
                <RefreshCw className="w-4 h-4" aria-hidden="true" />
                Retry Stream
              </button>

              {canSwitchNext && (
                <button
                  type="button"
                  onClick={onNextChannel}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#1A1A1A] border border-[#262626] hover:bg-[#262626] text-[#FFFFFF] text-sm font-medium transition-colors cursor-pointer"
                >
                  <ChevronDown className="w-4 h-4" aria-hidden="true" />
                  Next Channel
                </button>
              )}

              {!proxyActive && (
                <button
                  type="button"
                  onClick={onOpenProxySettings}
                  data-testid="open-proxy-settings-btn"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#06B6D4]/15 border border-[#06B6D4]/40 hover:bg-[#06B6D4]/25 text-[#22D3EE] text-sm font-semibold transition-colors cursor-pointer"
                >
                  <Shield className="w-4 h-4" aria-hidden="true" />
                  Enable Worker Proxy
                </button>
              )}

              <button
                type="button"
                onClick={onClose}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#000000] border border-[#262626] hover:bg-[#1A1A1A] text-[#A1A1AA] hover:text-[#FFFFFF] text-sm font-medium transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                Back to Guide
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Top Overlay Header */}
      <div
        className={`relative z-30 p-4 sm:p-6 bg-gradient-to-b from-black/90 via-black/55 to-transparent transition-opacity duration-200 ${
          showControls ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3 sm:gap-4 min-w-0">
            <button
              type="button"
              onClick={handleExitFullView}
              className="h-11 w-11 rounded-xl bg-[#111111]/90 border border-[#262626] text-[#FFFFFF] hover:bg-[#1A1A1A] transition-colors cursor-pointer shrink-0 inline-flex items-center justify-center"
              aria-label={errorInfo ? 'Back to channels' : 'Back to guide in Picture-in-Picture'}
              title={errorInfo ? 'Back to guide' : 'Back to guide (keeps playing in PiP)'}
            >
              <ArrowLeft className="w-5 h-5" aria-hidden="true" />
            </button>

            <ChannelLogo
              name={channel.name}
              logoUrl={channel.logoUrl}
              seed={channel.id}
              size="md"
              className="hidden sm:flex"
            />

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2.5">
                <h2 className="font-display text-lg sm:text-2xl font-bold text-[#FFFFFF] truncate">
                  {channel.name}
                </h2>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#111111]/90 border border-[#262626] text-xs font-medium text-[#FFFFFF] whitespace-nowrap">
                  {channel.countryFlag ? `${channel.countryFlag} ` : ''}
                  {channel.countryName}
                </span>
              </div>
              <p className="mt-0.5 text-xs sm:text-sm text-[#A1A1AA] truncate">
                {channel.categoryNames.slice(0, 2).join(', ') || 'General'}
                {resolvedQuality ? ` · ${resolvedQuality}` : ''}
                {activeStream?.isHttps ? ' · HTTPS' : ' · HTTP'}
                {proxyActive ? ' · Proxied' : ''}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {hasMultipleStreams && (
              <div>
                <label htmlFor="stream-switcher" className="sr-only">
                  Select stream feed
                </label>
                <select
                  id="stream-switcher"
                  value={streamIndex}
                  onChange={(e) => setStreamIndex(Number(e.target.value))}
                  className="h-11 px-3 rounded-xl bg-[#111111]/90 border border-[#262626] text-xs sm:text-sm font-medium text-[#FFFFFF] cursor-pointer max-w-[180px]"
                >
                  {channel.streams.map((s, idx) => (
                    <option key={s.url} value={idx}>
                      Stream {idx + 1}
                      {s.quality ? ` · ${s.quality}` : ''}
                      {s.isHttps ? '' : ' (HTTP)'}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <button
              type="button"
              onClick={() => onToggleFavorite(channel.id)}
              aria-label={
                isFavorite
                  ? `Remove ${channel.name} from favorites`
                  : `Add ${channel.name} to favorites`
              }
              aria-pressed={isFavorite}
              className={`inline-flex items-center gap-2 h-11 px-3.5 rounded-xl border text-sm font-medium transition-colors cursor-pointer ${
                isFavorite
                  ? 'bg-[#06B6D4]/20 border-[#06B6D4]/50 text-[#22D3EE]'
                  : 'bg-[#111111]/90 border-[#262626] text-[#FFFFFF] hover:bg-[#1A1A1A]'
              }`}
            >
              <Star
                className={`w-4 h-4 ${isFavorite ? 'fill-current' : ''}`}
                aria-hidden="true"
              />
              <span className="hidden sm:inline">{isFavorite ? 'Favorited' : 'Favorite'}</span>
            </button>

            <button
              type="button"
              onClick={() => onToggleDismissed(channel.id)}
              aria-label={isDismissed ? `Restore ${channel.name} to recommendations` : `Not interested in ${channel.name}`}
              aria-pressed={isDismissed}
              title={isDismissed ? 'Restore recommendation' : 'Not interested'}
              className={`inline-flex items-center justify-center gap-2 h-11 px-3.5 rounded-xl border text-sm font-medium transition-colors cursor-pointer ${
                isDismissed
                  ? 'bg-rose-500/20 border-rose-400/50 text-rose-300'
                  : 'bg-[#111111]/90 border-[#262626] text-[#FFFFFF] hover:bg-[#1A1A1A]'
              }`}
            >
              <ThumbsDown className="w-4 h-4" aria-hidden="true" />
              <span className="hidden sm:inline">{isDismissed ? 'Dismissed' : 'Not interested'}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="h-11 w-11 rounded-xl bg-[#111111]/90 border border-[#262626] text-[#A1A1AA] hover:text-[#FFFFFF] hover:bg-[#1A1A1A] flex items-center justify-center transition-colors cursor-pointer shrink-0"
              aria-label="Close player"
              title="Stop and close player"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      {/* Bottom Controls Overlay */}
      <div
        className={`relative z-30 p-4 sm:p-6 bg-gradient-to-t from-black/92 via-black/60 to-transparent transition-opacity duration-200 ${
          showControls ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          {/* Left: Play/Pause, Prev/Next Channel, Volume */}
          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={togglePlayPause}
              disabled={Boolean(errorInfo)}
              className="w-12 h-12 rounded-xl bg-[#06B6D4] hover:bg-[#22D3EE] text-[#000000] flex items-center justify-center transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed shrink-0"
              aria-label={isPlaying ? 'Pause stream' : 'Play stream'}
            >
              {isPlaying ? (
                <Pause className="w-5 h-5 fill-current" aria-hidden="true" />
              ) : (
                <Play className="w-5 h-5 fill-current ml-0.5" aria-hidden="true" />
              )}
            </button>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={onPrevChannel}
                disabled={!canSwitchPrev}
                className="h-11 w-11 rounded-xl bg-[#111111]/90 border border-[#262626] text-[#FFFFFF] hover:bg-[#1A1A1A] transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed inline-flex items-center justify-center shrink-0"
                aria-label="Previous channel"
              >
                <ChevronUp className="w-5 h-5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={onNextChannel}
                disabled={!canSwitchNext}
                className="h-11 w-11 rounded-xl bg-[#111111]/90 border border-[#262626] text-[#FFFFFF] hover:bg-[#1A1A1A] transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed inline-flex items-center justify-center shrink-0"
                aria-label="Next channel"
              >
                <ChevronDown className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <div className="flex items-center gap-2 pl-1">
              <button
                type="button"
                onClick={toggleMute}
                className="h-11 w-11 rounded-xl bg-[#111111]/90 border border-[#262626] text-[#FFFFFF] hover:bg-[#1A1A1A] transition-colors cursor-pointer inline-flex items-center justify-center shrink-0"
                aria-label={isMuted || volume === 0 ? 'Unmute audio' : 'Mute audio'}
              >
                {isMuted || volume === 0 ? (
                  <VolumeX className="w-5 h-5 text-[#A1A1AA]" aria-hidden="true" />
                ) : (
                  <Volume2 className="w-5 h-5" aria-hidden="true" />
                )}
              </button>
              <label htmlFor="volume-slider" className="sr-only">
                Volume
              </label>
              <input
                id="volume-slider"
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={isMuted ? 0 : volume}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setVolume(val);
                  if (val > 0 && isMuted) setIsMuted(false);
                }}
                className="volume-slider w-20 sm:w-28"
              />
            </div>
          </div>

          {/* Right: Live indicator, shortcut hint, PiP, Fullscreen */}
          <div className="flex items-center gap-2.5 sm:gap-3">
            {isPlaying && !errorInfo && (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wider text-[#FFFFFF] uppercase">
                <span className="w-2 h-2 rounded-full bg-[#22D3EE]" aria-hidden="true" />
                Live
              </span>
            )}

            <span className="hidden xl:inline text-xs text-[#A1A1AA]">
              ↑/↓ Channels · Space Play · M Mute · P PiP · F Fullscreen · Esc Minimize
            </span>

            <button
              type="button"
              onClick={onMinimize}
              className="p-2.5 rounded-xl bg-[#111111]/90 border border-[#262626] text-[#FFFFFF] hover:bg-[#1A1A1A] hover:text-[#22D3EE] transition-colors cursor-pointer"
              aria-label="Picture-in-Picture"
              title="Minimize to Picture-in-Picture (P)"
            >
              <PictureInPicture2 className="w-5 h-5" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => void toggleFullscreen()}
              className="h-11 w-11 rounded-xl bg-[#111111]/90 border border-[#262626] text-[#FFFFFF] hover:bg-[#1A1A1A] transition-colors cursor-pointer inline-flex items-center justify-center shrink-0"
              aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
            >
              {isFullscreen ? (
                <Minimize2 className="w-5 h-5" aria-hidden="true" />
              ) : (
                <Maximize2 className="w-5 h-5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </div>
        </>
      )}
    </div>
  );
};
