import React, { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { Button } from '../../components/Button';
import { SectionHeader } from '../../components/ui/SectionHeader';
import { EmptyState } from '../../components/ui/EmptyState';
import { ModalPortal } from '../../components/ui/ModalPortal';
import { cloudFunctionsService } from '../../services/cloudFunctionsService';
import { enablePushNotifications } from '../../services/pushNotifications';
import { useToast } from '../../context/ToastContext';
import { useSound } from '../../context/SoundContext';
import { useGameServer } from '../../context/GameServerContext';
import { translateServerMessage } from '../../utils/translateServerMessage';
import { calcMetaBotDailyFee, META_BOT_DAILY_FEE_RATE } from '../../config/metaBot';
import {
  HASH_TICK_MS,
  computeHashAccumulator,
  splitHashCounter,
} from '../../utils/hashAccumulator';
import type { FarmJobAssignment, FarmJobPlayer, FarmJobRequest, FarmJobsState } from '../../types';

/** Poner en false cuando la sección salga en línea */
const JOBS_COMING_SOON = true;

const inputClass =
  'w-full rounded-xl bg-slate-900/45 backdrop-blur-sm border border-white/10 px-4 py-2.5 text-sm text-white placeholder:text-slate-600 focus:outline-none focus:border-cyan-500/40';

/** Versión compacta del contador de recompensa total, para la granja del dueño */
const MiniRewardCounter: React.FC<{
  asics: Array<{ lastClaim: number; production: number }>;
  label: string;
}> = ({ asics, label }) => {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), HASH_TICK_MS);
    return () => clearInterval(id);
  }, []);

  let mcmPending = 0;
  let totalDaily = 0;
  let completeCount = 0;
  for (const asic of asics) {
    const snap = computeHashAccumulator(asic.lastClaim, asic.production, now, true);
    mcmPending += snap.mcmPending;
    totalDaily += asic.production;
    if (snap.isComplete) completeCount += 1;
  }
  const fillPct = totalDaily > 0 ? Math.min(100, (mcmPending / totalDaily) * 100) : 0;
  const isComplete = asics.length > 0 && completeCount === asics.length;
  const parts = splitHashCounter(mcmPending);

  return (
    <div className="min-w-[9rem] max-w-[13rem] flex-1">
      <div className="flex items-center justify-between gap-1 mb-0.5">
        <span className="text-[8px] font-mono uppercase tracking-wider text-slate-500 truncate">
          {label}
        </span>
        <span
          className={`text-[9px] font-mono tabular-nums shrink-0 ${
            isComplete ? 'text-emerald-400' : 'text-cyan-400/90'
          }`}
        >
          {parts.intPart}.{parts.fracPart.slice(0, 4)}
          <span className="text-slate-600"> MCM</span>
        </span>
      </div>
      <div className="relative h-1 rounded-full bg-slate-800/90 border border-slate-700/50 overflow-hidden">
        <div
          className="absolute inset-y-0 left-0 rounded-full transition-[width] duration-100 ease-linear"
          style={{
            width: `${fillPct}%`,
            background: isComplete
              ? 'linear-gradient(90deg, rgb(52,211,153), rgb(34,211,238))'
              : 'linear-gradient(90deg, rgb(34,211,238), rgb(52,211,153))',
          }}
        />
      </div>
    </div>
  );
};

function formatCountdown(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const d = Math.floor(total / 86400);
  const h = Math.floor((total % 86400) / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (d > 0) return `${d}d ${h}h`;
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${s}s`;
  return `${s}s`;
}

const emptyState = (): FarmJobsState => ({
  availableAsWorker: false,
  incoming: [],
  outgoing: [],
  myAssignmentAsOwner: null,
  myAssignmentsAsWorker: [],
});

interface JobsTabProps {
  /** Producción diaria total de la granja del usuario (para comparar con la tarifa del MetaBot) */
  farmProduction?: number;
}

const JobsTab: React.FC<JobsTabProps> = ({ farmProduction = 0 }) => {
  const { t } = useTranslation();
  const { showToast } = useToast();
  const { play } = useSound();
  const { selectedServer } = useGameServer();

  const [state, setState] = useState<FarmJobsState>(emptyState);
  const [players, setPlayers] = useState<FarmJobPlayer[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [feeInput, setFeeInput] = useState('1');
  const [search, setSearch] = useState('');
  const [searchDraft, setSearchDraft] = useState('');
  const [actionId, setActionId] = useState<string | null>(null);
  const [togglingWorker, setTogglingWorker] = useState(false);
  const [hireTarget, setHireTarget] = useState<FarmJobPlayer | null>(null);
  const [nowTs, setNowTs] = useState(() => Date.now());

  const metaBotFee = calcMetaBotDailyFee(farmProduction);

  useEffect(() => {
    const hasTimer = state.myAssignmentsAsWorker.some((a) => a.nextActionAt != null);
    if (!hasTimer) return;
    const id = setInterval(() => setNowTs(Date.now()), 1000);
    return () => clearInterval(id);
  }, [state.myAssignmentsAsWorker]);

  const refresh = useCallback(async (searchTerm = search) => {
    if (!selectedServer) {
      setLoadError(t('jobs.noServer'));
      setLoading(false);
      return;
    }
    setLoading(true);
    setLoadError(null);
    try {
      const [stateRes, playersRes] = await Promise.all([
        cloudFunctionsService.getFarmJobsState(),
        cloudFunctionsService.listFarmJobPlayers(selectedServer, searchTerm || undefined),
      ]);

      if (!stateRes.success) {
        setLoadError(translateServerMessage(stateRes.error || stateRes.message));
        return;
      }
      if (stateRes.data) {
        setState(stateRes.data as FarmJobsState);
      }

      if (playersRes.success && playersRes.data) {
        const data = playersRes.data as { players?: FarmJobPlayer[] };
        setPlayers(Array.isArray(data.players) ? data.players : []);
      } else if (!playersRes.success) {
        showToast(translateServerMessage(playersRes.error || playersRes.message), 'error');
      }
    } catch {
      setLoadError(t('jobs.loadError'));
    } finally {
      setLoading(false);
    }
  }, [search, selectedServer, showToast, t]);

  useEffect(() => {
    if (JOBS_COMING_SOON) return;
    void refresh();
  }, [refresh]);

  const runAction = async (
    id: string,
    action: () => Promise<{ success: boolean; message: string; error?: string }>
  ): Promise<boolean> => {
    setActionId(id);
    try {
      const result = await action();
      if (result.success) {
        void play('claim');
        showToast(translateServerMessage(result.message), 'success');
        await refresh();
      } else {
        void play('error');
        showToast(translateServerMessage(result.error || result.message), 'error');
      }
      return result.success;
    } finally {
      setActionId(null);
    }
  };

  const handleWorkerToggle = async (checked: boolean) => {
    setTogglingWorker(true);
    try {
      const result = await cloudFunctionsService.setWorkerAvailability(checked);
      if (!result.success) {
        void play('error');
        showToast(translateServerMessage(result.error || result.message), 'error');
        return;
      }
      void play('claim');
      showToast(translateServerMessage(result.message), 'success');
      if (checked) {
        const push = await enablePushNotifications();
        if (push.ok) {
          showToast(t('jobs.pushEnabled'), 'success');
        } else if (!push.ok && push.reason === 'denied') {
          showToast(t('jobs.pushDenied'), 'info');
        } else if (!push.ok && (push.reason === 'no_vapid' || push.reason === 'unsupported')) {
          showToast(t('jobs.enablePush'), 'info');
        }
      }
      await refresh();
    } finally {
      setTogglingWorker(false);
    }
  };

  const parseFee = (): number | null => {
    const fee = Number(feeInput);
    if (!Number.isFinite(fee) || fee <= 0) return null;
    return fee;
  };

  const activeContracts: FarmJobAssignment[] = [
    ...(state.myAssignmentAsOwner ? [state.myAssignmentAsOwner] : []),
    ...state.myAssignmentsAsWorker.filter(
      (a) => !state.myAssignmentAsOwner || a.id !== state.myAssignmentAsOwner.id
    ),
  ];

  const hireable = players.filter((p) => p.availableAsWorker && !p.isSelf);

  if (JOBS_COMING_SOON) {
    const features: Array<{ icon: string; text: string }> = [
      { icon: '🤝', text: t('jobs.comingSoonFeatureHire') },
      { icon: '⚡', text: t('jobs.comingSoonFeatureTasks') },
      { icon: '💰', text: t('jobs.comingSoonFeatureEarn') },
    ];
    return (
      <div className="space-y-8">
        <SectionHeader title={t('jobs.title')} subtitle={t('jobs.subtitle')} />
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ type: 'spring', stiffness: 260, damping: 26 }}
          className="mx-auto max-w-xl rounded-2xl border border-cyan-500/25 bg-gradient-to-b from-cyan-950/40 via-slate-950/60 to-black/40 ring-1 ring-cyan-700/20 px-6 py-10 text-center space-y-5"
        >
          <motion.span
            className="inline-flex h-16 w-16 items-center justify-center rounded-2xl border border-cyan-400/30 bg-cyan-500/15 text-4xl"
            animate={{ rotate: [0, -6, 6, 0] }}
            transition={{ duration: 2.4, repeat: Infinity, repeatDelay: 1.2 }}
            aria-hidden
          >
            👷
          </motion.span>
          <div className="space-y-2">
            <span className="inline-block rounded-full border border-amber-400/40 bg-amber-500/15 px-3 py-1 text-[11px] font-bold uppercase tracking-widest text-amber-300">
              {t('jobs.comingSoonBadge')}
            </span>
            <h3 className="text-xl sm:text-2xl font-bold text-white">
              {t('jobs.comingSoonTitle')}
            </h3>
            <p className="text-sm text-slate-300 max-w-md mx-auto">
              {t('jobs.comingSoonBody')}
            </p>
          </div>
          <ul className="space-y-2 text-left max-w-md mx-auto">
            {features.map((f) => (
              <li
                key={f.icon}
                className="flex items-start gap-3 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-2.5"
              >
                <span className="text-lg shrink-0" aria-hidden>
                  {f.icon}
                </span>
                <span className="text-xs sm:text-sm text-slate-300">{f.text}</span>
              </li>
            ))}
          </ul>
          <p className="text-[11px] uppercase tracking-wider text-cyan-300/80 font-semibold">
            {t('jobs.comingSoonFooter')}
          </p>
        </motion.div>
      </div>
    );
  }

  if (loading && !state.incoming.length && !players.length && !loadError) {
    return (
      <div className="space-y-8">
        <SectionHeader title={t('jobs.title')} subtitle={t('jobs.subtitle')} />
        <p className="text-center text-slate-500 py-12">{t('jobs.loading')}</p>
      </div>
    );
  }

  if (loadError && !state.incoming.length && players.length === 0) {
    return (
      <div className="space-y-8">
        <SectionHeader title={t('jobs.title')} subtitle={t('jobs.subtitle')} />
        <EmptyState icon="⚠️" title={t('jobs.loadErrorTitle')} description={loadError} />
        <Button variant="ghost" onClick={() => void refresh()}>
          {t('jobs.retry')}
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <SectionHeader
        title={t('jobs.title')}
        subtitle={t('jobs.subtitle')}
        action={
          <Button
            size="sm"
            variant="ghost"
            loading={loading}
            onClick={() => {
              void play('click');
              void refresh();
            }}
          >
            🔄 {t('jobs.refresh')}
          </Button>
        }
      />

      <motion.button
        type="button"
        disabled={togglingWorker}
        onClick={() => void handleWorkerToggle(!state.availableAsWorker)}
        whileTap={togglingWorker ? undefined : { scale: 0.985 }}
        animate={{
          borderColor: state.availableAsWorker
            ? 'rgba(52, 211, 153, 0.5)'
            : 'rgba(251, 191, 36, 0.4)',
          boxShadow: state.availableAsWorker
            ? '0 0 28px rgba(16,185,129,0.28)'
            : '0 0 22px rgba(245,158,11,0.18)',
        }}
        transition={{ type: 'spring', stiffness: 320, damping: 28 }}
        className={`w-full text-left rounded-2xl border px-4 py-4 ${
          state.availableAsWorker
            ? 'bg-gradient-to-r from-emerald-500/25 via-cyan-500/15 to-emerald-500/10'
            : 'bg-gradient-to-r from-amber-500/20 via-orange-500/10 to-amber-500/5 hover:border-amber-300/60'
        } ${togglingWorker ? 'opacity-70 cursor-wait' : 'cursor-pointer'}`}
      >
        <div className="flex items-center gap-4">
          <motion.span
            className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-2xl border ${
              state.availableAsWorker
                ? 'border-emerald-300/40 bg-emerald-500/20'
                : 'border-amber-300/40 bg-amber-500/20'
            }`}
            animate={{ rotate: state.availableAsWorker ? [0, -8, 8, 0] : 0, scale: state.availableAsWorker ? 1.05 : 1 }}
            transition={{ type: 'spring', stiffness: 400, damping: 18 }}
            aria-hidden
          >
            👷
          </motion.span>
          <div className="min-w-0 flex-1">
            <p className="text-base sm:text-lg font-semibold text-white tracking-wide">
              {t('jobs.wantToBeWorker')}
            </p>
            <p className="text-xs sm:text-sm text-slate-300 mt-0.5">
              {t('jobs.wantToBeWorkerHint')}
            </p>
            <AnimatePresence mode="wait" initial={false}>
              <motion.p
                key={state.availableAsWorker ? 'on' : 'off'}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18 }}
                className={`mt-2 text-[11px] uppercase tracking-wider font-bold ${
                  state.availableAsWorker ? 'text-emerald-300' : 'text-amber-300'
                }`}
              >
                {state.availableAsWorker ? t('jobs.wantToBeWorkerOn') : t('jobs.wantToBeWorkerOff')}
              </motion.p>
            </AnimatePresence>
          </div>
          <motion.span
            className="relative h-8 w-14 shrink-0 rounded-full overflow-hidden"
            animate={{
              backgroundColor: state.availableAsWorker ? '#34d399' : '#475569',
            }}
            transition={{ type: 'spring', stiffness: 380, damping: 28 }}
            aria-hidden
          >
            <motion.span
              className="absolute top-1 left-0 h-6 w-6 rounded-full bg-white shadow-[0_2px_8px_rgba(0,0,0,0.35)]"
              animate={{
                x: state.availableAsWorker ? 28 : 4,
                scale: togglingWorker ? 0.9 : 1,
              }}
              transition={{ type: 'spring', stiffness: 520, damping: 28, mass: 0.6 }}
            />
            {state.availableAsWorker && (
              <motion.span
                className="pointer-events-none absolute inset-0 rounded-full bg-white/25"
                initial={{ opacity: 0.45, scale: 0.7 }}
                animate={{ opacity: 0, scale: 1.35 }}
                transition={{ duration: 0.45, ease: 'easeOut' }}
                key={`pulse-${String(state.availableAsWorker)}`}
              />
            )}
          </motion.span>
        </div>
      </motion.button>

      {state.incoming.length > 0 && (
        <section className="space-y-3">
          <SectionHeader
            title={t('jobs.incoming')}
            subtitle={t('jobs.incomingCount', { count: state.incoming.length })}
          />
          <ul className="space-y-2">
            {state.incoming.map((req: FarmJobRequest) => (
              <li
                key={req.id}
                className="rounded-xl border border-white/10 bg-black/20 px-4 py-3 flex flex-col sm:flex-row sm:items-center gap-3 justify-between"
              >
                <div className="min-w-0">
                  <p className="text-sm text-white font-medium truncate">{req.ownerNickname}</p>
                  <p className="text-xs text-slate-400">
                    {t('jobs.feePerDay', { fee: req.feeMcm })}
                  </p>
                </div>
                <div className="flex gap-2 shrink-0">
                  <Button
                    size="sm"
                    loading={actionId === `accept-${req.id}`}
                    onClick={() =>
                      void runAction(`accept-${req.id}`, () =>
                        cloudFunctionsService.respondFarmJobRequest(req.id, true)
                      )
                    }
                  >
                    {t('jobs.accept')}
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    loading={actionId === `reject-${req.id}`}
                    onClick={() =>
                      void runAction(`reject-${req.id}`, () =>
                        cloudFunctionsService.respondFarmJobRequest(req.id, false)
                      )
                    }
                  >
                    {t('jobs.reject')}
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {state.outgoing.length > 0 && (
        <section className="space-y-3">
          <SectionHeader
            title={t('jobs.outgoing')}
            subtitle={t('jobs.outgoingCount', { count: state.outgoing.length })}
          />
          <ul className="space-y-2">
            {state.outgoing.map((req) => (
              <li
                key={req.id}
                className="rounded-xl border border-white/10 bg-black/20 px-4 py-3"
              >
                <p className="text-sm text-white font-medium">{req.workerNickname}</p>
                <p className="text-xs text-slate-400">
                  {t('jobs.feePerDay', { fee: req.feeMcm })} · {t('jobs.pending')}
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="space-y-3">
        <SectionHeader
          title={t('jobs.activeContracts')}
          subtitle={
            activeContracts.length === 0
              ? t('jobs.noContracts')
              : t('jobs.contractsCount', { count: activeContracts.length })
          }
        />
        {activeContracts.length === 0 ? (
          <EmptyState
            icon="👷"
            title={t('jobs.noContracts')}
            description={t('jobs.noContractsDescription')}
          />
        ) : (
          <ul className="space-y-2">
            {activeContracts.map((assignment) => {
              const isWorker = state.myAssignmentsAsWorker.some((a) => a.id === assignment.id);
              const isOwner = state.myAssignmentAsOwner?.id === assignment.id;
              const pending = assignment.pendingActions;
              const hasPending = Boolean(
                pending && (pending.payEnergy || pending.claimRewards || pending.repair)
              );
              const nextIn =
                assignment.nextActionAt != null ? assignment.nextActionAt - nowTs : null;
              const workerActions: Array<{
                key: 'energy' | 'claim' | 'repair';
                show: boolean;
                icon: string;
                label: string;
              }> = [
                {
                  key: 'energy',
                  show: pending?.payEnergy === true,
                  icon: '⚡',
                  label: t('jobs.actionPayEnergy'),
                },
                {
                  key: 'claim',
                  show: pending?.claimRewards === true,
                  icon: '💰',
                  label: t('jobs.actionClaim'),
                },
                {
                  key: 'repair',
                  show: pending?.repair === true,
                  icon: '🔧',
                  label: t('jobs.actionRepair'),
                },
              ];
              return (
                <li
                  key={assignment.id}
                  className="rounded-xl border border-cyan-500/20 bg-cyan-500/5 px-4 py-3 space-y-3"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center gap-3 justify-between">
                    <div className="min-w-0">
                      <p className="text-sm text-white font-medium truncate">
                        {isWorker
                          ? t('jobs.workingFor', { name: assignment.ownerNickname })
                          : t('jobs.hiredWorker', { name: assignment.workerNickname })}
                      </p>
                      <p className="text-xs text-slate-400">
                        {t('jobs.feePerDay', { fee: assignment.feeMcm })}
                      </p>
                    </div>
                    {isWorker && assignment.ownerAsics && assignment.ownerAsics.length > 0 && (
                      <MiniRewardCounter
                        asics={assignment.ownerAsics}
                        label={t('jobs.pendingReward')}
                      />
                    )}
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {isWorker && pending == null && (
                        <Button
                          size="sm"
                          loading={actionId === `turn-${assignment.ownerUid}`}
                          onClick={() =>
                            void runAction(`turn-${assignment.ownerUid}`, () =>
                              cloudFunctionsService.runFarmJobTurn(assignment.ownerUid)
                            )
                          }
                        >
                          {t('jobs.runTurn')}
                        </Button>
                      )}
                      {(isWorker || isOwner) && (
                        <Button
                          size="sm"
                          variant="ghost"
                          loading={actionId === `cancel-${assignment.ownerUid}`}
                          onClick={() =>
                            void runAction(`cancel-${assignment.ownerUid}`, () =>
                              cloudFunctionsService.cancelFarmJob(
                                isOwner ? undefined : assignment.ownerUid
                              )
                            )
                          }
                        >
                          {t('jobs.cancelContract')}
                        </Button>
                      )}
                    </div>
                  </div>

                  {isWorker && pending != null && (
                    <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-white/5">
                      {hasPending ? (
                        workerActions
                          .filter((a) => a.show)
                          .map((a) => (
                            <Button
                              key={a.key}
                              size="sm"
                              loading={actionId === `${a.key}-${assignment.ownerUid}`}
                              onClick={() =>
                                void runAction(`${a.key}-${assignment.ownerUid}`, () =>
                                  cloudFunctionsService.runFarmJobAction(
                                    assignment.ownerUid,
                                    a.key
                                  )
                                )
                              }
                            >
                              {a.icon} {a.label}
                            </Button>
                          ))
                      ) : (
                        <span className="text-xs text-emerald-300 font-semibold">
                          ✅ {t('jobs.allDone')}
                        </span>
                      )}
                      {nextIn != null && nextIn > 0 && (
                        <span className="ml-auto inline-flex items-center gap-1.5 rounded-lg border border-cyan-500/25 bg-cyan-500/10 px-2.5 py-1 text-[11px] font-mono text-cyan-200">
                          ⏱ {t('jobs.nextJobIn', { time: formatCountdown(nextIn) })}
                        </span>
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="space-y-3">
        <SectionHeader title={t('jobs.players')} subtitle={t('jobs.playersSubtitle')} />
        <div className="flex gap-2">
          <input
            type="search"
            value={searchDraft}
            onChange={(e) => setSearchDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                setSearch(searchDraft.trim());
              }
            }}
            placeholder={t('jobs.searchPlaceholder')}
            className={inputClass}
          />
          <Button
            variant="ghost"
            className="shrink-0"
            onClick={() => setSearch(searchDraft.trim())}
          >
            {t('jobs.search')}
          </Button>
        </div>

        {hireable.length === 0 ? (
          <EmptyState
            icon="📭"
            title={t('jobs.noPlayers')}
            description={t('jobs.noPlayersDescription')}
          />
        ) : (
          <ul className="space-y-2">
            {hireable.map((player) => (
              <li
                key={player.uid}
                className="rounded-xl border border-white/10 bg-black/20 px-4 py-3 flex flex-col sm:flex-row sm:items-center gap-3 justify-between"
              >
                <p className="text-sm text-white font-medium truncate">{player.nickname}</p>
                <Button
                  size="sm"
                  className="min-w-[7.5rem] font-semibold shadow-[0_0_16px_rgba(34,211,238,0.35)]"
                  loading={actionId === `request-${player.uid}`}
                  onClick={() => {
                    void play('click');
                    setHireTarget(player);
                  }}
                >
                  {t('jobs.requestWork')}
                </Button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <ModalPortal>
        <AnimatePresence>
          {hireTarget && (
            <motion.div
              className="fixed inset-0 z-[95] flex items-end sm:items-center justify-center sm:p-4"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <div
                className="absolute inset-0 bg-black/70 backdrop-blur-sm"
                onClick={() => setHireTarget(null)}
              />
              <motion.div
                initial={{ opacity: 0, y: 24, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 24, scale: 0.97 }}
                transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                className="relative w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl border border-cyan-700/40 bg-gradient-to-b from-cyan-950/60 via-[#081220] to-[#050810] ring-1 ring-cyan-700/25 shadow-2xl p-5 space-y-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="text-lg font-bold text-white truncate">
                      {t('jobs.hireModalTitle', { name: hireTarget.nickname })}
                    </h3>
                    <p className="text-xs text-slate-400 mt-1">{t('jobs.hireModalSubtitle')}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setHireTarget(null)}
                    className="shrink-0 h-8 w-8 rounded-lg bg-white/5 border border-white/10 text-slate-400 hover:text-white hover:bg-white/10"
                    aria-label={t('jobs.hireModalCancel')}
                  >
                    ✕
                  </button>
                </div>

                <div className="space-y-2">
                  <label className="block text-xs text-slate-400" htmlFor="jobs-hire-fee">
                    {t('jobs.hireModalFeeLabel')}
                  </label>
                  <input
                    id="jobs-hire-fee"
                    type="number"
                    min={0.01}
                    step={0.01}
                    autoFocus
                    value={feeInput}
                    onChange={(e) => setFeeInput(e.target.value)}
                    placeholder={t('jobs.feePlaceholder')}
                    className={inputClass}
                  />
                </div>

                <div className="rounded-xl border border-purple-500/25 bg-purple-500/10 px-4 py-3 space-y-1">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-xs text-purple-200/90 flex items-center gap-1.5">
                      🤖 {t('jobs.hireModalBotCompare')}
                    </span>
                    <span className="text-sm font-mono font-semibold text-purple-100">
                      {t('jobs.feePerDay', { fee: metaBotFee.toFixed(2) })}
                    </span>
                  </div>
                  <p className="text-[11px] text-purple-300/70">
                    {t('jobs.hireModalBotRate', {
                      rate: Math.round(META_BOT_DAILY_FEE_RATE * 100),
                    })}
                  </p>
                  {(() => {
                    const fee = parseFee();
                    if (fee == null || metaBotFee <= 0) return null;
                    const diff = Math.round((metaBotFee - fee) * 100) / 100;
                    if (diff === 0) return null;
                    return (
                      <p
                        className={`text-[11px] font-semibold ${
                          diff > 0 ? 'text-emerald-300' : 'text-amber-300'
                        }`}
                      >
                        {diff > 0
                          ? t('jobs.hireModalCheaper', { amount: diff.toFixed(2) })
                          : t('jobs.hireModalPricier', { amount: Math.abs(diff).toFixed(2) })}
                      </p>
                    );
                  })()}
                </div>

                <div className="flex gap-2 pt-1">
                  <Button
                    variant="ghost"
                    className="flex-1"
                    onClick={() => setHireTarget(null)}
                  >
                    {t('jobs.hireModalCancel')}
                  </Button>
                  <Button
                    className="flex-1 font-semibold shadow-[0_0_16px_rgba(34,211,238,0.35)]"
                    loading={actionId === `request-${hireTarget.uid}`}
                    onClick={() => {
                      const fee = parseFee();
                      if (fee == null) {
                        showToast(t('jobs.invalidFee'), 'error');
                        return;
                      }
                      const target = hireTarget;
                      void runAction(`request-${target.uid}`, () =>
                        cloudFunctionsService.requestFarmJob(target.uid, fee)
                      ).then((ok) => {
                        if (ok) setHireTarget(null);
                      });
                    }}
                  >
                    {t('jobs.hireModalConfirm')}
                  </Button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </ModalPortal>
    </div>
  );
};

export default JobsTab;
