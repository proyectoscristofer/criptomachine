import React from 'react';
import { useTranslation } from 'react-i18next';
import { getServerLoadTier } from '../../config/gameServers';

interface ServerLoadBarProps {
  loadPercent: number;
}

const TIER_CLASS: Record<ReturnType<typeof getServerLoadTier>, string> = {
  low: 'from-emerald-400 to-teal-500 shadow-[0_0_12px_rgba(52,211,153,0.45)]',
  medium: 'from-amber-400 to-orange-500 shadow-[0_0_12px_rgba(251,191,36,0.35)]',
  high: 'from-red-500 to-rose-600 shadow-[0_0_12px_rgba(248,113,113,0.4)]',
};

export const ServerLoadBar: React.FC<ServerLoadBarProps> = ({ loadPercent }) => {
  const { t } = useTranslation();
  const tier = getServerLoadTier(loadPercent);
  const clamped = Math.min(100, Math.max(0, loadPercent));

  return (
    <div className="mcm-server-load space-y-1.5">
      <div className="flex items-center justify-between text-[11px] sm:text-xs">
        <span className="text-slate-400">{t('gates.serverSelection.loadLabel')}</span>
        <span className="font-mono text-slate-200 tabular-nums">{clamped}%</span>
      </div>
      <div
        className="mcm-server-load-track h-2.5 rounded-full bg-slate-900/80 border border-white/10 overflow-hidden"
        role="progressbar"
        aria-valuenow={clamped}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={t(`gates.serverSelection.loadTier.${tier}`)}
      >
        <div
          className={`h-full rounded-full bg-gradient-to-r transition-all duration-700 ease-out ${TIER_CLASS[tier]}`}
          style={{ width: `${clamped}%` }}
        />
      </div>
      <p className={`text-[11px] sm:text-xs font-medium mcm-server-load-tier mcm-server-load-tier--${tier}`}>
        {t(`gates.serverSelection.loadTier.${tier}`)}
      </p>
    </div>
  );
};
