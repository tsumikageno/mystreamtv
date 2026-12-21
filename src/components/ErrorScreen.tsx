import React from 'react';
import { RefreshCw, WifiOff } from 'lucide-react';
import { BrandLogo } from './BrandLogo';

interface ErrorScreenProps {
  message: string;
  onRetry: () => void;
}

export const ErrorScreen: React.FC<ErrorScreenProps> = ({ message, onRetry }) => {
  return (
    <div className="min-h-screen w-full bg-[#000000] flex flex-col items-center justify-center px-6 text-center">
      <BrandLogo className="mb-8 scale-110" />
      <div className="w-full max-w-md bg-[#111111] border border-[#262626] rounded-2xl p-8 flex flex-col items-center">
        <div className="w-14 h-14 rounded-2xl bg-red-500/10 border border-red-500/25 flex items-center justify-center mb-5 text-red-400">
          <WifiOff className="w-7 h-7" aria-hidden="true" />
        </div>
        <h1 className="font-display text-2xl font-bold text-[#FFFFFF] mb-2">
          Could not load channel guide
        </h1>
        <p className="text-sm text-[#A1A1AA] leading-relaxed mb-6">{message}</p>
        <button
          type="button"
          onClick={onRetry}
          data-tv-focusable="true"
          className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#06B6D4] hover:bg-[#22D3EE] text-[#000000] font-semibold text-base transition-colors cursor-pointer whitespace-nowrap"
        >
          <RefreshCw className="w-5 h-5" aria-hidden="true" />
          Retry Connection
        </button>
      </div>
    </div>
  );
};
