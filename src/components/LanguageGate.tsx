import React, { useState, useSyncExternalStore } from 'react';
import { useTranslation } from 'react-i18next';
import { GameShell } from './layout/GameShell';
import { Button } from './Button';
import {
  confirmLanguageChoice,
  hasLanguageBeenChosen,
  setLanguage,
  subscribeLanguageReady,
  SUPPORTED_LANGUAGES,
  type AppLanguage,
} from '../i18n/language';

function readReady(): boolean {
  return hasLanguageBeenChosen();
}

function LanguagePicker() {
  const { i18n } = useTranslation();
  const [draft, setDraft] = useState<AppLanguage>(
    () => (i18n.language as AppLanguage) || 'es'
  );

  const handleContinue = () => {
    void i18n.changeLanguage(draft);
    setLanguage(draft);
    confirmLanguageChoice();
  };

  return (
    <GameShell>
      <div className="min-h-[100dvh] flex items-center justify-center p-4 sm:p-6 safe-area-inset">
        <div className="mcm-glass mcm-device-gate max-w-lg w-full rounded-2xl border border-cyan-500/25 p-5 sm:p-8 text-center">
          <p className="text-[10px] uppercase tracking-[0.2em] text-cyan-400/90 font-semibold mb-2">
            {i18n.t('app.brand')}
          </p>
          <h1 className="font-display text-xl sm:text-2xl font-bold text-white mb-2">
            {i18n.t('languageGate.title')}
          </h1>
          <p className="text-slate-400 text-sm leading-relaxed mb-5">
            {i18n.t('languageGate.body')}
          </p>

          <div className="grid grid-cols-2 gap-3 sm:gap-4 mb-5">
            {SUPPORTED_LANGUAGES.map((opt, index) => {
              const active = draft === opt.code;
              const flagStyle = { '--flag-glow': opt.accentRgb } as React.CSSProperties;
              return (
                <button
                  key={opt.code}
                  type="button"
                  onClick={() => {
                    setDraft(opt.code);
                    void i18n.changeLanguage(opt.code);
                  }}
                  className={`mcm-device-gate-card rounded-xl border p-4 sm:p-5 flex flex-col items-center text-center transition-all ${
                    active
                      ? 'border-cyan-400/60 bg-cyan-500/15 shadow-[0_0_24px_rgba(34,211,238,0.2)]'
                      : 'border-white/10 bg-black/30 hover:border-white/25'
                  }`}
                  aria-pressed={active}
                >
                  <div
                    className={`mcm-flag-stage mcm-flag-shimmer mcm-flag-scan ${
                      active ? 'mcm-flag-stage--active' : ''
                    }`}
                    style={flagStyle}
                  >
                    {active && <span className="mcm-flag-ring" aria-hidden />}
                    <span
                      className="mcm-flag-glow-floor"
                      style={{ background: `rgba(${opt.accentRgb}, 0.55)` }}
                      aria-hidden
                    />
                    {active && <span className="mcm-flag-sparkles" aria-hidden />}
                    <img
                      src={opt.flagSrc}
                      alt=""
                      className={`mcm-flag-img animate-mcm-float ${
                        active ? 'mcm-flag-img--active' : ''
                      }`}
                      style={{ animationDelay: `${index * 0.45}s` }}
                      draggable={false}
                    />
                  </div>
                  <span className="block font-display font-bold text-white text-sm sm:text-base">
                    {opt.label}
                  </span>
                </button>
              );
            })}
          </div>

          <Button fullWidth size="lg" onClick={handleContinue}>
            {i18n.t('languageGate.continue')}
          </Button>
        </div>
      </div>
    </GameShell>
  );
}

export const LanguageGate: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const ready = useSyncExternalStore(subscribeLanguageReady, readReady, () => true);

  if (!ready) {
    return <LanguagePicker />;
  }

  return <>{children}</>;
};
