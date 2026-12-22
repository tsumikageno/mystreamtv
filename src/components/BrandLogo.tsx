import React from 'react';

interface BrandLogoProps {
  compact?: boolean;
  iconOnly?: boolean;
  className?: string;
}

const TvMark: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg
    width={34}
    height={34}
    viewBox="0 0 36 36"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
    className={`shrink-0 ${className}`}
  >
    <rect x="2" y="5" width="32" height="22" rx="5.5" fill="#06B6D4" fillOpacity="0.14" stroke="#06B6D4" strokeWidth="2.4" />
    <path d="M15 11.2L24 16L15 20.8V11.2Z" fill="#22D3EE" />
    <path d="M12 31H24" stroke="#06B6D4" strokeWidth="2.4" strokeLinecap="round" />
    <path d="M18 27V31" stroke="#06B6D4" strokeWidth="2.4" strokeLinecap="round" />
  </svg>
);

export const BrandLogo: React.FC<BrandLogoProps> = ({
  compact = false,
  iconOnly = false,
  className = '',
}) => {
  if (iconOnly) {
    return <TvMark className={className} />;
  }

  if (compact) {
    return (
      <span className={`font-display text-base font-bold tracking-tight text-[#FFFFFF] leading-none whitespace-nowrap shrink-0 select-none ${className}`}>
        MyStream<span className="text-[#06B6D4]">TV</span>
      </span>
    );
  }

  return (
    <div className={`inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 select-none ${className}`}>
      <TvMark />
      <span className="font-display text-xl font-bold tracking-tight text-[#FFFFFF] leading-none">
        MyStream<span className="text-[#06B6D4]">TV</span>
      </span>
    </div>
  );
};
