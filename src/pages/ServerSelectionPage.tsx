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
    <GameShell lockViewport>
      <div className="h-dvh max-h-dvh flex flex-col items-center justify-center px-4 py-6 sm:px-6 overflow-y-auto">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-2xl"
        >
          <div className="text-center mb-6 sm:mb-8">
            <McmLogoRadiant size={64} className="mx-auto mb-4" />
            <p className="text-xs uppercase tracking-[0.25em] text-cyan-400/90 mb-2">
              {t('gates.serverSelection.step')}
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-white mb-3">
              {t('gates.serverSelection.title')}
            </h1>
            <p className="text-sm sm:text-base text-slate-300 max-w-lg mx-auto leading-relaxed">
              {t('gates.serverSelection.hint')}
            </p>
          </div>

          <div
            className="grid gap-3 sm:gap-4 sm:grid-cols-3 mb-6"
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
                  className={`mcm-server-card text-left rounded-2xl border p-4 sm:p-5 transition-all duration-200 ${
                    selected
                      ? 'border-cyan-400/60 bg-cyan-500/10 shadow-[0_0_28px_rgba(34,211,238,0.18)] ring-1 ring-cyan-400/40'
                      : 'border-white/10 mcm-glass hover:border-cyan-500/30 hover:bg-white/[0.04]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <span className="text-2xl" aria-hidden>
                      {server.icon}
                    </span>
                    {isSuggested && (
                      <span className="text-[10px] uppercase tracking-wide px-2 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-200">
                        {t('gates.serverSelection.recommended')}
                      </span>
                    )}
                  </div>
                  <h2 className="font-display font-bold text-white text-lg mb-0.5">
                    {t(`gates.serverSelection.servers.${server.id}.name`)}
                  </h2>
                  <p className="text-xs text-slate-400 mb-4">
                    {t(`gates.serverSelection.servers.${server.id}.region`)} · {server.timezoneLabel}
                  </p>
                  <ServerLoadBar loadPercent={load} />
                </motion.button>
              );
            })}
          </div>

          <div className="mcm-glass rounded-xl border border-cyan-500/20 bg-cyan-500/5 px-4 py-3 mb-6">
            <p className="text-xs sm:text-sm text-cyan-100/90 leading-relaxed">
              {t('gates.serverSelection.notice')}
            </p>
          </div>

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
        </motion.div>
      </div>
    </GameShell>
  );
};
