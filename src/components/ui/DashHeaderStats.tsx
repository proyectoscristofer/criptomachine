import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { ASIC } from '../../types';
import { DashStatsModal, type DashStatId } from './DashStatsModal';

interface DashHeaderStatsProps {
  production: number;
  energyCost: number;
  activeMachines: number;
  asics?: ASIC[];
  productionHint?: string;
}

export const DashHeaderStats: React.FC<DashHeaderStatsProps> = (props) => {
  const { t } = useTranslation();
  const [openStat, setOpenStat] = useState<DashStatId | null>(null);

  const open = (id: DashStatId) => setOpenStat(id);

  return (
    <>
      <div className="mcm-dash-header-stats flex items-center gap-1 sm:gap-1.5 shrink-0">
        <StatIcon
          icon="📈"
          value={`${props.production.toFixed(1)}`}
          label={t('dashboard.totalProduction')}
          accent="cyan"
          active={openStat === 'production'}
          onPress={() => open('production')}
        />
        <StatIcon
          icon="⚡"
          value={`${props.energyCost.toFixed(1)}`}
          label={t('dashboard.energyCost')}
          accent="purple"
          active={openStat === 'energy'}
          onPress={() => open('energy')}
        />
        <StatIcon
          icon="🖥️"
          value={String(props.activeMachines)}
          label={t('dashboard.activeMachines')}
          accent="green"
          active={openStat === 'machines'}
          onPress={() => open('machines')}
        />
      </div>

      <DashStatsModal
        open={openStat !== null}
        stat={openStat}
        production={props.production}
        energyCost={props.energyCost}
        activeMachines={props.activeMachines}
        asics={props.asics}
        productionHint={props.productionHint}
        onClose={() => setOpenStat(null)}
      />
    </>
  );
};

function StatIcon({
  icon,
  value,
  label,
  accent,
  active,
  onPress,
}: {
  icon: string;
  value: string;
  label: string;
  accent: 'cyan' | 'purple' | 'green';
  active: boolean;
  onPress: () => void;
}) {
  const border =
    accent === 'cyan'
      ? active
        ? 'border-cyan-400/70 ring-1 ring-cyan-400/40 shadow-[0_0_12px_rgba(34,211,238,0.25)]'
        : 'border-cyan-500/30'
      : accent === 'purple'
        ? active
          ? 'border-purple-400/70 ring-1 ring-purple-400/40 shadow-[0_0_12px_rgba(168,85,247,0.25)]'
          : 'border-purple-500/30'
        : active
          ? 'border-emerald-400/70 ring-1 ring-emerald-400/40 shadow-[0_0_12px_rgba(52,211,153,0.25)]'
          : 'border-emerald-500/30';
  const text =
    accent === 'cyan'
      ? 'text-cyan-400'
      : accent === 'purple'
        ? 'text-purple-400'
        : 'text-emerald-400';

  return (
    <button
      type="button"
      className={`mcm-stat-icon flex flex-col items-center justify-center rounded-lg border bg-black/50 px-1.5 py-1 min-w-[2.35rem] transition-all ${border}`}
      aria-label={`${label}: ${value}. Abrir estadísticas`}
      aria-expanded={active}
      onClick={onPress}
    >
      <span className="text-sm leading-none" aria-hidden>
        {icon}
      </span>
      <span className={`text-[9px] font-mono font-bold leading-tight mt-0.5 ${text}`}>{value}</span>
    </button>
  );
}
