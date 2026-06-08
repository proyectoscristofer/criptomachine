import React from 'react';
import { useTranslation } from 'react-i18next';
import { useFarmCardSize } from '../../hooks/useFarmCardSize';
import type { FarmCardSizeMode } from '../../config/farmCardSize';

const OPTIONS: { id: FarmCardSizeMode; labelKey: string; hintKey: string }[] = [
  { id: 'normal', labelKey: 'settings.graphics.farmCards.normal.label', hintKey: 'settings.graphics.farmCards.normal.hint' },
  { id: 'compact', labelKey: 'settings.graphics.farmCards.compact.label', hintKey: 'settings.graphics.farmCards.compact.hint' },
];

export const FarmCardSizeToggle: React.FC = () => {
  const { t } = useTranslation();
  const { mode, setMode } = useFarmCardSize();

  return (
    <div className="mcm-farm-card-size-toggle rounded-xl border border-white/10 bg-black/35 p-2">
      <p className="text-[10px] uppercase tracking-wider text-slate-500 mb-1.5">
        {t('settings.graphics.farmCards.label')}
      </p>
      <div className="flex rounded-md bg-black/40 border border-white/10 p-0.5 gap-0.5">
        {OPTIONS.map((opt) => (
          <button
            key={opt.id}
            type="button"
            onClick={() => setMode(opt.id)}
            className={`flex-1 rounded-md py-2 px-2 text-center transition-colors ${
              mode === opt.id
                ? 'bg-cyan-500/20 text-cyan-300'
                : 'text-slate-500 hover:text-slate-300'
            }`}
            aria-pressed={mode === opt.id}
            title={t(opt.hintKey)}
          >
            <span className="block text-xs font-semibold">{t(opt.labelKey)}</span>
            <span className="block text-[9px] text-slate-500 mt-0.5 leading-tight">
              {t(opt.hintKey)}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
};
