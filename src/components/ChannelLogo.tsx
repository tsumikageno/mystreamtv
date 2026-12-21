import React, { useState } from 'react';

interface ChannelLogoProps {
  name: string;
  logoUrl: string | null;
  seed?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<ChannelLogoProps['size']>, string> = {
  sm: 'w-9 h-9 rounded-lg',
  md: 'w-14 h-14 rounded-xl',
  lg: 'w-20 h-20 rounded-xl',
  xl: 'w-24 h-24 rounded-2xl',
};

export const ChannelLogo: React.FC<ChannelLogoProps> = ({
  logoUrl,
  size = 'md',
  className = '',
}) => {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const showImage = Boolean(logoUrl) && failedUrl !== logoUrl;

  return (
    <div
      className={`relative aspect-square shrink-0 overflow-hidden flex items-center justify-center select-none ${SIZE_CLASSES[size]} ${className}`}
      style={{
        background: showImage
          ? 'radial-gradient(circle at 50% 40%, #3A3A3A 0%, #242424 72%, #1A1A1A 100%)'
          : 'linear-gradient(135deg, rgba(6, 182, 212, 0.12) 0%, #171717 100%)',
        boxShadow: showImage
          ? 'inset 0 0 0 1px rgba(255, 255, 255, 0.08)'
          : 'inset 0 0 0 1px rgba(6, 182, 212, 0.2)',
      }}
      aria-hidden="true"
    >
      {showImage ? (
        <img
          src={logoUrl!}
          alt=""
          width={96}
          height={96}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setFailedUrl(logoUrl)}
          className="block w-full h-full object-contain p-1.5"
        />
      ) : (
        <svg
          viewBox="0 0 36 36"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="w-[58%] h-[58%]"
        >
          <rect
            x="2"
            y="5"
            width="32"
            height="22"
            rx="5.5"
            fill="#06B6D4"
            fillOpacity="0.14"
            stroke="#06B6D4"
            strokeWidth="2.4"
          />
          <path d="M15 11.2L24 16L15 20.8V11.2Z" fill="#22D3EE" />
          <path d="M12 31H24" stroke="#06B6D4" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M18 27V31" stroke="#06B6D4" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      )}
    </div>
  );
};
