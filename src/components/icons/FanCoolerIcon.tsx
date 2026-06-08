import React from 'react';

interface FanCoolerIconProps {
  className?: string;
}

export const FanCoolerIcon: React.FC<FanCoolerIconProps> = ({
  className = 'w-5 h-5',
}) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    className={className}
    aria-hidden
  >
    <rect
      x="4"
      y="5"
      width="16"
      height="14"
      rx="2"
      stroke="currentColor"
      strokeWidth="1.5"
    />
    <rect x="6" y="7" width="1.5" height="10" rx="0.5" fill="currentColor" opacity="0.35" />
    <rect x="9" y="7" width="1.5" height="10" rx="0.5" fill="currentColor" opacity="0.35" />
    <rect x="13.5" y="7" width="1.5" height="10" rx="0.5" fill="currentColor" opacity="0.35" />
    <rect x="16.5" y="7" width="1.5" height="10" rx="0.5" fill="currentColor" opacity="0.35" />
    <circle cx="12" cy="12" r="4.25" stroke="currentColor" strokeWidth="1.2" />
    <circle cx="12" cy="12" r="1.1" fill="currentColor" />
    <path
      d="M12 8.2c1.4 0 2.2 1.6 1.4 2.7l-2.4 3.5c-.5.7-1.6.7-2.1 0C8.1 13.3 8.9 11.7 10.3 11.7H12v-3.5z"
      fill="currentColor"
      opacity="0.9"
    />
    <path
      d="M15.8 12c0 1.4-1.6 2.2-2.7 1.4l-3.5-2.4c-.7-.5-.7-1.6 0-2.1.7-.5 2.3.3 2.3 1.7V12h3.9z"
      fill="currentColor"
      opacity="0.75"
    />
    <path
      d="M12 15.8c-1.4 0-2.2-1.6-1.4-2.7l2.4-3.5c.5-.7 1.6-.7 2.1 0 .7.5-.1 2.1-1.5 2.1H12v3.1z"
      fill="currentColor"
      opacity="0.75"
    />
    <path
      d="M8.2 12c0-1.4 1.6-2.2 2.7-1.4l3.5 2.4c.7.5.7 1.6 0 2.1-.7.5-2.3-.3-2.3-1.7V12H8.2z"
      fill="currentColor"
      opacity="0.9"
    />
  </svg>
);

export const farmTabIcon = <FanCoolerIcon className="w-5 h-5 shrink-0" />;

export const farmTutorialIcon = (
  <FanCoolerIcon className="w-12 h-12 text-cyan-400 shrink-0" />
);
