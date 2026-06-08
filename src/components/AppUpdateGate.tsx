import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { GameShell } from './layout/GameShell';
import { Button } from './Button';
import {
  restartApp,
  runAppUpdateFlow,
  type AppUpdatePhase,
} from '../utils/appUpdate';

interface AppUpdateGateProps {
  children: React.ReactNode;
}

export const AppUpdateGate: React.FC<AppUpdateGateProps> = ({ children }) => {
  const { t } = useTranslation();
  const [phase, setPhase] = useState<AppUpdatePhase | 'boot'>('boot');
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    let cancelled = false;

    void runAppUpdateFlow((state) => {
      if (cancelled) return;
      setPhase(state.phase);
      setProgress(state.progress);
    });

    return () => {
      cancelled = true;
    };
  }, []);

  if (phase === 'ready') {
    return <>{children}</>;
  }

  const title =
    phase === 'checking'
      ? t('gates.update.checkingTitle')
      : phase === 'downloading'
        ? t('gates.update.downloadingTitle')
        : phase === 'complete'
          ? t('gates.update.completeTitle')
          : t('gates.update.bootTitle');

  const subtitle =
    phase === 'checking'
      ? t('gates.update.checkingSubtitle')
      : phase === 'downloading'
        ? t('gates.update.downloadingSubtitle')
        : phase === 'complete'
          ? t('gates.update.completeSubtitle')
          : t('gates.update.bootSubtitle');

  return (
    <GameShell>
      <div className="min-h-screen flex flex-col items-center justify-center gap-8 px-6 max-w-md mx-auto">
        <div className="relative">
          <div className="w-20 h-20 rounded-2xl mcm-glass flex items-center justify-center text-4xl border-cyan-500/30 shadow-[var(--shadow-neon-cyan)]">
            {phase === 'complete' ? '✓' : '⬇️'}
          </div>
          {phase !== 'complete' && (
            <div
              className="absolute -inset-2 rounded-3xl border border-cyan-500/20 animate-spin"
              style={{ animationDuration: '3s' }}
            />
          )}
        </div>

        <div className="text-center w-full">
          <h1 className="font-display text-xl font-bold text-white mb-2">{title}</h1>
          <p className="text-slate-400 text-sm">{subtitle}</p>
        </div>

        {phase === 'downloading' && (
          <div className="w-full space-y-2">
            <div className="h-2 rounded-full bg-white/10 overflow-hidden border border-white/5">
              <div
                className="h-full rounded-full bg-gradient-to-r from-cyan-500 to-purple-500 transition-[width] duration-150 ease-out"
                style={{ width: `${progress}%` }}
              />
            </div>
            <p className="text-center text-xs font-mono text-cyan-400/90">{progress}%</p>
          </div>
        )}

        {phase === 'checking' && (
          <div className="flex gap-1">
            {[0, 1, 2].map((i) => (
              <span
                key={i}
                className="w-2 h-2 rounded-full bg-cyan-400 animate-mcm-pulse-glow"
                style={{ animationDelay: `${i * 0.2}s` }}
              />
            ))}
          </div>
        )}

        {phase === 'complete' && (
          <Button fullWidth size="lg" variant="primary" onClick={restartApp}>
            {t('gates.update.restart')}
          </Button>
        )}
      </div>
    </GameShell>
  );
};
