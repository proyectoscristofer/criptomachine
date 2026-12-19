import React, { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ModalPortal } from '../ui/ModalPortal';
import { Button } from '../Button';
import { GAME_SERVERS, type GameServerId } from '../../config/gameServers';
import { cloudFunctionsService } from '../../services/cloudFunctionsService';
import type { ServerLeaderboardData, ServerLeaderboardEntry } from '../../types';
import { SERVER_LEADERBOARD_TOP_N } from '../../config/leaderboard';

interface ServerLeaderboardModalProps {
  serverId: GameServerId;
  onClose: () => void;
  onVisitFarm?: (nickname: string) => void;
}

function rankBadgeClass(rank: number): string {
  if (rank === 1) return 'text-amber-300';
  if (rank === 2) return 'text-slate-200';
  if (rank === 3) return 'text-orange-400/90';
  return 'text-slate-500';
}

export const ServerLeaderboardModal: React.FC<ServerLeaderboardModalProps> = ({
  serverId,
  onClose,
  onVisitFarm,
}) => {
  const { t } = useTranslation();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<ServerLeaderboardData | null>(null);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      setError(null);
      setData(null);

      const res = await cloudFunctionsService.getServerLeaderboard(serverId);
      if (cancelled) return;

      setLoading(false);
      if (res.success && res.data) {
        setData(res.data);
        return;
      }
      setError(res.error ?? res.message ?? t('leaderboard.errors.loadFailed'));
    };

    void load();
    return () => {
      cancelled = true;
    };
  }, [serverId, t]);

  const serverMeta = GAME_SERVERS.find((s) => s.id === serverId);
  const serverName = t(`gates.serverSelection.servers.${serverId}.name`);
  const visibleEntries = useMemo(
    () => data?.entries.slice(0, SERVER_LEADERBOARD_TOP_N) ?? [],
    [data?.entries]
  );

  const handleVisit = (entry: ServerLeaderboardEntry) => {
    onVisitFarm?.(entry.nickname);
    onClose();
  };

  const handleRetry = () => {
    setLoading(true);
    setError(null);
    setData(null);
    void cloudFunctionsService.getServerLeaderboard(serverId).then((res) => {
      setLoading(false);
      if (res.success && res.data) {
        setData(res.data);
        return;
      }
      setError(res.error ?? res.message ?? t('leaderboard.errors.loadFailed'));
    });
  };

  return (
    <ModalPortal>
      <div className="mcm-modal-shell items-center justify-center p-4">
        <button
          type="button"
          aria-label={t('ui.aria.close')}
          className="mcm-modal-overlay"
          onClick={onClose}
        />
        <div
          role="dialog"
          aria-labelledby="server-leaderboard-title"
          className="mcm-modal-panel relative z-10 flex flex-col w-full max-w-lg max-h-[85vh] mcm-glass rounded-2xl border border-cyan-500/30 shadow-xl"
        >
          <div className="shrink-0 px-5 pt-5 pb-3 border-b border-cyan-500/10">
            <div>
              <h3 id="server-leaderboard-title" className="font-display text-lg text-mcm-cyan">
                {t('leaderboard.title')}
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                {serverMeta?.icon} {serverName} · {t('leaderboard.subtitle')}
              </p>
            </div>
            {data != null && (
              <p className="text-[11px] text-slate-600 mt-2">
                {t('leaderboard.totalPlayers', { count: data.totalPlayers })}
              </p>
            )}
          </div>

          <div className="flex-1 min-h-0 overflow-auto px-5 py-3">
            {loading && (
              <p className="text-sm text-slate-500 text-center py-8">{t('leaderboard.loading')}</p>
            )}
            {!loading && error && (
              <div className="text-center py-6 space-y-3">
                <p className="text-sm text-red-400">{error}</p>
                <Button size="sm" variant="secondary" onClick={handleRetry}>
                  {t('leaderboard.retry')}
                </Button>
              </div>
            )}
            {!loading && !error && data && visibleEntries.length === 0 && (
              <p className="text-sm text-slate-500 text-center py-8">{t('leaderboard.empty')}</p>
            )}
            {!loading && !error && data && visibleEntries.length > 0 && (
              <table className="w-full text-sm border-separate border-spacing-y-1">
                <thead>
                  <tr className="text-left text-slate-400 text-[10px] uppercase tracking-wider">
                    <th className="py-1.5 pr-2 font-medium w-8">#</th>
                    <th className="py-1.5 pr-2 font-medium">{t('leaderboard.colNickname')}</th>
                    <th className="py-1.5 pr-2 font-medium text-right">
                      {t('leaderboard.colProduction')}
                    </th>
                    <th className="py-1.5 font-medium text-center w-10">
                      {t('leaderboard.colMachines')}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {visibleEntries.map((entry) => (
                    <tr key={entry.nickname} className="group align-middle">
                      <td className={`py-1 pr-2 font-mono font-bold text-xs ${rankBadgeClass(entry.rank)}`}>
                        {entry.rank}
                      </td>
                      <td className="py-1 pr-2 min-w-0">
                        <button
                          type="button"
                          onClick={() => handleVisit(entry)}
                          className="text-left w-full truncate font-medium text-slate-200 hover:text-cyan-300 transition-colors"
                          title={entry.nickname}
                        >
                          {entry.nickname}
                        </button>
                      </td>
                      <td className="py-1 pr-2 text-right font-mono text-cyan-300/90 text-xs whitespace-nowrap">
                        {entry.totalProduction.toFixed(2)}
                      </td>
                      <td className="py-1 text-center font-mono text-slate-400 text-xs">
                        {entry.machineCount}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          <div className="shrink-0 flex justify-end gap-2 px-5 py-4 border-t border-cyan-500/10">
            <Button variant="ghost" onClick={onClose}>
              {t('ui.common.close')}
            </Button>
          </div>
        </div>
      </div>
    </ModalPortal>
  );
};
