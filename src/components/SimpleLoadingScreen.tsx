import React from 'react';
import { useTranslation } from 'react-i18next';
import { GameShell } from './layout/GameShell';
import { McmLogo } from './branding/McmLogo';

interface SimpleLoadingScreenProps {
  message?: string;
}

/** Lightweight spinner — used before server selection (no flujo artwork). */
export const SimpleLoadingScreen: React.FC<SimpleLoadingScreenProps> = ({ message }) => {
  const { t } = useTranslation();

  return (
    <GameShell>
      <div className="min-h-screen flex flex-col items-center justify-center gap-8 px-4">
        <div className="relative">
          <McmLogo size={80} className="border border-cyan-500/30 shadow-[var(--shadow-neon-cyan)]" />
          <div
            className="absolute -inset-2 rounded-3xl border border-cyan-500/20 animate-spin"
            style={{ animationDuration: '3s' }}
          />
        </div>
        <div className="text-center">
          <h1 className="font-display text-xl font-bold text-white mb-2">{t('app.brand')}</h1>
          <p className="text-slate-400 text-sm">{message ?? t('app.loading.default')}</p>
        </div>
        <div className="flex gap-1">
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              className="w-2 h-2 rounded-full bg-cyan-400 animate-mcm-pulse-glow"
              style={{ animationDelay: `${i * 0.2}s` }}
            />
          ))}
        </div>
      </div>
    </GameShell>
  );
};
