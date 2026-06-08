import React, { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '../Button';
import { GAME_SERVERS, type GameServerId } from '../../config/gameServers';
import { MACHINE_CONFIGS } from '../../config/machines';
import { cloudFunctionsService } from '../../services/cloudFunctionsService';
import type { SimPlayer } from '../../types/simPlayers';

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

function formatDate(ts: number): string {
  if (!ts) return '—';
  return new Date(ts).toLocaleString();
}

export const SimPlayersPanel: React.FC = () => {
  const { t } = useTranslation();
  const [players, setPlayers] = useState<SimPlayer[]>([]);
  const [countsByServer, setCountsByServer] = useState<Record<GameServerId, number>>({
    asia: 0,
    europe: 0,
    latam: 0,
  });
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [bulking, setBulking] = useState(false);

  const [nickname, setNickname] = useState('');
  const [serverId, setServerId] = useState<GameServerId>('asia');
  const [selectedMachines, setSelectedMachines] = useState<string[]>(['Spark-V1']);
  const [metaBotActive, setMetaBotActive] = useState(false);

  const [bulkCount, setBulkCount] = useState('10');
  const [bulkServer, setBulkServer] = useState<GameServerId | ''>('');
  const [bulkPrefix, setBulkPrefix] = useState('miner');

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
    setCountsByServer(res.data.countsByServer);
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadPlayers();
  }, [loadPlayers]);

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

  const handleBulk = async () => {
    const count = Math.floor(Number(bulkCount));
    if (!Number.isFinite(count) || count < 1 || count > 100) {
      setActionMessage({ type: 'error', text: t('admin.simPlayers.errors.invalidCount') });
      return;
    }
    if (!window.confirm(t('admin.simPlayers.bulkConfirm', { count }))) return;

    setBulking(true);
    setActionMessage(null);
    const res = await cloudFunctionsService.bulkCreateSimPlayers({
      count,
      serverId: bulkServer || undefined,
      namePrefix: bulkPrefix.trim() || undefined,
    });
    setBulking(false);
    if (!res.success) {
      setActionMessage({
        type: 'error',
        text: res.error ?? res.message ?? t('admin.simPlayers.errors.bulkFailed'),
      });
      return;
    }
    setActionMessage({
      type: 'success',
      text: t('admin.simPlayers.bulkSuccess', { count: res.data?.count ?? count }),
    });
    await loadPlayers();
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
    setActionMessage({ type: 'success', text: t('admin.simPlayers.deleteSuccess') });
    await loadPlayers();
  };

  return (
    <section className="shrink-0 flex flex-col gap-4 rounded-2xl border border-cyan-500/15 bg-mcm-surface/60 p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-lg text-mcm-cyan">{t('admin.simPlayers.title')}</h2>
          <p className="text-xs text-slate-500 mt-1">{t('admin.simPlayers.subtitle')}</p>
        </div>
        <div className="flex flex-wrap gap-2 text-xs">
          {GAME_SERVERS.map((s) => (
            <span
              key={s.id}
              className="rounded-md border border-cyan-500/20 bg-mcm-bg/50 px-2 py-1 text-slate-300"
            >
              {s.icon} {t(`admin.simPlayers.servers.${s.id}`)}: {countsByServer[s.id]}
            </span>
          ))}
        </div>
      </div>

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

        <div className="rounded-xl border border-cyan-500/10 bg-mcm-bg/40 p-4 flex flex-col gap-3">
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
          <input
            type="text"
            value={bulkPrefix}
            onChange={(e) => setBulkPrefix(e.target.value)}
            placeholder={t('admin.simPlayers.bulkPrefix')}
            className="px-3 py-2 rounded-xl bg-mcm-surface border border-cyan-500/20 text-slate-200"
          />
          <Button size="sm" variant="secondary" loading={bulking} onClick={() => void handleBulk()}>
            {t('admin.simPlayers.bulkButton')}
          </Button>
        </div>
      </div>

      <div className="rounded-xl border border-cyan-500/10 overflow-hidden">
        <div className="max-h-72 overflow-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-cyan-500/10 text-left text-slate-400">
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
                  <td colSpan={7} className="px-3 py-6 text-center text-slate-500">
                    {t('admin.simPlayers.loading')}
                  </td>
                </tr>
              ) : players.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-3 py-6 text-center text-slate-500">
                    {t('admin.simPlayers.empty')}
                  </td>
                </tr>
              ) : (
                players.map((player) => (
                  <tr key={player.id} className="border-b border-cyan-500/5 hover:bg-cyan-950/20">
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
