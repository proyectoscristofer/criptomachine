import React from 'react';
import { motion } from 'framer-motion';

interface HudChipProps {
  label: string;
  value: string | number;
  icon: React.ReactNode;
  accent?: 'cyan' | 'purple';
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
  const accentClass =
    accent === 'cyan'
      ? 'border-cyan-500/30 shadow-[0_0_20px_rgba(34,211,238,0.15)]'
      : 'border-purple-500/30 shadow-[0_0_20px_rgba(168,85,247,0.15)]';
  const valueClass = accent === 'cyan' ? 'text-cyan-400' : 'text-purple-400';

  if (iconOnly) {
    return (
      <div
        className={`mcm-hud-chip-icon relative mcm-glass rounded-xl border flex items-center justify-center w-9 h-9 shrink-0 ${accentClass}`}
        title={`${label}: ${value}${label === 'Balance' ? ' MCM' : ''}`}
        aria-label={`${label}: ${value}${label === 'Balance' ? ' MCM' : ''}`}
      >
        <span className="flex items-center justify-center leading-none">{icon}</span>
        <span
          className={`absolute -top-1 -right-1 min-w-[1.1rem] h-[1.1rem] px-0.5 rounded-full bg-[#0a0f1e] border border-white/15 flex items-center justify-center font-mono font-bold text-[9px] ${valueClass}`}
        >
          {typeof value === 'number' && value > 99 ? '99+' : value}
        </span>
      </div>
    );
  }

  return (
    <div
      className={`mcm-glass rounded-xl border flex items-center gap-2 ${accentClass} ${
        compact ? 'px-2 py-1.5 min-w-0' : 'px-4 py-2.5 min-w-[120px] gap-3'
      }`}
    >
      <span className={`shrink-0 flex items-center justify-center ${compact ? '' : ''}`}>
        {icon}
      </span>
      <div className="text-left min-w-0">
        <p
          className={`uppercase tracking-wider text-slate-500 font-medium ${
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
    </div>
  );
};
