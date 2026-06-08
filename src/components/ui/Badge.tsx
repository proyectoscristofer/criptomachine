import React from 'react';

type BadgeVariant = 'cyan' | 'purple' | 'green' | 'amber' | 'red' | 'neutral';

interface BadgeProps {
  children: React.ReactNode;
  variant?: BadgeVariant;
  className?: string;
}

const variants: Record<BadgeVariant, string> = {
  cyan: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/40',
  purple: 'bg-purple-500/15 text-purple-300 border-purple-500/40',
  green: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40',
  amber: 'bg-amber-500/15 text-amber-300 border-amber-500/40',
  red: 'bg-red-500/15 text-red-300 border-red-500/40',
  neutral: 'bg-white/5 text-slate-400 border-white/10',
};

export const Badge: React.FC<BadgeProps> = ({
  children,
  variant = 'cyan',
  className = '',
}) => (
  <span
    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold uppercase tracking-wide border ${variants[variant]} ${className}`}
  >
    {children}
  </span>
);
