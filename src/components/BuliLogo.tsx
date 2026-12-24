import React from 'react';

interface BuliLogoProps {
  className?: string;
}

export const BuliLogo: React.FC<BuliLogoProps> = ({ className = 'w-6 h-6' }) => {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      fill="none"
      className={className}
      aria-label="বুলি লোগো"
    >
      <defs>
        <linearGradient id="buliLogoTeal" x1="8" y1="6" x2="56" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#0F4C5C" />
          <stop offset="100%" stopColor="#0D9488" />
        </linearGradient>
        <linearGradient id="buliLogoOrange" x1="40" y1="8" x2="58" y2="26" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FB923C" />
          <stop offset="100%" stopColor="#EA580C" />
        </linearGradient>
      </defs>
      <path
        d="M12 16C12 10.4772 16.4772 6 22 6H44C51.732 6 58 12.268 58 20V34C58 41.732 51.732 48 44 48H26L14.8 56.4C13.15 57.6375 10.8 56.4602 10.8 54.3975V45.5C11.55 43.4 12 40.8 12 38V16Z"
        fill="url(#buliLogoTeal)"
      />
      <circle cx="48" cy="16" r="6" fill="url(#buliLogoOrange)" />
      <text
        x="32"
        y="37"
        textAnchor="middle"
        fill="#FFFFFF"
        fontSize="27"
        fontWeight="700"
        fontFamily="'Noto Sans Bengali', 'Hind Siliguri', sans-serif"
      >
        অ
      </text>
    </svg>
  );
};
