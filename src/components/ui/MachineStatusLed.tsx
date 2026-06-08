import React from 'react';

interface MachineStatusLedProps {
  active: boolean;
  label: string;
}

export const MachineStatusLed: React.FC<MachineStatusLedProps> = ({ active, label }) => (
  <span
    role="status"
    aria-label={label}
    title={label}
    className={`relative inline-flex w-3.5 h-3.5 rounded-full shrink-0 ring-2 ring-black/40 ${
      active
        ? 'bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.95)]'
        : 'bg-red-500 mcm-led-blink shadow-[0_0_10px_rgba(239,68,68,0.85)]'
    }`}
  >
    <span
      className={`absolute top-[3px] left-[3px] w-1 h-1 rounded-full ${
        active ? 'bg-emerald-100/70' : 'bg-red-100/60'
      }`}
      aria-hidden
    />
  </span>
);
