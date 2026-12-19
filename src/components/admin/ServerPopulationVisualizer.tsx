import React, { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { GAME_SERVERS, type GameServerId } from '../../config/gameServers';
import type { ServerPopulationStats } from '../../types/simPlayers';

interface ServerPopulationVisualizerProps {
  population: ServerPopulationStats;
}

function barWidthPercent(total: number, maxTotal: number): number {
  if (maxTotal <= 0) return 0;
  return Math.max(4, Math.round((total / maxTotal) * 100));
}

export const ServerPopulationVisualizer: React.FC<ServerPopulationVisualizerProps> = ({
  population,
}) => {
  const { t } = useTranslation();

  const maxServerTotal = useMemo(
    () => Math.max(...GAME_SERVERS.map((s) => population.byServer[s.id].total), 1),
    [population.byServer]
  );

  return (
    <div className="rounded-xl border border-cyan-500/15 bg-mcm-bg/40 p-4 flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h3 className="text-sm font-medium text-slate-200">
            {t('admin.simPlayers.population.title')}
          </h3>
          <p className="text-[11px] text-slate-500 mt-0.5">
            {t('admin.simPlayers.population.subtitle')}
          </p>
        </div>
        <div className="text-right">
          <p className="text-xs text-slate-400">{t('admin.simPlayers.population.totalFarms')}</p>
          <p className="font-mono text-lg text-cyan-300">{population.totalListedFarms}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {GAME_SERVERS.map((server) => {
          const stats = population.byServer[server.id as GameServerId];
          const barWidth = barWidthPercent(stats.total, maxServerTotal);
          const realPercent =
            stats.total > 0 ? Math.round((stats.real / stats.total) * 100) : 0;

          return (
            <div
              key={server.id}
              className="rounded-lg border border-cyan-500/10 bg-mcm-surface/50 p-3 flex flex-col gap-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm text-slate-200">
                  {server.icon} {t(`admin.simPlayers.servers.${server.id}`)}
                </span>
                <span className="font-mono text-sm text-cyan-300">{stats.total}</span>
              </div>

              <div
                className="h-2 rounded-full bg-slate-800/80 overflow-hidden"
                role="presentation"
              >
                <div className="h-full flex">
                  <div
                    className="h-full bg-emerald-500/70 transition-all"
                    style={{ width: `${(barWidth * realPercent) / 100}%` }}
                  />
                  <div
                    className="h-full bg-violet-500/60 transition-all"
                    style={{ width: `${(barWidth * (100 - realPercent)) / 100}%` }}
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-slate-500">
                <span>
                  <span className="inline-block w-2 h-2 rounded-full bg-emerald-500/70 mr-1 align-middle" />
                  {t('admin.simPlayers.population.real', { count: stats.real })}
                </span>
                <span>
                  <span className="inline-block w-2 h-2 rounded-full bg-violet-500/60 mr-1 align-middle" />
                  {t('admin.simPlayers.population.sim', { count: stats.sim })}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex flex-wrap gap-4 pt-1 border-t border-cyan-500/10 text-xs text-slate-400">
        <span>
          {t('admin.simPlayers.population.uniqueReal', {
            count: population.uniqueRealPlayers,
          })}
        </span>
        <span>
          {t('admin.simPlayers.population.totalSim', {
            count: population.totalSimPlayers,
          })}
        </span>
      </div>
    </div>
  );
};
