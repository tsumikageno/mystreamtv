import React from 'react';
import { Radio, Tv } from 'lucide-react';

export type MyStreamStatus = 'idle' | 'buffering' | 'live' | 'error';
type MyStreamFallbackVariant = 'splash' | 'player' | 'mini';

interface MyStreamFallbackProps {
  variant?: MyStreamFallbackVariant;
  status?: MyStreamStatus;
  progress?: number;
  message?: string;
  channelName?: string;
}

export const MyStreamFallback: React.FC<MyStreamFallbackProps> = ({
  variant = 'player',
  status = 'buffering',
  progress,
  message,
  channelName,
}) => {
  const percent = progress === undefined ? null : Math.max(0, Math.min(100, progress));
  const isSplash = variant === 'splash';
  const isMini = variant === 'mini';
  const label =
    message ??
    (status === 'error'
      ? 'Signal unavailable'
      : status === 'idle'
        ? 'Preparing broadcast'
        : isSplash
          ? 'Loading channel guide'
          : `Tuning ${channelName || 'channel'}...`);

  if (status === 'live') return null;

  if (isMini) {
    return (
      <div
        className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center bg-black/55"
        role="status"
        aria-live="polite"
        aria-label={label}
      >
        <div className="flex items-center gap-2 rounded-full border border-[#22D3EE]/20 bg-black/75 px-3 py-2">
          <span className="h-2 w-2 rounded-full bg-[#22D3EE] animate-pulse" aria-hidden="true" />
          <span className="text-[11px] font-medium text-white">{label}</span>
        </div>
      </div>
    );
  }

  if (!isSplash) {
    return (
      <div
        className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center gap-4 bg-black/45 px-6 text-center"
        role="status"
        aria-live="polite"
        aria-label={label}
      >
        <div className="relative flex h-16 w-16 items-center justify-center">
          <span className="absolute inset-0 rounded-full border border-[#22D3EE]/25 animate-ping motion-reduce:animate-none" />
          <span className="absolute inset-2 rounded-full border border-[#22D3EE]/40" />
          <Radio className="relative h-7 w-7 text-[#22D3EE]" aria-hidden="true" />
        </div>
        <div className="space-y-1">
          <p className="text-sm font-semibold text-white">{label}</p>
          <p className="text-xs text-white/45">Connecting to the broadcast stream</p>
        </div>
        <div className="h-1 w-40 overflow-hidden rounded-full bg-white/10">
          <div className="h-full w-2/5 rounded-full bg-[#22D3EE] stream-loading-sweep" />
        </div>
      </div>
    );
  }

  return (
    <div
      className="relative flex min-h-screen w-full items-center justify-center overflow-hidden bg-[#000000] px-6 text-center"
      role="status"
      aria-live="polite"
      aria-label="Loading MyStreamTV catalog"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-70"
        style={{
          backgroundImage:
            'radial-gradient(circle at 50% 48%, rgba(6,182,212,.13), transparent 48%), linear-gradient(rgba(34,211,238,.035) 1px, transparent 1px), linear-gradient(90deg, rgba(34,211,238,.035) 1px, transparent 1px)',
          backgroundSize: 'auto, 48px 48px, 48px 48px',
          maskImage: 'radial-gradient(ellipse at center, black 20%, transparent 78%)',
        }}
      />
      <div className="relative z-10 flex w-full max-w-md flex-col items-center">
        <div className="mb-7 flex items-center gap-3">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-[#22D3EE]/25 bg-[#06B6D4]/10 shadow-[0_0_40px_rgba(6,182,212,0.12)]">
            <Tv className="h-7 w-7 text-[#22D3EE]" aria-hidden="true" />
          </div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
            MyStream<span className="text-[#22D3EE]">TV</span>
          </h1>
        </div>
        <p className="mb-7 text-sm text-white/45">Live Web IPTV Player</p>
        <div className="w-full rounded-2xl border border-[#262626] bg-[#111111]/95 p-5 shadow-2xl shadow-cyan-950/10 sm:p-6">
          <div className="mb-3 flex items-center justify-between gap-4">
            <p className="truncate text-left text-sm font-medium text-white">{message ?? 'Initializing MyStreamTV...'}</p>
            {percent !== null && (
              <span className="shrink-0 font-mono text-sm font-semibold tabular-nums text-[#22D3EE]">
                {Math.round(percent)}%
              </span>
            )}
          </div>
          <div
            className="h-2 overflow-hidden rounded-full border border-[#262626] bg-black"
            role="progressbar"
            aria-label="Catalog loading progress"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={percent ?? undefined}
          >
            <div
              className={`h-full rounded-full bg-[#06B6D4] shadow-[0_0_12px_rgba(6,182,212,0.55)] ${percent === null ? 'w-2/5 stream-loading-sweep' : 'transition-[width] duration-300 ease-out'}`}
              style={percent === null ? undefined : { width: `${percent}%` }}
            />
          </div>
          <p className="mt-4 text-xs leading-relaxed text-[#A1A1AA]">
            Fetching the live directory and preparing playable streams.
          </p>
        </div>
      </div>
    </div>
  );
};

export const ChannelGridSkeleton: React.FC<{ count?: number }> = ({ count = 10 }) => (
  <div
    className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5"
    aria-hidden="true"
  >
    {Array.from({ length: count }, (_, index) => (
      <div key={index} className="overflow-hidden rounded-2xl border border-[#262626] bg-[#111111] p-4">
        <div className="mb-4 flex items-center gap-3">
          <div className="h-12 w-12 shrink-0 rounded-xl bg-[#1A1A1A] stream-skeleton" />
          <div className="min-w-0 flex-1 space-y-2">
            <div className="h-3 w-3/4 rounded bg-[#1A1A1A] stream-skeleton" />
            <div className="h-2.5 w-1/2 rounded bg-[#1A1A1A] stream-skeleton" />
          </div>
        </div>
        <div className="h-24 rounded-xl bg-[#1A1A1A] stream-skeleton" />
      </div>
    ))}
  </div>
);
