import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { GameShell } from '../components/layout/GameShell';
import { McmLogoRadiant } from '../components/branding/McmLogoRadiant';
import { Button } from '../components/Button';
import { ServerLoadBar } from '../components/server/ServerLoadBar';
import {
  GAME_SERVERS,
  suggestServerFromTimezone,
  type GameServerId,
} from '../config/gameServers';
import { useGameServer } from '../context/GameServerContext';

export const ServerSelectionPage: React.FC = () => {
  const { t } = useTranslation();
  const { selectServer, getLoadPercent, preferredServer } = useGameServer();
  const suggested = useMemo(() => suggestServerFromTimezone(), []);
  const [picked, setPicked] = useState<GameServerId>(
    () => preferredServer ?? suggested
  );
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (preferredServer) {
      setPicked(preferredServer);
    }
  }, [preferredServer]);

  const handleContinue = () => {
    setSubmitting(true);
    selectServer(picked);
  };

  return (
    <GameShell>
      <div className="mcm-gate-screen mcm-server-selection-screen">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="mcm-gate-card mcm-server-selection-card w-full max-w-2xl"
        >
          <header className="mcm-server-selection-header text-center mb-4 sm:mb-6">
            <McmLogoRadiant size={48} className="mcm-server-selection-logo mx-auto mb-2 sm:mb-4" />
            <p className="text-[10px] sm:text-xs uppercase tracking-[0.2em] text-cyan-400/90 mb-1 sm:mb-2">
              {t('gates.serverSelection.step')}
            </p>
            <h1 className="font-display text-lg sm:text-2xl md:text-3xl font-bold text-white mb-1 sm:mb-2">
              {t('gates.serverSelection.title')}
            </h1>
            <p className="mcm-server-selection-hint text-xs sm:text-sm text-slate-300 max-w-lg mx-auto leading-relaxed">
              {t('gates.serverSelection.hint')}
            </p>
          </header>

          <div
            className="mcm-server-selection-grid grid gap-2 sm:gap-4 mb-3 sm:mb-6"
            role="radiogroup"
            aria-label={t('gates.serverSelection.title')}
          >
            {GAME_SERVERS.map((server, index) => {
              const load = getLoadPercent(server.id);
              const selected = picked === server.id;
              const isSuggested = suggested === server.id;

              return (
                <motion.button
                  key={server.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.06 }}
                  onClick={() => setPicked(server.id)}
                  className={`mcm-server-card text-left rounded-xl sm:rounded-2xl border p-3 sm:p-5 transition-all duration-200 min-w-0 ${
                    selected
                      ? 'border-cyan-400/60 bg-cyan-500/10 shadow-[0_0_28px_rgba(34,211,238,0.18)] ring-1 ring-cyan-400/40'
                      : 'border-white/10 mcm-glass hover:border-cyan-500/30 hover:bg-white/[0.04]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-1 sm:gap-2 mb-2 sm:mb-3">
                    <span className="text-xl sm:text-2xl leading-none" aria-hidden>
                      {server.icon}
                    </span>
                    {isSuggested && (
                      <span className="mcm-server-selection-badge text-[9px] sm:text-[10px] uppercase tracking-wide px-1.5 sm:px-2 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 shrink-0">
                        {t('gates.serverSelection.recommended')}
                      </span>
                    )}
                  </div>
                  <h2 className="font-display font-bold text-white text-sm sm:text-lg mb-0.5 leading-tight">
                    {t(`gates.serverSelection.servers.${server.id}.name`)}
                  </h2>
                  <p className="mcm-server-selection-region text-[10px] sm:text-xs text-slate-400 mb-2 sm:mb-4 leading-snug">
                    {t(`gates.serverSelection.servers.${server.id}.region`)} · {server.timezoneLabel}
                  </p>
                  <ServerLoadBar loadPercent={load} />
                </motion.button>
              );
            })}
          </div>

          <div className="mcm-server-selection-notice mcm-glass rounded-lg sm:rounded-xl border border-cyan-500/20 bg-cyan-500/5 px-3 py-2 sm:px-4 sm:py-3 mb-3 sm:mb-6">
            <p className="text-[10px] sm:text-sm text-cyan-100/90 leading-relaxed">
              {t('gates.serverSelection.notice')}
            </p>
          </div>

          <div className="mcm-server-selection-footer shrink-0">
            <Button
              type="button"
              variant="primary"
              size="lg"
              fullWidth
              loading={submitting}
              onClick={handleContinue}
            >
              {t('gates.serverSelection.continue', {
                server: t(`gates.serverSelection.servers.${picked}.name`),
              })}
            </Button>
          </div>
        </motion.div>
      </div>
    </GameShell>
  );
};
