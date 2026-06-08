import React from 'react';
import { motion } from 'framer-motion';

interface ProgressBarProps {
  value: number;
  max?: number;
  label?: string;
  showValue?: boolean;
  variant?: 'green' | 'yellow' | 'red' | 'cyan';
}

const barColors = {
  green: 'from-emerald-400 to-cyan-400',
  yellow: 'from-amber-400 to-orange-500',
  red: 'from-red-500 to-pink-500',
  cyan: 'from-cyan-400 to-blue-500',
};

export const ProgressBar: React.FC<ProgressBarProps> = ({
  value,
  max = 100,
  label,
  showValue = true,
  variant = 'green',
}) => {
  const pct = Math.min(100, Math.max(0, (value / max) * 100));

  return (
    <div className="w-full">
      {(label || showValue) && (
        <div className="flex justify-between mb-1.5 text-xs">
          {label && <span className="text-slate-400">{label}</span>}
          {showValue && (
            <span className="font-mono font-medium text-slate-300">{Math.round(pct)}%</span>
          )}
        </div>
      )}
      <div className="h-2 rounded-full bg-slate-800/80 border border-slate-700/50 overflow-hidden">
        <motion.div
          className={`h-full rounded-full bg-gradient-to-r ${barColors[variant]}`}
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 0.6, ease: [0.25, 0.8, 0.25, 1] }}
        />
      </div>
    </div>
  );
};
