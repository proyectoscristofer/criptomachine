import React from 'react';
import { motion } from 'framer-motion';
import { Card } from './Card';

interface StatsProps {
  label: string;
  value: string | number;
  unit?: string;
  icon?: React.ReactNode;
  color?: 'cyan' | 'purple' | 'green' | 'pink';
  trend?: string;
}

const accents = {
  cyan: { bar: 'bg-cyan-500', text: 'text-cyan-400', glow: 'cyan' as const },
  purple: { bar: 'bg-purple-500', text: 'text-purple-400', glow: 'purple' as const },
  green: { bar: 'bg-emerald-500', text: 'text-emerald-400', glow: 'cyan' as const },
  pink: { bar: 'bg-pink-500', text: 'text-pink-400', glow: 'purple' as const },
};

function formatStatValue(value: string | number): string {
  if (typeof value === 'string') return value;
  if (Number.isInteger(value)) return String(value);
  return value.toFixed(2);
}

export const Stat: React.FC<StatsProps> = ({
  label,
  value,
  unit = '',
  icon,
  color = 'cyan',
  trend,
}) => {
  const a = accents[color];

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
      <Card glow={a.glow} className="relative overflow-hidden">
        <div className={`absolute top-0 left-0 right-0 h-0.5 ${a.bar} opacity-80`} />
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            <p className="text-slate-500 text-xs uppercase tracking-wider font-medium mb-2">
              {label}
            </p>
            <motion.div
              key={String(value)}
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              className={`font-display text-2xl md:text-3xl font-bold ${a.text}`}
            >
              {formatStatValue(value)}
              {unit && (
                <span className="text-sm font-sans font-normal text-slate-500 ml-1">{unit}</span>
              )}
            </motion.div>
            {trend && <p className="text-xs text-slate-500 mt-1">{trend}</p>}
          </div>
          {icon && (
            <div className="text-3xl opacity-80 shrink-0 p-2 rounded-xl bg-white/5">{icon}</div>
          )}
        </div>
      </Card>
    </motion.div>
  );
};
