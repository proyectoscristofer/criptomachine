import React from 'react';
import { useTranslation } from 'react-i18next';

interface UiScaleControlsProps {
  scale: number;
  canIncrease: boolean;
  canDecrease: boolean;
  onIncrease: () => void;
  onDecrease: () => void;
}

const btnClass =
  'w-8 h-8 sm:w-9 sm:h-9 rounded-lg border border-white/15 bg-white/5 text-white font-bold text-lg leading-none hover:bg-cyan-500/20 hover:border-cyan-500/40 disabled:opacity-35 disabled:pointer-events-none transition-colors';

export const UiScaleControls: React.FC<UiScaleControlsProps> = ({
  scale,
  canIncrease,
  canDecrease,
  onIncrease,
  onDecrease,
}) => {
  const { t } = useTranslation();

  return (
    <div
      className="flex items-center gap-0.5 shrink-0 rounded-xl border border-white/10 bg-black/30 p-0.5"
      role="group"
      aria-label={t('ui.scale.label')}
    >
      <button
        type="button"
        className={btnClass}
        onClick={onDecrease}
        disabled={!canDecrease}
        aria-label={t('ui.scale.decrease')}
      >
        −
      </button>
      <span className="min-w-[2.25rem] text-center text-[10px] font-mono text-slate-400 tabular-nums">
        {Math.round(scale * 100)}%
      </span>
      <button
        type="button"
        className={btnClass}
        onClick={onIncrease}
        disabled={!canIncrease}
        aria-label={t('ui.scale.increase')}
      >
        +
      </button>
    </div>
  );
};
