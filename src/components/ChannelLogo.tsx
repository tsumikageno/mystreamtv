import React, { useState } from 'react';
import { getChannelBadgeHue, getChannelInitials } from '../lib/iptvData';

interface ChannelLogoProps {
  name: string;
  logoUrl: string | null;
  seed?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<ChannelLogoProps['size']>, string> = {
  sm: 'w-9 h-9 text-xs rounded-lg',
  md: 'w-14 h-14 text-base rounded-xl',
  lg: 'w-20 h-20 text-xl rounded-xl',
  xl: 'w-24 h-24 text-2xl rounded-2xl',
};

export const ChannelLogo: React.FC<ChannelLogoProps> = ({
  name,
  logoUrl,
  seed,
  size = 'md',
  className = '',
}) => {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const showImage = Boolean(logoUrl) && failedUrl !== logoUrl;
  const initials = getChannelInitials(name);
  const hue = getChannelBadgeHue(seed || name);

  return (
    <div
      className={`relative shrink-0 overflow-hidden flex items-center justify-center font-display font-bold tracking-tight select-none ${SIZE_CLASSES[size]} ${className}`}
      style={
        showImage
          ? {
              background:
                'radial-gradient(circle at 50% 40%, #3B4961 0%, #243044 72%, #1B2434 100%)',
              boxShadow: 'inset 0 0 0 1px rgba(248, 250, 252, 0.10)',
            }
          : {
              background: `linear-gradient(135deg, hsl(${hue}, 42%, 18%) 0%, hsl(${hue}, 38%, 12%) 100%)`,
              color: `hsl(${hue}, 82%, 78%)`,
              boxShadow: `inset 0 0 0 1px hsla(${hue}, 65%, 52%, 0.28)`,
            }
      }
      aria-hidden="true"
    >
      {showImage ? (
        <img
          src={logoUrl!}
          alt=""
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setFailedUrl(logoUrl)}
          className="w-full h-full object-contain p-1.5"
        />
      ) : (
        <span>{initials}</span>
      )}
    </div>
  );
};
