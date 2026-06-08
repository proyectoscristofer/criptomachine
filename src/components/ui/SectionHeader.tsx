import React from 'react';

interface SectionHeaderProps {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
  /** Extra slot on the far right (e.g. Meta Bot widget) */
  trailing?: React.ReactNode;
}

export const SectionHeader: React.FC<SectionHeaderProps> = ({
  title,
  subtitle,
  action,
  trailing,
}) => (
  <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
    <div className="min-w-0">
      <h2 className="font-display text-xl md:text-2xl font-bold text-white tracking-tight">
        {title}
      </h2>
      {subtitle && <p className="text-slate-400 text-sm mt-1 max-w-xl">{subtitle}</p>}
    </div>
    {(action || trailing) && (
      <div className="flex flex-wrap items-end gap-3 flex-1 justify-end min-w-0">
        {action}
        {trailing}
      </div>
    )}
  </div>
);
