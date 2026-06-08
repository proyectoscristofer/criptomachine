import React from 'react';

interface MachineIconProps {
  type: string;
  className?: string;
}

export const MachineIcon: React.FC<MachineIconProps> = ({ type, className = 'w-16 h-16' }) => {
  const isFusion = type.includes('Fusion');
  const isBeta = type.includes('Beta');

  const primary = isBeta ? '#a855f7' : '#fbbf24';
  const secondary = isFusion ? '#22d3ee' : isBeta ? '#ec4899' : '#f97316';

  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      className={className}
      aria-hidden
    >
      <defs>
        <linearGradient id={`mg-${type}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={primary} />
          <stop offset="100%" stopColor={secondary} />
        </linearGradient>
        <filter id={`glow-${type}`}>
          <feGaussianBlur stdDeviation="2" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      <rect x="8" y="20" width="48" height="32" rx="4" fill="rgba(15,23,42,0.9)" stroke={`url(#mg-${type})`} strokeWidth="1.5" />
      <rect x="14" y="26" width="12" height="8" rx="1" fill={`url(#mg-${type})`} opacity="0.8" filter={`url(#glow-${type})`} />
      <rect x="28" y="26" width="12" height="8" rx="1" fill={`url(#mg-${type})`} opacity="0.6" />
      <rect x="42" y="26" width="8" height="8" rx="1" fill={`url(#mg-${type})`} opacity="0.4" />
      <circle cx="20" cy="44" r="3" fill="#22d3ee" className="animate-mcm-pulse-glow" />
      <circle cx="32" cy="44" r="3" fill={isBeta ? '#a855f7' : '#fbbf24'} opacity="0.7" />
      <circle cx="44" cy="44" r="3" fill="#22d3ee" opacity="0.5" />
      <path d="M32 8 L36 20 L28 20 Z" fill={`url(#mg-${type})`} opacity="0.9" />
      {isFusion && (
        <path
          d="M48 12 L52 8 L56 12 L52 16 Z"
          fill="#22d3ee"
          opacity="0.9"
        />
      )}
    </svg>
  );
};
