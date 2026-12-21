import React from 'react';
import type { LoadProgress } from '../types/iptv';
import { BrandLogo } from './BrandLogo';

interface LoadingScreenProps {
  progress: LoadProgress;
}

export const LoadingScreen: React.FC<LoadingScreenProps> = ({ progress }) => {
  const percent = Math.max(4, Math.min(100, progress.percent));

  return (
    <div
      className="min-h-screen w-full bg-[#0B0F17] flex flex-col items-center justify-center px-6 text-center"
      role="status"
      aria-live="polite"
      aria-label="Loading MyStreamTV catalog"
    >
      <div className="w-full max-w-md flex flex-col items-center">
        <BrandLogo className="mb-8 scale-125" />

        <div className="w-full bg-[#111827] border border-[#1F2937] rounded-2xl p-6">
          <div className="flex items-center justify-between gap-4 mb-3">
            <p className="text-sm font-medium text-[#F8FAFC] truncate">{progress.label}</p>
            <span className="font-mono text-sm font-semibold text-[#22D3EE] tabular-nums shrink-0">
              {percent}%
            </span>
          </div>

          <div className="w-full h-2.5 bg-[#0B0F17] rounded-full overflow-hidden border border-[#1F2937]">
            <div
              className="h-full bg-[#06B6D4] rounded-full transition-[width] duration-300 ease-out"
              style={{ width: `${percent}%` }}
            />
          </div>

          <p className="mt-4 text-xs text-[#94A3B8]">
            Fetching live directory from iptv-org and indexing playable streams
          </p>
        </div>
      </div>
    </div>
  );
};
