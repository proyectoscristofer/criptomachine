import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from './Button';
import { Badge } from './ui/Badge';
import { ProgressBar } from './ui/ProgressBar';
import { CardParticleField } from './effects/CardParticleField';
import { HashDayCounter } from './effects/HashDayCounter';
import {
  EvolutionFusionModal,
  type EvolutionFusionState,
} from './EvolutionFusionModal';
import {
  getMachineImage,
  getMachineTierIndex,
  getMachineLine,
  getSeriesMetaForType,
  getEvolutionTarget,
} from '../config/machineLines';
import { MachineCrossfadeImage } from './MachineCrossfadeImage';
import { getCardTheme } from '../config/machineCardThemes';
import { MachineHeroBackground } from './MachineHeroBackground';
import { getMachineDetailStats, getMachineDisplayName, getTierLabel } from '../utils/machineStats';
import { getMaxDurability, WEAR_PER_CLAIM } from '../utils/asicEconomy';
import { REPAIR_CYCLE_DAYS } from '../config/machineBalance';
import { useSound } from '../context/SoundContext';
import { useToast } from '../context/ToastContext';
import { cloudFunctionsService } from '../services/cloudFunctionsService';
import { getFragmentCardImageById } from '../config/fragmentCardAssets';
import { ModalPortal } from './ui/ModalPortal';
import { useMobileModal } from '../hooks/useMobileModal';
import { translateServerMessage } from '../utils/translateServerMessage';
import type { ASIC, Farm, MachineType } from '../types';

interface MachineDetailModalProps {
  machine: ASIC | null;
  farmData: Farm | null;
  fragments?: Record<string, number>;
  userBalance?: number;
  onClose: () => void;
  onEvolved?: () => void;
  onSell?: (machine: ASIC) => void;
  onTransfer?: (machine: ASIC) => void;
  onStoreToInventory?: (machine: ASIC) => void;
}

export const MachineDetailModal: React.FC<MachineDetailModalProps> = ({
  machine,
  farmData,
  fragments,
  userBalance,
  onClose,
  onEvolved,
  onSell,
  onTransfer,
  onStoreToInventory,
}) => {
  const { t } = useTranslation();
  const { play } = useSound();
  const { showToast } = useToast();
  const isMobileModal = useMobileModal();
  const [evolving, setEvolving] = useState(false);
  const [fusion, setFusion] = useState<EvolutionFusionState | null>(null);
  const open = machine !== null;

  useEffect(() => {
    if (!open) return;
    void play('tab');
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose, play]);

  const handleStartSell = () => {
    if (!machine || machine.disasterPaused) return;
    onSell?.(machine);
    onClose();
  };

  const handleStartTransfer = () => {
    if (!machine || machine.disasterPaused) return;
    onTransfer?.(machine);
    onClose();
  };

  const handleStoreToInventory = () => {
    if (!machine || machine.disasterPaused) return;
    onStoreToInventory?.(machine);
    onClose();
  };

  const handleEvolve = async () => {
    if (!machine) return;
    const toType = getEvolutionTarget(machine.type);
    if (!toType) return;

    setEvolving(true);
    try {
      const result = await cloudFunctionsService.fuseMachines(machine.type as MachineType);
      if (result.success) {
        setFusion({
          fromType: machine.type,
          toType,
          fromName: getMachineDisplayName(machine.type),
          toName: getMachineDisplayName(toType),
          line: getMachineLine(machine.type) ?? 'andromeda',
        });
      } else {
        void play('error');
        showToast(translateServerMessage(result.error || result.message), 'error');
      }
    } finally {
      setEvolving(false);
    }
  };

  const handleFusionClose = () => {
    setFusion(null);
    onEvolved?.();
    onClose();
  };

  if (!machine) {
    return <EvolutionFusionModal fusion={fusion} onClose={handleFusionClose} />;
  }

  const line = getMachineLine(machine.type) ?? 'andromeda';
  const seriesMeta = getSeriesMetaForType(machine.type);
  const tier = getMachineTierIndex(machine.type);
  const theme = getCardTheme(tier, machine.status, line);
  const stats = getMachineDetailStats(machine, farmData, fragments, userBalance);
  const hasSprite = Boolean(getMachineImage(machine.type, { dirty: false }));

  const maxDurability = getMaxDurability(machine);
  const durabilityPct = (machine.durability / maxDurability) * 100;

  const statRows: Array<{
    label: string;
    value: string;
    accent?: boolean;
    mono?: boolean;
  }> = [
    { label: t('machine.detail.totalProduced'), value: `${stats.totalEarned.toFixed(2)} MCM`, accent: true },
    { label: t('machine.detail.daysOperating'), value: `${stats.daysOwned} ${t('machine.detail.days')}` },
    { label: t('machine.detail.netProfitPerDay'), value: `${stats.netDaily.toFixed(2)} MCM` },
    ...(stats.repairPenaltyCount > 0
      ? [
          {
            label: t('machine.detail.repairPenalty'),
            value: `−${(100 - stats.profitMultiplier * 100).toFixed(1)}% (${stats.repairPenaltyCount}×)`,
          },
        ]
      : []),
    ...(stats.maxDurabilityPenaltyCount > 0
      ? [
          {
            label: t('machine.detail.maxDurability'),
            value: `${stats.maxDurability.toFixed(1)}% (−${(100 - stats.maxDurability).toFixed(1)}% · ${stats.maxDurabilityPenaltyCount}×)`,
          },
        ]
      : []),
    { label: t('machine.detail.wearPerClaim'), value: `−${WEAR_PER_CLAIM.toFixed(1)} pts` },
    {
      label: t('machine.detail.daysUntilMaintenance'),
      value:
        stats.daysUntilBroken <= 0
          ? t('machine.detail.requiresRepair')
          : t('machine.detail.claimsRemaining', { count: stats.daysUntilBroken }),
    },
    {
      label: t('machine.detail.nextReward'),
      value: stats.canClaimNow
        ? t('machine.detail.availableNow')
        : stats.claimBlockReason
          ? stats.claimBlockReason
          : t('machine.detail.inHours', { hours: stats.hoursUntilNextClaim }),
    },
    ...(stats.prepaidEnergyDays > 1
      ? [
          {
            label: t('machine.detail.prepaidEnergy'),
            value: t('machine.detail.prepaidDays', { days: stats.prepaidEnergyDays }),
          },
        ]
      : []),
    {
      label: t('machine.detail.repairCost'),
      value: t('machine.detail.repairCostValue', { cost: stats.repairCost, days: REPAIR_CYCLE_DAYS }),
    },
    ...(stats.daysUntilRepairDue != null
      ? [{ label: t('machine.detail.repairCycle'), value: t('machine.detail.repairCycleRemaining', { days: stats.daysUntilRepairDue }) }]
      : []),
    { label: t('machine.detail.unitId'), value: machine.id.slice(-12), mono: true },
  ];

  const panelClassName = `mcm-modal-panel mcm-farm-detail-panel w-full sm:max-w-3xl rounded-t-3xl sm:rounded-2xl border ${theme.shell} ${theme.ring ?? ''} shadow-2xl`;
  const panelStyle = { '--card-glow': theme.glowRgb } as React.CSSProperties;
  const stopBubble = (e: React.MouseEvent) => e.stopPropagation();

  const infoContent = (
    <>
      <div>
        <h2 id="machine-modal-title" className={`font-display text-xl sm:text-2xl font-bold ${theme.title}`}>
          {getMachineDisplayName(machine.type)}
        </h2>
        <p className="text-slate-500 text-sm mt-1">{theme.subtitle}</p>
      </div>

      <div className="mt-4">
        <ProgressBar
          value={machine.durability}
          max={maxDurability}
          label={t('machine.detail.currentDurability')}
          variant={durabilityPct > 50 ? 'green' : durabilityPct > 20 ? 'yellow' : 'red'}
        />
      </div>

      {machine.status === 'active' && (
        <div className="mt-4 rounded-2xl bg-white/[0.03] border border-white/5 px-4 py-3">
          <HashDayCounter
            lastClaim={machine.lastClaim}
            dailyProduction={machine.production}
            active
            particleColors={theme.particles}
            size="md"
          />
        </div>
      )}

      <div className="space-y-2 mt-4">
        {statRows.map((row) => (
          <div
            key={row.label}
            className="flex justify-between items-center gap-3 py-2 px-3 rounded-xl bg-white/[0.04] border border-white/5"
          >
            <span className="text-slate-500 text-xs">{row.label}</span>
            <span
              className={`text-sm font-mono text-right ${
                row.accent ? 'text-cyan-400 font-bold' : 'text-slate-200'
              } ${row.mono ? 'text-[10px] break-all max-w-[50%]' : ''}`}
            >
              {row.value}
            </span>
          </div>
        ))}
      </div>

      <div
        className={`mt-4 rounded-2xl p-4 border ${
          stats.evolutionPossible
            ? 'border-emerald-500/40 bg-emerald-500/10'
            : 'border-slate-600/40 bg-white/[0.03]'
        }`}
      >
        <div className="flex items-start justify-between gap-3 mb-2">
          <h3 className="font-display font-bold text-white text-sm">
            {t('machine.detail.evolution')} {seriesMeta?.label ?? (line === 'nebula' ? 'NEBULA' : 'ANDROMEDA')}
          </h3>
          <Badge variant={stats.evolutionPossible ? 'green' : 'neutral'}>
            {stats.evolutionPossible ? t('machine.detail.available') : t('machine.detail.notAvailable')}
          </Badge>
        </div>
        <p className="text-slate-400 text-xs leading-relaxed">{stats.evolutionReason}</p>
        {stats.evolutionTarget && (
          <p className="text-emerald-400/90 text-xs mt-2 font-mono">→ {stats.evolutionTarget}</p>
        )}
        {stats.evolutionCost > 0 && (
          <p className="text-amber-300/90 text-xs mt-1 font-mono">
            {t('machine.detail.evolutionCost', { cost: stats.evolutionCost })}
          </p>
        )}
        {stats.fragmentId && stats.fragmentLabel && (
          <div className="mt-3 pt-3 border-t border-white/5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] uppercase tracking-wider text-slate-500">{t('machine.detail.activeUnits')}</span>
              <Badge variant={stats.sameTierCount >= 2 ? 'green' : 'neutral'}>
                {stats.sameTierCount}/2
              </Badge>
            </div>
            <div className="flex items-center gap-3">
              <div className="relative shrink-0 w-14 h-[72px] rounded-lg overflow-hidden border border-white/10 bg-black/40">
                <img
                  src={getFragmentCardImageById(stats.fragmentId)}
                  alt=""
                  className="w-full h-full object-cover"
                  draggable={false}
                  aria-hidden
                />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-[10px] uppercase tracking-wider text-slate-500 mb-0.5">{t('machine.detail.fragments')}</p>
                <p className="text-xs text-slate-300 font-display truncate">{stats.fragmentLabel}</p>
                <div className="flex items-center justify-between gap-2 mt-1.5">
                  <span className="text-[10px] text-slate-500">{t('machine.detail.forEvolution')}</span>
                  <Badge variant={stats.fragmentsReady ? 'green' : 'neutral'}>
                    {stats.fragmentOwned}/{stats.fragmentRequired}
                  </Badge>
                </div>
              </div>
            </div>
          </div>
        )}
        {!stats.evolutionPossible && stats.sameTierCount > 0 && !stats.fragmentId && (
          <p className="text-slate-500 text-[10px] mt-2">
            {t('machine.stats.sameTierCount', { count: stats.sameTierCount })}
          </p>
        )}
        {stats.evolutionPossible && (
          <Button fullWidth variant="success" className="mt-4" loading={evolving} onClick={handleEvolve}>
            {t('machine.detail.evolveButton', { target: stats.evolutionTarget })}
          </Button>
        )}
      </div>
    </>
  );

  const visualActions = (
    <div className="shrink-0 p-3 space-y-2 border-t border-white/10 bg-black/50">
      {onSell && (
        <Button
          fullWidth
          variant="secondary"
          size="sm"
          className="border-amber-500/30 text-amber-200/90 hover:border-amber-500/50"
          onClick={handleStartSell}
          disabled={!!machine.disasterPaused}
        >
          {t('machine.detail.sell')}
        </Button>
      )}
      {onStoreToInventory && (
        <Button
          fullWidth
          variant="secondary"
          size="sm"
          className="border-violet-500/30 text-violet-200/90 hover:border-violet-500/50"
          onClick={handleStoreToInventory}
          disabled={!!machine.disasterPaused}
        >
          {t('inventory.machines.store')}
        </Button>
      )}
      <Button
        fullWidth
        variant="secondary"
        size="sm"
        className="border-cyan-500/30 text-cyan-200/90 hover:border-cyan-500/50"
        onClick={handleStartTransfer}
        disabled={!!machine.disasterPaused || !onTransfer}
      >
        {t('machine.detail.send')}
      </Button>
      {machine.disasterPaused && (onSell || onTransfer) && (
        <p className="text-[9px] text-slate-500 text-center leading-tight">
          {t('machine.detail.resumeToSell')}
        </p>
      )}
      <Button variant="ghost" fullWidth size="sm" onClick={onClose}>
        {t('machine.detail.close')}
      </Button>
    </div>
  );

  const panelBody = (
    <div className="mcm-farm-detail-split flex flex-row min-h-0 flex-1 h-full">
      <aside
        className={`mcm-farm-detail-visual relative flex flex-col w-[38%] min-w-[9rem] max-w-[14rem] shrink-0 border-r border-white/5 overflow-hidden ${theme.hero}`}
      >
        <div className="relative flex-1 min-h-[10rem]">
          <MachineHeroBackground line={line} theme={theme} />
          {!isMobileModal && (
            <CardParticleField
              colors={theme.particles}
              seed={`modal-${machine.id}`}
              active
              density={35 + tier * 6}
            />
          )}
          <div className={`absolute inset-0 mcm-card-grid tier-${tier} opacity-10`} aria-hidden />
          <div className="absolute top-3 left-3 z-10 flex flex-col gap-1.5">
            <Badge
              variant={
                machine.status === 'active'
                  ? 'green'
                  : machine.status === 'maintenance'
                    ? 'amber'
                    : 'red'
              }
            >
              {machine.status === 'active'
                ? t('machine.status.active')
                : machine.status === 'maintenance'
                  ? t('machine.status.maintenance')
                  : machine.status === 'offline'
                    ? t('machine.status.offline')
                    : t('machine.status.broken')}
            </Badge>
            <Badge variant="neutral">{getTierLabel(tier, line)}</Badge>
          </div>
          <div
            className="mcm-card-glow-floor absolute bottom-8 left-1/2 -translate-x-1/2 w-4/5 h-16 rounded-full blur-3xl pointer-events-none"
            style={{ background: `rgba(${theme.glowRgb}, 0.4)` }}
          />
          {hasSprite && (
            <div className="absolute inset-0 z-[5] flex items-center justify-center p-3 pt-12 pointer-events-none">
              <MachineCrossfadeImage
                machine={machine}
                className="h-full w-full max-h-[min(72%,14rem)]"
                imgClassName="h-full w-full object-contain object-center drop-shadow-[0_12px_40px_rgba(var(--card-glow),0.6)]"
              />
            </div>
          )}
        </div>
        {visualActions}
      </aside>

      <div className="mcm-farm-detail-main flex flex-col flex-1 min-w-0 min-h-0 bg-black/40">
        <div className="mcm-modal-panel-scroll flex-1 min-h-0 p-4 sm:p-5">{infoContent}</div>
      </div>
    </div>
  );

  return (
    <>
      <ModalPortal>
        <AnimatePresence mode="wait">
          <div key={machine.id} className="mcm-modal-shell sm:items-center sm:p-4">
        {isMobileModal ? (
          <button type="button" aria-label={t('ui.aria.close')} className="mcm-modal-overlay" onClick={onClose} />
        ) : (
          <motion.button
            type="button"
            aria-label={t('ui.aria.close')}
            className="mcm-modal-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
        )}

        {isMobileModal ? (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="machine-modal-title"
            className={panelClassName}
            style={panelStyle}
            onClick={stopBubble}
          >
            <button
              type="button"
              onClick={onClose}
              className="absolute top-3 right-3 z-30 w-9 h-9 rounded-full bg-black/50 border border-white/20 text-white/80 hover:text-white flex items-center justify-center text-lg"
            >
              ×
            </button>
            {panelBody}
          </div>
        ) : (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="machine-modal-title"
            className={panelClassName}
            style={panelStyle}
            initial={{ opacity: 0, y: 32 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            transition={{ type: 'spring', stiffness: 380, damping: 32 }}
            onClick={stopBubble}
          >
            <button
              type="button"
              onClick={onClose}
              className="absolute top-3 right-3 z-30 w-9 h-9 rounded-full bg-black/50 border border-white/20 text-white/80 hover:text-white flex items-center justify-center text-lg"
            >
              ×
            </button>
            {panelBody}
          </motion.div>
        )}
          </div>
        </AnimatePresence>
      </ModalPortal>

      <EvolutionFusionModal fusion={fusion} onClose={handleFusionClose} />
    </>
  );
};
