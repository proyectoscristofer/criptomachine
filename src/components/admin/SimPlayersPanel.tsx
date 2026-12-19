import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '../Button';
import { GAME_SERVERS, type GameServerId } from '../../config/gameServers';
import { MACHINE_CONFIGS } from '../../config/machines';
import { cloudFunctionsService } from '../../services/cloudFunctionsService';
import { getSimPlayerMachineGroups } from '../../config/simPlayerMachines';
import { ModalPortal } from '../ui/ModalPortal';
import { ProgressBar } from '../ui/ProgressBar';
import { generateBulkSimPlayerPreview, validateBulkSimPlayerDrafts } from '../../utils/simPlayerNameGenerator';
import type {
  BulkNicknameLanguage,
  BulkSimPlayerDraft,
  ServerPopulationStats,
  SimPlayer,
  SimPlayersDailyAutoConfig,
} from '../../types/simPlayers';
import {
  defaultTranslateTargetForServer,
  SIM_NICKNAME_TRANSLATE_OPTIONS,
  translateSimNicknameFromSpanish,
  type SimNicknameTranslateTarget,
} from '../../utils/simNicknameTranslate';
import { ServerPopulationVisualizer } from './ServerPopulationVisualizer';
import { computeSimFarmProduction } from '../../config/simPlayerFarm';

const MACHINE_OPTIONS = [
  'Spark-V1',
  'Spark-V2',
  'Andromeda-V0',
  'Andromeda-V1',
  'Nebula-V1',
  'Nebula-V2',
  'TitanGrid-V1',
  'VoidRunner-V1',
  'GenesisPrime-V1',
].filter((t) => MACHINE_CONFIGS[t]);

const MACHINE_GROUPS = getSimPlayerMachineGroups();

const ALL_SIM_MACHINE_TYPES = MACHINE_GROUPS.flatMap((g) => g.types);

const BULK_LANGUAGE_OPTIONS: { id: BulkNicknameLanguage; label: string }[] = [
  { id: 'none', label: 'Latino (sin traducir)' },
  ...SIM_NICKNAME_TRANSLATE_OPTIONS,
];

type BulkMachineMode = 'random' | 'fixed' | 'highProduction' | 'highProductionRandom';

type BulkDeletePhase = 'confirm' | 'deleting' | 'done';

const BULK_DELETE_API_CHUNK = 100;
const BULK_DELETE_FALLBACK_PARALLEL = 8;

interface BulkDeleteProgress {
  processed: number;
  total: number;
  deleted: number;
  failed: number;
}

async function deleteSimPlayersWithProgress(
  ids: string[],
  onProgress: (progress: BulkDeleteProgress) => void
): Promise<{ deleted: number; failed: number }> {
  const total = ids.length;
  let deleted = 0;
  let failed = 0;

  const report = () => onProgress({ processed: deleted + failed, total, deleted, failed });

  for (let i = 0; i < ids.length; i += BULK_DELETE_API_CHUNK) {
    const chunk = ids.slice(i, i + BULK_DELETE_API_CHUNK);
    const bulkRes = await cloudFunctionsService.bulkDeleteSimPlayers({ ids: chunk });

    if (bulkRes.success && bulkRes.data) {
      deleted += bulkRes.data.count;
      failed += bulkRes.data.notFound.length;
      report();
      continue;
    }

    for (let j = 0; j < chunk.length; j += BULK_DELETE_FALLBACK_PARALLEL) {
      const sub = chunk.slice(j, j + BULK_DELETE_FALLBACK_PARALLEL);
      const results = await Promise.all(sub.map((id) => cloudFunctionsService.deleteSimPlayer(id)));
      for (const res of results) {
        if (res.success) deleted += 1;
        else failed += 1;
      }
      report();
    }
  }

  return { deleted, failed };
}

function formatDate(ts: number): string {
  if (!ts) return '—';
  return new Date(ts).toLocaleString();
}

function estimateBulkPreviewProduction(row: BulkSimPlayerDraft): number {
  const nicknameLower = row.nickname.trim().normalize('NFKC').toLocaleLowerCase('und');
  return computeSimFarmProduction(row.machineTypes, `${nicknameLower}:preview:prod`);
}

function sortBulkPreviewRows(rows: BulkSimPlayerDraft[]): BulkSimPlayerDraft[] {
  return [...rows].sort((a, b) => {
    const diff = estimateBulkPreviewProduction(b) - estimateBulkPreviewProduction(a);
    if (diff !== 0) return diff;
    return a.nickname.localeCompare(b.nickname, undefined, { sensitivity: 'base' });
  });
}

export const SimPlayersPanel: React.FC = () => {
  const { t } = useTranslation();
  const [players, setPlayers] = useState<SimPlayer[]>([]);
  const [population, setPopulation] = useState<ServerPopulationStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [bulking, setBulking] = useState(false);
  const [bulkDeleting, setBulkDeleting] = useState(false);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);
  const [bulkDeletePhase, setBulkDeletePhase] = useState<BulkDeletePhase>('confirm');
  const [bulkDeleteTargetIds, setBulkDeleteTargetIds] = useState<string[]>([]);
  const [bulkDeleteProgress, setBulkDeleteProgress] = useState<BulkDeleteProgress>({
    processed: 0,
    total: 0,
    deleted: 0,
    failed: 0,
  });
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());
  const selectAllRef = useRef<HTMLInputElement>(null);

  const [nickname, setNickname] = useState('');
  const [translateTarget, setTranslateTarget] = useState<SimNicknameTranslateTarget>('zh');
  const [translating, setTranslating] = useState(false);
  const [serverId, setServerId] = useState<GameServerId>('asia');
  const [selectedMachines, setSelectedMachines] = useState<string[]>(['Spark-V1']);
  const [metaBotActive, setMetaBotActive] = useState(false);

  const [bulkCount, setBulkCount] = useState('10');
  const [bulkServer, setBulkServer] = useState<GameServerId | ''>('');
  const [bulkLanguage, setBulkLanguage] = useState<BulkNicknameLanguage>('none');
  const [bulkMachineMode, setBulkMachineMode] = useState<BulkMachineMode>('random');
  const [bulkSelectedMachines, setBulkSelectedMachines] = useState<string[]>(['Spark-V1']);
  const [bulkMetaBotActive, setBulkMetaBotActive] = useState(false);
  const [bulkPreview, setBulkPreview] = useState<BulkSimPlayerDraft[] | null>(null);
  const [bulkPreviewOpen, setBulkPreviewOpen] = useState(false);
  const [dailyAuto, setDailyAuto] = useState<SimPlayersDailyAutoConfig | null>(null);

  const loadPlayers = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    const res = await cloudFunctionsService.getSimPlayersAdmin();
    if (!res.success || !res.data) {
      setLoadError(res.error ?? res.message);
      setLoading(false);
      return;
    }
    setPlayers(res.data.players);
    setPopulation(res.data.population ?? null);
    setDailyAuto(res.data.dailyAuto ?? null);
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadPlayers();
  }, [loadPlayers]);

  useEffect(() => {
    setTranslateTarget(defaultTranslateTargetForServer(serverId));
  }, [serverId]);

  useEffect(() => {
    if (bulkServer) {
      setBulkLanguage(defaultTranslateTargetForServer(bulkServer));
    }
  }, [bulkServer]);

  useEffect(() => {
    setSelectedIds((prev) => {
      const valid = new Set(players.map((p) => p.id));
      const next = new Set([...prev].filter((id) => valid.has(id)));
      return next.size === prev.size ? prev : next;
    });
  }, [players]);

  const selectedCount = selectedIds.size;
  const allSelected = players.length > 0 && selectedCount === players.length;
  const someSelected = selectedCount > 0 && !allSelected;

  useEffect(() => {
    if (selectAllRef.current) {
      selectAllRef.current.indeterminate = someSelected;
    }
  }, [someSelected]);

  const toggleSelectAll = () => {
    if (allSelected) {
      setSelectedIds(new Set());
      return;
    }
    setSelectedIds(new Set(players.map((p) => p.id)));
  };

  const toggleSelectOne = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleBulkMachine = (type: string) => {
    setBulkSelectedMachines((prev) =>
      prev.includes(type) ? prev.filter((m) => m !== type) : [...prev, type]
    );
  };

  const handleTranslateNickname = async () => {
    const trimmed = nickname.trim();
    if (!trimmed) {
      setActionMessage({ type: 'error', text: t('admin.simPlayers.errors.nicknameRequired') });
      return;
    }
    setTranslating(true);
    setActionMessage(null);
    try {
      const translated = await translateSimNicknameFromSpanish(trimmed, translateTarget);
      setNickname(translated);
      setActionMessage({ type: 'success', text: t('admin.simPlayers.translateSuccess') });
    } catch {
      setActionMessage({
        type: 'error',
        text: t('admin.simPlayers.errors.translateFailed'),
      });
    } finally {
      setTranslating(false);
    }
  };

  const toggleMachine = (type: string) => {
    setSelectedMachines((prev) =>
      prev.includes(type) ? prev.filter((m) => m !== type) : [...prev, type]
    );
  };

  const handleCreate = async () => {
    const trimmed = nickname.trim();
    if (!trimmed) {
      setActionMessage({ type: 'error', text: t('admin.simPlayers.errors.nicknameRequired') });
      return;
    }
    if (!selectedMachines.length) {
      setActionMessage({ type: 'error', text: t('admin.simPlayers.errors.machinesRequired') });
      return;
    }
    setCreating(true);
    setActionMessage(null);
    const res = await cloudFunctionsService.createSimPlayer({
      nickname: trimmed,
      serverId,
      machineTypes: selectedMachines,
      metaBotActive,
      enabled: true,
    });
    setCreating(false);
    if (!res.success) {
      setActionMessage({
        type: 'error',
        text: res.error ?? res.message ?? t('admin.simPlayers.errors.createFailed'),
      });
      return;
    }
    setNickname('');
    setActionMessage({ type: 'success', text: t('admin.simPlayers.createSuccess') });
    await loadPlayers();
  };

  const buildBulkPreview = useCallback((): BulkSimPlayerDraft[] | null => {
    const count = Math.floor(Number(bulkCount));
    if (!Number.isFinite(count) || count < 1 || count > 100) {
      setActionMessage({ type: 'error', text: t('admin.simPlayers.errors.invalidCount') });
      return null;
    }
    if (bulkMachineMode === 'fixed' && !bulkSelectedMachines.length) {
      setActionMessage({ type: 'error', text: t('admin.simPlayers.errors.machinesRequired') });
      return null;
    }
    return sortBulkPreviewRows(
      generateBulkSimPlayerPreview({
        count,
        serverId: bulkServer || undefined,
        nicknameLanguage: bulkLanguage,
        machineTypes: bulkMachineMode === 'fixed' ? bulkSelectedMachines : undefined,
        randomMachines: bulkMachineMode === 'random',
        highProduction: bulkMachineMode === 'highProduction',
        highProductionRandom: bulkMachineMode === 'highProductionRandom',
        metaBotActive: bulkMetaBotActive,
        takenNicknames: [
          ...players.map((p) => p.nickname),
          ...(bulkPreview?.map((p) => p.nickname) ?? []),
        ],
      })
    );
  }, [
    bulkCount,
    bulkLanguage,
    bulkMachineMode,
    bulkMetaBotActive,
    bulkPreview,
    bulkSelectedMachines,
    bulkServer,
    players,
    t,
  ]);

  const handleOpenBulkPreview = () => {
    setActionMessage(null);
    const preview = buildBulkPreview();
    if (!preview) return;
    setBulkPreview(preview);
    setBulkPreviewOpen(true);
  };

  const handleRegenerateBulkPreview = () => {
    const preview = buildBulkPreview();
    if (!preview) return;
    setBulkPreview(preview);
  };

  const updateBulkPreviewRow = (index: number, patch: Partial<BulkSimPlayerDraft>) => {
    setBulkPreview((prev) => {
      if (!prev) return prev;
      return sortBulkPreviewRows(
        prev.map((row, i) => (i === index ? { ...row, ...patch } : row))
      );
    });
  };

  const togglePreviewMachine = (index: number, type: string) => {
    setBulkPreview((prev) => {
      if (!prev) return prev;
      return sortBulkPreviewRows(
        prev.map((row, i) => {
          if (i !== index) return row;
          const has = row.machineTypes.includes(type);
          const machineTypes = has
            ? row.machineTypes.filter((m) => m !== type)
            : [...row.machineTypes, type];
          return { ...row, machineTypes };
        })
      );
    });
  };

  const bulkPreviewRows = useMemo(() => {
    if (!bulkPreview) return [];
    return bulkPreview.map((row, index) => ({
      row,
      index,
      production: estimateBulkPreviewProduction(row),
    }));
  }, [bulkPreview]);

  const handleConfirmBulk = async () => {
    if (!bulkPreview?.length) return;
    const validation = validateBulkSimPlayerDrafts(
      bulkPreview,
      players.map((p) => p.nickname)
    );
    if (validation) {
      const [code, line] = validation.split(':');
      const key =
        code === 'invalid_nickname'
          ? 'admin.simPlayers.errors.invalidPreviewNickname'
          : code === 'duplicate_batch'
            ? 'admin.simPlayers.errors.duplicatePreviewNickname'
            : code === 'duplicate_existing'
              ? 'admin.simPlayers.errors.nicknameTaken'
              : 'admin.simPlayers.errors.machinesRequired';
      setActionMessage({
        type: 'error',
        text: t(key, { line }),
      });
      return;
    }
    setBulking(true);
    setActionMessage(null);
    const res = await cloudFunctionsService.bulkCreateSimPlayers({
      players: bulkPreview.map((p) => ({
        nickname: p.nickname,
        serverId: p.serverId,
        machineTypes: p.machineTypes,
        metaBotActive: p.metaBotActive,
      })),
    });
    setBulking(false);
    if (!res.success) {
      setActionMessage({
        type: 'error',
        text: res.error ?? res.message ?? t('admin.simPlayers.errors.bulkFailed'),
      });
      return;
    }
    setBulkPreviewOpen(false);
    setBulkPreview(null);
    setActionMessage({
      type: 'success',
      text: t('admin.simPlayers.bulkSuccess', { count: res.data?.count ?? bulkPreview.length }),
    });
    await loadPlayers();
  };

  const handleBulk = async () => {
    handleOpenBulkPreview();
  };

  const handleToggle = async (player: SimPlayer) => {
    setBusyId(player.id);
    setActionMessage(null);
    const res = await cloudFunctionsService.updateSimPlayer({
      id: player.id,
      enabled: !player.enabled,
    });
    setBusyId(null);
    if (!res.success) {
      setActionMessage({
        type: 'error',
        text: res.error ?? res.message ?? t('admin.simPlayers.errors.updateFailed'),
      });
      return;
    }
    setPlayers((prev) =>
      prev.map((p) => (p.id === player.id ? { ...p, enabled: !player.enabled } : p))
    );
    await loadPlayers();
  };

  const handleDelete = async (player: SimPlayer) => {
    if (!window.confirm(t('admin.simPlayers.deleteConfirm', { nickname: player.nickname }))) {
      return;
    }
    setBusyId(player.id);
    setActionMessage(null);
    const res = await cloudFunctionsService.deleteSimPlayer(player.id);
    setBusyId(null);
    if (!res.success) {
      setActionMessage({
        type: 'error',
        text: res.error ?? res.message ?? t('admin.simPlayers.errors.deleteFailed'),
      });
      return;
    }
    setSelectedIds((prev) => {
      if (!prev.has(player.id)) return prev;
      const next = new Set(prev);
      next.delete(player.id);
      return next;
    });
    setActionMessage({ type: 'success', text: t('admin.simPlayers.deleteSuccess') });
    await loadPlayers();
  };

  const openBulkDeleteModal = () => {
    const ids = [...selectedIds];
    if (!ids.length) return;
    setBulkDeleteTargetIds(ids);
    setBulkDeletePhase('confirm');
    setBulkDeleteProgress({ processed: 0, total: ids.length, deleted: 0, failed: 0 });
    setBulkDeleteOpen(true);
  };

  const closeBulkDeleteModal = () => {
    if (bulkDeletePhase === 'deleting') return;
    setBulkDeleteOpen(false);
    setBulkDeleteTargetIds([]);
    setBulkDeletePhase('confirm');
  };

  const runBulkDelete = async () => {
    const ids = bulkDeleteTargetIds;
    if (!ids.length) return;

    setBulkDeleting(true);
    setBulkDeletePhase('deleting');
    setActionMessage(null);
    setBulkDeleteProgress({ processed: 0, total: ids.length, deleted: 0, failed: 0 });

    const { deleted, failed } = await deleteSimPlayersWithProgress(ids, setBulkDeleteProgress);

    setBulkDeletePhase('done');
    setBulkDeleting(false);

    if (deleted > 0) {
      setSelectedIds((prev) => {
        const next = new Set(prev);
        for (const id of ids) next.delete(id);
        return next;
      });
      await loadPlayers();
    }

    if (failed > 0 && deleted === 0) {
      setActionMessage({
        type: 'error',
        text: t('admin.simPlayers.errors.bulkDeleteFailed'),
      });
    } else if (failed > 0) {
      setActionMessage({
        type: 'error',
        text: t('admin.simPlayers.bulkDeletePartial', { deleted, failed }),
      });
    } else {
      setActionMessage({
        type: 'success',
        text: t('admin.simPlayers.bulkDeleteSuccess', { count: deleted }),
      });
    }
  };

  return (
    <section className="shrink-0 flex flex-col gap-4 rounded-2xl border border-cyan-500/15 bg-mcm-surface/60 p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-lg text-mcm-cyan">{t('admin.simPlayers.title')}</h2>
          <p className="text-xs text-slate-500 mt-1">{t('admin.simPlayers.subtitle')}</p>
        </div>
        <div className="flex flex-col items-end gap-2">
          {dailyAuto && (
            <p className="max-w-md text-right text-[11px] text-slate-500">
              {dailyAuto.enabled
                ? dailyAuto.lastRunAt
                  ? t('admin.simPlayers.dailyAutoActiveWithLast', {
                      min: dailyAuto.minCount,
                      max: dailyAuto.maxCount,
                      count: dailyAuto.lastCount ?? 0,
                      date: formatDate(dailyAuto.lastRunAt),
                    })
                  : t('admin.simPlayers.dailyAutoActive', {
                      min: dailyAuto.minCount,
                      max: dailyAuto.maxCount,
                    })
                : t('admin.simPlayers.dailyAutoDisabled')}
            </p>
          )}
        </div>
      </div>

      {population && !loading && <ServerPopulationVisualizer population={population} />}

      {loadError && (
        <div className="rounded-xl border border-red-500/30 bg-red-950/30 px-4 py-3 text-red-300 text-sm">
          {loadError}
        </div>
      )}

      {actionMessage && (
        <div
          className={`rounded-xl border px-4 py-3 text-sm ${
            actionMessage.type === 'success'
              ? 'border-emerald-500/30 bg-emerald-950/30 text-emerald-300'
              : 'border-red-500/30 bg-red-950/30 text-red-300'
          }`}
        >
          {actionMessage.text}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-xl border border-cyan-500/10 bg-mcm-bg/40 p-4 flex flex-col gap-3">
          <h3 className="text-sm font-medium text-slate-300">{t('admin.simPlayers.createTitle')}</h3>
          <input
            type="text"
            value={nickname}
            onChange={(e) => setNickname(e.target.value)}
            placeholder={t('admin.simPlayers.nicknamePlaceholder')}
            className="px-3 py-2 rounded-xl bg-mcm-surface border border-cyan-500/20 text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-cyan-400/50"
          />
          <div className="flex flex-col sm:flex-row gap-2">
            <select
              value={translateTarget}
              onChange={(e) => setTranslateTarget(e.target.value as SimNicknameTranslateTarget)}
              aria-label={t('admin.simPlayers.translateTarget')}
              className="flex-1 px-3 py-2 rounded-xl bg-mcm-surface border border-cyan-500/20 text-slate-200"
            >
              {SIM_NICKNAME_TRANSLATE_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
            <Button
              size="sm"
              variant="secondary"
              loading={translating}
              disabled={translating || creating}
              className="shrink-0"
              onClick={() => void handleTranslateNickname()}
            >
              {t('admin.simPlayers.translateButton')}
            </Button>
          </div>
          <p className="text-[11px] text-slate-500 -mt-1">{t('admin.simPlayers.translateHint')}</p>
          <select
            value={serverId}
            onChange={(e) => setServerId(e.target.value as GameServerId)}
            className="px-3 py-2 rounded-xl bg-mcm-surface border border-cyan-500/20 text-slate-200"
          >
            {GAME_SERVERS.map((s) => (
              <option key={s.id} value={s.id}>
                {s.icon} {t(`admin.simPlayers.servers.${s.id}`)}
              </option>
            ))}
          </select>
          <div className="flex flex-wrap gap-2">
            {MACHINE_OPTIONS.map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => toggleMachine(type)}
                className={`text-xs px-2 py-1 rounded-md border transition-colors ${
                  selectedMachines.includes(type)
                    ? 'border-cyan-400/50 bg-cyan-950/40 text-cyan-200'
                    : 'border-slate-600/40 text-slate-400 hover:border-cyan-500/30'
                }`}
              >
                {type}
              </button>
            ))}
          </div>
          <label className="flex items-center gap-2 text-sm text-slate-400">
            <input
              type="checkbox"
              checked={metaBotActive}
              onChange={(e) => setMetaBotActive(e.target.checked)}
              className="rounded border-cyan-500/30"
            />
            {t('admin.simPlayers.metaBot')}
          </label>
          <Button size="sm" loading={creating} onClick={() => void handleCreate()}>
            {t('admin.simPlayers.createButton')}
          </Button>
        </div>

        <div className="rounded-xl border border-cyan-500/10 bg-mcm-bg/40 p-4 flex flex-col gap-3 max-h-[32rem] overflow-y-auto">
          <h3 className="text-sm font-medium text-slate-300">{t('admin.simPlayers.bulkTitle')}</h3>
          <input
            type="number"
            min={1}
            max={100}
            value={bulkCount}
            onChange={(e) => setBulkCount(e.target.value)}
            placeholder={t('admin.simPlayers.bulkCount')}
            className="px-3 py-2 rounded-xl bg-mcm-surface border border-cyan-500/20 text-slate-200"
          />
          <select
            value={bulkServer}
            onChange={(e) => setBulkServer(e.target.value as GameServerId | '')}
            className="px-3 py-2 rounded-xl bg-mcm-surface border border-cyan-500/20 text-slate-200"
          >
            <option value="">{t('admin.simPlayers.bulkRandomServer')}</option>
            {GAME_SERVERS.map((s) => (
              <option key={s.id} value={s.id}>
                {s.icon} {t(`admin.simPlayers.servers.${s.id}`)}
              </option>
            ))}
          </select>
          <label className="text-xs text-slate-500 uppercase tracking-wider">
            {t('admin.simPlayers.bulkLanguage')}
          </label>
          <select
            value={bulkLanguage}
            onChange={(e) => setBulkLanguage(e.target.value as BulkNicknameLanguage)}
            className="px-3 py-2 rounded-xl bg-mcm-surface border border-cyan-500/20 text-slate-200"
          >
            {BULK_LANGUAGE_OPTIONS.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.id === 'none' ? t('admin.simPlayers.bulkLanguageNone') : opt.label}
              </option>
            ))}
          </select>
          <p className="text-[11px] text-slate-500 -mt-1">{t('admin.simPlayers.bulkLanguageHint')}</p>
          <div className="flex flex-wrap gap-2 text-xs">
            <button
              type="button"
              onClick={() => setBulkMachineMode('random')}
              className={`px-2 py-1 rounded-md border transition-colors ${
                bulkMachineMode === 'random'
                  ? 'border-cyan-400/50 bg-cyan-950/40 text-cyan-200'
                  : 'border-slate-600/40 text-slate-400'
              }`}
            >
              {t('admin.simPlayers.bulkMachinesRandom')}
            </button>
            <button
              type="button"
              onClick={() => setBulkMachineMode('fixed')}
              className={`px-2 py-1 rounded-md border transition-colors ${
                bulkMachineMode === 'fixed'
                  ? 'border-cyan-400/50 bg-cyan-950/40 text-cyan-200'
                  : 'border-slate-600/40 text-slate-400'
              }`}
            >
              {t('admin.simPlayers.bulkMachinesFixed')}
            </button>
            <button
              type="button"
              onClick={() => setBulkMachineMode('highProduction')}
              className={`px-2 py-1 rounded-md border transition-colors ${
                bulkMachineMode === 'highProduction'
                  ? 'border-cyan-400/50 bg-cyan-950/40 text-cyan-200'
                  : 'border-slate-600/40 text-slate-400'
              }`}
            >
              {t('admin.simPlayers.bulkMachinesHighProduction')}
            </button>
            <button
              type="button"
              onClick={() => setBulkMachineMode('highProductionRandom')}
              className={`px-2 py-1 rounded-md border transition-colors ${
                bulkMachineMode === 'highProductionRandom'
                  ? 'border-cyan-400/50 bg-cyan-950/40 text-cyan-200'
                  : 'border-slate-600/40 text-slate-400'
              }`}
            >
              {t('admin.simPlayers.bulkMachinesHighProductionRandom')}
            </button>
          </div>
          {bulkMachineMode === 'highProduction' && (
            <p className="text-[11px] text-cyan-400/70 -mt-1">
              {t('admin.simPlayers.bulkMachinesHighProductionHint')}
            </p>
          )}
          {bulkMachineMode === 'highProductionRandom' && (
            <p className="text-[11px] text-cyan-400/70 -mt-1">
              {t('admin.simPlayers.bulkMachinesHighProductionRandomHint')}
            </p>
          )}
          {bulkMachineMode === 'fixed' && (
            <div className="space-y-2 rounded-lg border border-cyan-500/10 bg-mcm-surface/40 p-2 max-h-40 overflow-y-auto">
              {MACHINE_GROUPS.map((group) => (
                <div key={group.line}>
                  <p className="text-[10px] uppercase tracking-wider text-slate-500 mb-1">
                    {group.label}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {group.types.map((type) => (
                      <button
                        key={type}
                        type="button"
                        onClick={() => toggleBulkMachine(type)}
                        className={`text-[10px] px-1.5 py-0.5 rounded-md border transition-colors ${
                          bulkSelectedMachines.includes(type)
                            ? 'border-cyan-400/50 bg-cyan-950/40 text-cyan-200'
                            : 'border-slate-600/40 text-slate-400 hover:border-cyan-500/30'
                        }`}
                      >
                        {type.replace(/^(Spark|Andromeda|Nebula|TitanGrid|VoidRunner|GenesisPrime)-/, '')}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
          <label className="flex items-center gap-2 text-sm text-slate-400">
            <input
              type="checkbox"
              checked={bulkMetaBotActive}
              onChange={(e) => setBulkMetaBotActive(e.target.checked)}
              className="rounded border-cyan-500/30"
            />
            {t('admin.simPlayers.metaBot')}
          </label>
          <Button size="sm" variant="secondary" onClick={() => void handleBulk()}>
            {t('admin.simPlayers.bulkPreviewButton')}
          </Button>
        </div>
      </div>

      {bulkDeleteOpen && (
        <ModalPortal>
          <div className="mcm-modal-shell items-center justify-center p-4">
            <button
              type="button"
              aria-label={t('ui.aria.close')}
              className="mcm-modal-overlay"
              onClick={closeBulkDeleteModal}
              disabled={bulkDeletePhase === 'deleting'}
            />
            <div
              role="dialog"
              aria-labelledby="bulk-delete-title"
              className="mcm-modal-panel relative z-10 flex flex-col w-full max-w-md mcm-glass rounded-2xl border border-red-500/30 shadow-xl"
            >
              <div className="shrink-0 px-5 pt-5 pb-3 border-b border-cyan-500/10">
                <h3 id="bulk-delete-title" className="font-display text-lg text-red-300">
                  {bulkDeletePhase === 'done'
                    ? t('admin.simPlayers.bulkDeleteDoneTitle')
                    : t('admin.simPlayers.bulkDeleteModalTitle')}
                </h3>
                {bulkDeletePhase === 'confirm' && (
                  <p className="text-sm text-slate-400 mt-2">
                    {t('admin.simPlayers.bulkDeleteConfirm', { count: bulkDeleteTargetIds.length })}
                  </p>
                )}
                {(bulkDeletePhase === 'deleting' || bulkDeletePhase === 'done') && (
                  <p className="text-xs text-slate-500 mt-2">
                    {t('admin.simPlayers.bulkDeleteProgressLabel', {
                      processed: bulkDeleteProgress.processed,
                      total: bulkDeleteProgress.total,
                    })}
                  </p>
                )}
              </div>

              <div className="px-5 py-4 flex flex-col gap-3">
                {(bulkDeletePhase === 'deleting' || bulkDeletePhase === 'done') && (
                  <>
                    <ProgressBar
                      value={bulkDeleteProgress.processed}
                      max={Math.max(1, bulkDeleteProgress.total)}
                      variant="red"
                      label={t('admin.simPlayers.bulkDeleteProgressBar')}
                      showValue
                    />
                    <p className="text-xs text-slate-400 text-center">
                      {t('admin.simPlayers.bulkDeleteProgressCount', {
                        deleted: bulkDeleteProgress.deleted,
                        failed: bulkDeleteProgress.failed,
                      })}
                    </p>
                  </>
                )}
                {bulkDeletePhase === 'confirm' && (
                  <p className="text-xs text-amber-400/80">
                    {t('admin.simPlayers.bulkDeleteModalWarning')}
                  </p>
                )}
              </div>

              <div className="shrink-0 flex flex-wrap gap-2 px-5 py-4 border-t border-cyan-500/10">
                {bulkDeletePhase === 'confirm' && (
                  <>
                    <Button variant="ghost" onClick={closeBulkDeleteModal}>
                      {t('ui.common.cancel')}
                    </Button>
                    <Button variant="danger" onClick={() => void runBulkDelete()}>
                      {t('admin.simPlayers.bulkDeleteConfirmButton', {
                        count: bulkDeleteTargetIds.length,
                      })}
                    </Button>
                  </>
                )}
                {bulkDeletePhase === 'deleting' && (
                  <Button variant="ghost" disabled loading>
                    {t('admin.simPlayers.bulkDeleteInProgress')}
                  </Button>
                )}
                {bulkDeletePhase === 'done' && (
                  <Button
                    className="ml-auto"
                    onClick={() => {
                      setBulkDeleteOpen(false);
                      setBulkDeleteTargetIds([]);
                      setBulkDeletePhase('confirm');
                    }}
                  >
                    {t('ui.common.close')}
                  </Button>
                )}
              </div>
            </div>
          </div>
        </ModalPortal>
      )}

      {bulkPreviewOpen && bulkPreview && (
        <ModalPortal>
          <div className="mcm-modal-shell items-center justify-center p-4">
            <button
              type="button"
              aria-label={t('ui.aria.close')}
              className="mcm-modal-overlay"
              onClick={() => {
                if (!bulking) {
                  setBulkPreviewOpen(false);
                }
              }}
            />
            <div
              role="dialog"
              aria-labelledby="bulk-preview-title"
              className="mcm-modal-panel relative z-10 flex flex-col w-full max-w-5xl max-h-[90vh] mcm-glass rounded-2xl border border-cyan-500/30 shadow-xl"
            >
              <div className="shrink-0 px-5 pt-5 pb-3 border-b border-cyan-500/10">
                <h3 id="bulk-preview-title" className="font-display text-lg text-mcm-cyan">
                  {t('admin.simPlayers.bulkPreviewTitle')}
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  {t('admin.simPlayers.bulkPreviewSubtitle', { count: bulkPreview.length })}
                </p>
                <p className="text-[11px] text-cyan-400/70 mt-1">{t('admin.simPlayers.bulkPreviewEditable')}</p>
              </div>
              <div className="flex-1 min-h-0 overflow-auto px-5 py-3">
                <table className="w-full text-sm border-separate border-spacing-y-1">
                  <thead>
                    <tr className="border-b border-cyan-500/10 text-left text-slate-400 text-xs uppercase tracking-wider">
                      <th className="py-2 pr-2 font-medium w-8">#</th>
                      <th className="py-2 pr-2 font-medium min-w-[8rem]">
                        {t('admin.simPlayers.table.nickname')}
                      </th>
                      <th className="py-2 pr-2 font-medium min-w-[7rem]">
                        {t('admin.simPlayers.table.server')}
                      </th>
                      <th className="py-2 pr-2 font-medium min-w-[12rem]">
                        {t('admin.simPlayers.table.machines')}
                      </th>
                      <th className="py-2 pr-2 font-medium w-24 text-right">
                        {t('admin.simPlayers.table.production')}
                      </th>
                      <th className="py-2 font-medium w-16 text-center">
                        {t('admin.simPlayers.table.metaBot')}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {bulkPreviewRows.map(({ row, index, production }, displayIndex) => (
                      <tr key={`preview-row-${row.nickname}-${index}`} className="align-top">
                        <td className="py-1 pr-2 text-slate-500">{displayIndex + 1}</td>
                        <td className="py-1 pr-2">
                          <input
                            type="text"
                            value={row.nickname}
                            maxLength={16}
                            onChange={(e) =>
                              updateBulkPreviewRow(index, { nickname: e.target.value })
                            }
                            className="w-full min-w-[7rem] px-2 py-1.5 rounded-lg bg-mcm-surface border border-cyan-500/20 text-slate-200 text-sm focus:outline-none focus:border-cyan-400/50"
                          />
                        </td>
                        <td className="py-1 pr-2">
                          <select
                            value={row.serverId}
                            onChange={(e) =>
                              updateBulkPreviewRow(index, {
                                serverId: e.target.value as GameServerId,
                              })
                            }
                            className="w-full min-w-[6.5rem] px-2 py-1.5 rounded-lg bg-mcm-surface border border-cyan-500/20 text-slate-200 text-sm focus:outline-none focus:border-cyan-400/50"
                          >
                            {GAME_SERVERS.map((s) => (
                              <option key={s.id} value={s.id}>
                                {s.icon} {t(`admin.simPlayers.servers.${s.id}`)}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="py-1 pr-2">
                          <details className="group rounded-lg border border-cyan-500/15 bg-mcm-surface/60">
                            <summary className="cursor-pointer list-none px-2 py-1.5 text-xs text-slate-300 select-none">
                              <span className="group-open:hidden">
                                {row.machineTypes.length
                                  ? row.machineTypes.join(', ')
                                  : t('admin.simPlayers.bulkPickMachines')}
                              </span>
                              <span className="hidden group-open:inline text-cyan-300/80">
                                {t('admin.simPlayers.bulkHideMachines')}
                              </span>
                            </summary>
                            <div className="px-2 pb-2 pt-1 flex flex-wrap gap-1 max-h-28 overflow-y-auto">
                              {ALL_SIM_MACHINE_TYPES.map((type) => (
                                <button
                                  key={type}
                                  type="button"
                                  onClick={() => togglePreviewMachine(index, type)}
                                  className={`text-[10px] px-1.5 py-0.5 rounded border transition-colors ${
                                    row.machineTypes.includes(type)
                                      ? 'border-cyan-400/50 bg-cyan-950/40 text-cyan-200'
                                      : 'border-slate-600/40 text-slate-500 hover:border-cyan-500/30'
                                  }`}
                                >
                                  {type.replace(
                                    /^(Spark|Andromeda|Nebula|TitanGrid|VoidRunner|GenesisPrime)-/,
                                    ''
                                  )}
                                </button>
                              ))}
                            </div>
                          </details>
                        </td>
                        <td className="py-1 pr-2 text-right font-mono text-xs text-cyan-300/90 whitespace-nowrap align-middle">
                          {production.toFixed(2)}
                        </td>
                        <td className="py-1 text-center">
                          <input
                            type="checkbox"
                            checked={row.metaBotActive}
                            onChange={(e) =>
                              updateBulkPreviewRow(index, { metaBotActive: e.target.checked })
                            }
                            className="rounded border-cyan-500/30"
                            aria-label={t('admin.simPlayers.metaBot')}
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="shrink-0 flex flex-wrap gap-2 px-5 py-4 border-t border-cyan-500/10">
                <Button
                  variant="ghost"
                  disabled={bulking}
                  onClick={() => setBulkPreviewOpen(false)}
                >
                  {t('ui.common.cancel')}
                </Button>
                <Button variant="secondary" disabled={bulking} onClick={handleRegenerateBulkPreview}>
                  {t('admin.simPlayers.bulkRegenerate')}
                </Button>
                <Button loading={bulking} onClick={() => void handleConfirmBulk()}>
                  {t('admin.simPlayers.bulkConfirmCreate', { count: bulkPreview.length })}
                </Button>
              </div>
            </div>
          </div>
        </ModalPortal>
      )}

      <div className="rounded-xl border border-cyan-500/10 overflow-hidden">
        {players.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-cyan-500/10 bg-mcm-bg/30 px-3 py-2">
            <span className="text-xs text-slate-400">
              {selectedCount
                ? t('admin.simPlayers.selectedCount', { count: selectedCount })
                : t('admin.simPlayers.selectHint')}
            </span>
            <Button
              size="sm"
              variant="danger"
              disabled={selectedCount === 0 || bulkDeleting}
              onClick={openBulkDeleteModal}
            >
              {t('admin.simPlayers.bulkDeleteButton', { count: selectedCount })}
            </Button>
          </div>
        )}
        <div className="max-h-72 overflow-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-cyan-500/10 text-left text-slate-400">
                <th className="px-3 py-2 font-medium w-10">
                  <input
                    ref={selectAllRef}
                    type="checkbox"
                    checked={allSelected}
                    disabled={loading || bulkDeleting || !players.length}
                    onChange={toggleSelectAll}
                    className="rounded border-cyan-500/30"
                    aria-label={t('admin.simPlayers.selectAll')}
                  />
                </th>
                <th className="px-3 py-2 font-medium">{t('admin.simPlayers.table.nickname')}</th>
                <th className="px-3 py-2 font-medium">{t('admin.simPlayers.table.server')}</th>
                <th className="px-3 py-2 font-medium">{t('admin.simPlayers.table.machines')}</th>
                <th className="px-3 py-2 font-medium">{t('admin.simPlayers.table.metaBot')}</th>
                <th className="px-3 py-2 font-medium">{t('admin.simPlayers.table.lastActive')}</th>
                <th className="px-3 py-2 font-medium">{t('admin.simPlayers.table.enabled')}</th>
                <th className="px-3 py-2 font-medium">{t('admin.simPlayers.table.actions')}</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={8} className="px-3 py-6 text-center text-slate-500">
                    {t('admin.simPlayers.loading')}
                  </td>
                </tr>
              ) : players.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-3 py-6 text-center text-slate-500">
                    {t('admin.simPlayers.empty')}
                  </td>
                </tr>
              ) : (
                players.map((player) => (
                  <tr
                    key={player.id}
                    className={`border-b border-cyan-500/5 hover:bg-cyan-950/20 ${
                      selectedIds.has(player.id) ? 'bg-cyan-950/25' : ''
                    }`}
                  >
                    <td className="px-3 py-2">
                      <input
                        type="checkbox"
                        checked={selectedIds.has(player.id)}
                        disabled={bulkDeleting || busyId === player.id}
                        onChange={() => toggleSelectOne(player.id)}
                        className="rounded border-cyan-500/30"
                        aria-label={t('admin.simPlayers.selectRow', { nickname: player.nickname })}
                      />
                    </td>
                    <td className="px-3 py-2 text-slate-200">{player.nickname}</td>
                    <td className="px-3 py-2 text-slate-400">
                      {t(`admin.simPlayers.servers.${player.serverId}`)}
                    </td>
                    <td className="px-3 py-2 text-slate-400 text-xs">
                      {player.machineTypes.join(', ')}
                    </td>
                    <td className="px-3 py-2 text-slate-400">
                      {player.metaBotActive ? t('admin.yes') : t('admin.no')}
                    </td>
                    <td className="px-3 py-2 text-slate-500 text-xs">
                      {formatDate(player.lastActiveAt)}
                    </td>
                    <td className="px-3 py-2">
                      <button
                        type="button"
                        disabled={busyId === player.id}
                        onClick={() => void handleToggle(player)}
                        className={`text-xs px-2 py-1 rounded-md border ${
                          player.enabled
                            ? 'border-emerald-500/30 text-emerald-300'
                            : 'border-slate-600/40 text-slate-500'
                        }`}
                      >
                        {player.enabled
                          ? t('admin.simPlayers.enabled')
                          : t('admin.simPlayers.disabled')}
                      </button>
                    </td>
                    <td className="px-3 py-2">
                      <Button
                        size="sm"
                        variant="danger"
                        loading={busyId === player.id}
                        disabled={bulkDeleting}
                        onClick={() => void handleDelete(player)}
                      >
                        {t('admin.simPlayers.delete')}
                      </Button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
};
