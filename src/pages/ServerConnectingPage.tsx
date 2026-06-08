import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { GameShell } from '../components/layout/GameShell';
import { McmLogoRadiant } from '../components/branding/McmLogoRadiant';
import { useGameServer } from '../context/GameServerContext';

export const ServerConnectingPage: React.FC = () => {
  const { t } = useTranslation();
  const { connectingServer, connectDurationMs } = useGameServer();
  const [progress, setProgress] = useState(0);

  const serverName = connectingServer
    ? t(`gates.serverSelection.servers.${connectingServer}.name`)
    : '';

  useEffect(() => {
    if (!connectingServer || connectDurationMs <= 0) return;

    const startedAt = performance.now();
    let frameId = 0;

    const tick = (now: number) => {
      const elapsed = now - startedAt;
      const next = Math.min(100, (elapsed / connectDurationMs) * 100);
      setProgress(next);
      if (elapsed < connectDurationMs) {
        frameId = requestAnimationFrame(tick);
      }
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [connectingServer, connectDurationMs]);

  return (
    <GameShell lockViewport>
      <div className="h-dvh max-h-dvh flex flex-col items-center justify-center px-6 py-8">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-md text-center"
        >
          <McmLogoRadiant size={72} className="mx-auto mb-6" />

          <p className="text-xs uppercase tracking-[0.25em] text-cyan-400/90 mb-2">
            {t('gates.serverConnecting.step')}
          </p>
          <h1 className="font-display text-xl sm:text-2xl font-bold text-white mb-2">
            {t('gates.serverConnecting.title', { server: serverName })}
          </h1>
          <p className="text-sm text-slate-400 mb-8">{t('gates.serverConnecting.subtitle')}</p>

          <div className="mcm-server-connect-bar-wrap">
            <div className="flex items-center justify-between text-[11px] sm:text-xs mb-2">
              <span className="text-slate-400">{t('gates.serverConnecting.progressLabel')}</span>
              <span className="font-mono text-cyan-300 tabular-nums">{Math.round(progress)}%</span>
            </div>
            <div
              className="mcm-server-connect-bar-track"
              role="progressbar"
              aria-valuenow={Math.round(progress)}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={t('gates.serverConnecting.progressLabel')}
            >
              <motion.div
                className="mcm-server-connect-bar-fill"
                initial={{ width: '0%' }}
                animate={{ width: `${progress}%` }}
                transition={{ ease: 'linear', duration: 0.08 }}
              />
            </div>
          </div>
        </motion.div>
      </div>
    </GameShell>
  );
};
