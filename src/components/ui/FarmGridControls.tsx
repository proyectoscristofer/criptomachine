import React from 'react';
import { useTranslation } from 'react-i18next';
import type { FarmGridGap } from '../../hooks/useFarmGridLayout';

interface FarmGridControlsProps {
  columns: number;
  gap: FarmGridGap;
  canIncrease: boolean;
  canDecrease: boolean;
  onIncrease: () => void;
  onDecrease: () => void;
  onCycleGap: () => void;
}

const btnClass =
  'w-8 h-8 rounded-lg border border-white/15 bg-white/5 text-white font-bold text-lg leading-none hover:bg-cyan-500/20 hover:border-cyan-500/40 disabled:opacity-35 disabled:pointer-events-none transition-colors';

export const FarmGridControls: React.FC<FarmGridControlsProps> = ({
  columns,
  gap,
  canIncrease,
  canDecrease,
  onIncrease,
  onDecrease,
  onCycleGap,
}) => {
  const { t } = useTranslation();

  const gapLabels: Record<FarmGridGap, string> = {
    compact: t('farmGrid.gapCompact'),
    normal: t('farmGrid.gapNormal'),
    wide: t('farmGrid.gapWide'),
  };

  return (
    <div
      className="flex flex-nowrap items-center gap-1.5 sm:gap-2 rounded-lg sm:rounded-xl border border-white/10 bg-black/30 px-1.5 sm:px-2 py-1 sm:py-1.5 shrink-0"
      role="group"
      aria-label={t('farmGrid.ariaLabel')}
    >
      <span className="text-[10px] uppercase tracking-wider text-slate-500 px-1">{t('farmGrid.columns')}</span>
      <button
        type="button"
        className={btnClass}
        onClick={onDecrease}
        disabled={!canDecrease}
        aria-label={t('farmGrid.fewerColumns')}
      >
        −
      </button>
      <span className="min-w-[1.5rem] text-center text-xs font-mono text-cyan-300 tabular-nums">
        {columns}
      </span>
      <button
        type="button"
        className={btnClass}
        onClick={onIncrease}
        disabled={!canIncrease}
        aria-label={t('farmGrid.moreColumns')}
      >
        +
      </button>
      <button
        type="button"
        className="ml-1 px-2.5 py-1 rounded-lg border border-white/10 bg-white/5 text-[10px] font-semibold text-slate-300 hover:border-cyan-500/30 hover:text-cyan-200 transition-colors"
        onClick={onCycleGap}
        aria-label={t('farmGrid.changeGap')}
      >
        {gapLabels[gap]}
      </button>
    </div>
  );
};
