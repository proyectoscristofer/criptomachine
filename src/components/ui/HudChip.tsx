import React from 'react';
import { motion } from 'framer-motion';
import { HudFrame, type HudFrameAccent } from './HudFrame';

interface HudChipProps {
  label: string;
  value: string | number;
  icon: React.ReactNode;
  accent?: HudFrameAccent;
  compact?: boolean;
  /** Solo icono + valor (móvil) */
  iconOnly?: boolean;
}

export const HudChip: React.FC<HudChipProps> = ({
  label,
  value,
  icon,
  accent = 'cyan',
  compact = false,
  iconOnly = false,
}) => {
  const valueClass =
    accent === 'cyan'
      ? 'text-cyan-400'
      : accent === 'purple'
        ? 'text-purple-400'
        : accent === 'amber'
          ? 'text-amber-400'
          : 'text-emerald-400';

  if (iconOnly) {
    return (
      <HudFrame
        variant="chip"
        accent={accent}
        className="mcm-hud-chip-icon relative shrink-0"
        surfaceClassName="flex items-center justify-center w-9 h-9"
        decor={false}
      >
        <span
          title={`${label}: ${value}${label === 'Balance' ? ' MCM' : ''}`}
          aria-label={`${label}: ${value}${label === 'Balance' ? ' MCM' : ''}`}
          className="flex items-center justify-center leading-none w-full h-full"
        >
          {icon}
        </span>
        <span
          className={`absolute -top-1 -right-1 min-w-[1.1rem] h-[1.1rem] px-0.5 rounded-full bg-[#0a0f1e] border border-white/15 flex items-center justify-center font-mono font-bold text-[9px] z-[1] ${valueClass}`}
        >
          {typeof value === 'number' && value > 99 ? '99+' : value}
        </span>
      </HudFrame>
    );
  }

  return (
    <HudFrame
      variant="chip"
      accent={accent}
      className="shrink-0 min-w-0"
      surfaceClassName={`flex items-center gap-2 ${compact ? 'px-2 py-1.5' : 'px-4 py-2.5 gap-3 min-w-[120px]'}`}
      decor={false}
    >
      <span className="shrink-0 flex items-center justify-center">{icon}</span>
      <div className="text-left min-w-0">
        <p
          className={`uppercase tracking-wider text-slate-500 font-medium font-mono ${
            compact ? 'text-[8px]' : 'text-[10px]'
          }`}
        >
          {label}
        </p>
        <motion.p
          key={String(value)}
          initial={{ scale: 1.15, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className={`font-mono font-bold truncate ${valueClass} ${
            compact ? 'text-xs sm:text-sm' : 'text-lg'
          }`}
        >
          {value}
        </motion.p>
      </div>
    </HudFrame>
  );
};
