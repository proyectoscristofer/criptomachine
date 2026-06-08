import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  getSavedLanguage,
  setLanguage,
  SUPPORTED_LANGUAGES,
  type AppLanguage,
} from '../../i18n/language';

export const LanguageSettingsPanel: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const { i18n, t } = useTranslation();
  const [active, setActive] = useState<AppLanguage>(
    () => getSavedLanguage() ?? (i18n.language as AppLanguage) ?? 'es'
  );

  const selectLanguage = (code: AppLanguage) => {
    setActive(code);
    void i18n.changeLanguage(code);
    setLanguage(code);
  };

  return (
    <div>
      <p className={`text-slate-500 mb-2 sm:mb-3 ${compact ? 'text-[10px]' : 'text-[11px]'}`}>
        {t('settings.language.hint')}
      </p>
      <div className={`grid grid-cols-2 ${compact ? 'gap-2' : 'gap-2.5'}`}>
        {SUPPORTED_LANGUAGES.map((opt, index) => {
          const selected = active === opt.code;
          const flagStyle = { '--flag-glow': opt.accentRgb } as React.CSSProperties;
          return (
            <button
              key={opt.code}
              type="button"
              onClick={() => selectLanguage(opt.code)}
              className={`rounded-xl border flex flex-col items-center text-center transition-all ${
                compact ? 'p-2 sm:p-2.5' : 'p-3'
              } ${
                selected
                  ? 'border-cyan-400/60 bg-cyan-500/15 shadow-[0_0_20px_rgba(34,211,238,0.18)]'
                  : 'border-white/10 bg-black/30 hover:border-white/25'
              }`}
              aria-pressed={selected}
            >
              <div
                className={`mcm-flag-stage mcm-flag-shimmer mcm-flag-scan mcm-settings-flag-stage ${
                  selected ? 'mcm-flag-stage--active' : ''
                }`}
                style={flagStyle}
              >
                {selected && <span className="mcm-flag-ring" aria-hidden />}
                <span
                  className="mcm-flag-glow-floor"
                  style={{ background: `rgba(${opt.accentRgb}, 0.55)` }}
                  aria-hidden
                />
                <img
                  src={opt.flagSrc}
                  alt=""
                  className={`mcm-flag-img animate-mcm-float ${
                    selected ? 'mcm-flag-img--active' : ''
                  }`}
                  style={{
                    animationDelay: `${index * 0.35}s`,
                    height: compact ? '2.25rem' : '3rem',
                  }}
                  draggable={false}
                />
              </div>
              <span className="font-display font-bold text-white text-xs">{opt.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
