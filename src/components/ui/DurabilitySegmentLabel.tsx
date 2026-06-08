import React from 'react';

const SEGMENT_COUNT = 7;

type Variant = 'green' | 'yellow' | 'red';

const fillClass: Record<Variant, string> = {
  green: 'bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.55)]',
  yellow: 'bg-amber-400 shadow-[0_0_6px_rgba(251,191,36,0.45)]',
  red: 'bg-red-500 shadow-[0_0_6px_rgba(239,68,68,0.45)]',
};

interface DurabilitySegmentLabelProps {
  value: number;
  max: number;
  label: string;
  variant?: Variant;
}

export const DurabilitySegmentLabel: React.FC<DurabilitySegmentLabelProps> = ({
  value,
  max,
  label,
  variant = 'green',
}) => {
  const pct = Math.min(100, Math.max(0, (value / max) * 100));
  const filled = Math.min(
    SEGMENT_COUNT,
    Math.max(0, Math.ceil((value / max) * SEGMENT_COUNT))
  );

  return (
    <div
      className="flex items-center gap-1.5 px-2 py-1 rounded-full bg-black/50 backdrop-blur-sm border border-white/10"
      role="meter"
      aria-valuenow={Math.round(pct)}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={`${label} ${Math.round(pct)}%`}
    >
      <span className="text-[8px] uppercase tracking-wider text-slate-400 shrink-0">{label}</span>
      <div className="flex items-center gap-0.5" aria-hidden>
        {Array.from({ length: SEGMENT_COUNT }, (_, i) => (
          <span
            key={i}
            className={`w-2 h-2 rounded-[2px] transition-colors ${
              i < filled ? fillClass[variant] : 'bg-slate-700/70 border border-slate-600/40'
            }`}
          />
        ))}
      </div>
      <span className="text-[9px] font-mono font-medium text-slate-300 shrink-0">
        {Math.round(pct)}%
      </span>
    </div>
  );
};
