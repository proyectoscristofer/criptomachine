import React from 'react';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { Button } from './Button';
import { Badge } from './ui/Badge';
import { DurabilitySegmentLabel } from './ui/DurabilitySegmentLabel';
import { MachineStatusLed } from './ui/MachineStatusLed';
import { CardParticleField } from './effects/CardParticleField';
import { MachineIcon } from './icons/MachineIcon';
import {
  getMachineImage,
  getMachineTierIndex,
  getMachineDisplayName,
  getMachineLine,
} from '../config/machineLines';
import { MachineCrossfadeImage } from './MachineCrossfadeImage';
import { shouldShowDirtyMachine } from '../utils/machineAppearance';
import { getCardTheme } from '../config/machineCardThemes';
import { MachineHeroBackground } from './MachineHeroBackground';
import { HashDayCounter } from './effects/HashDayCounter';
import type { ASIC } from '../types';
import { getMaxDurability } from '../utils/asicEconomy';
import { getPrepaidEnergyDays } from '../utils/energyCycle';
import {
  canClaimMachineRewards,
  getClaimBlockReason,
  hoursUntilClaim,
  isRewardCycleReady,
} from '../utils/rewardCycle';

interface MachineCardProps {
  machine: ASIC;
  onRepair?: () => void;
  onClaim?: () => void;
  onPayEnergy?: () => void;
  onResumeMining?: () => void;
  onOpen?: () => void;
  loading?: boolean;
  /** Solo visualización — sin botones de acción */
  readOnly?: boolean;
}

export const MachineCard: React.FC<MachineCardProps> = ({
  machine,
  onRepair,
  onClaim,
  onPayEnergy,
  onResumeMining,
  onOpen,
  loading = false,
  readOnly = false,
}) => {
  const { t } = useTranslation();
  const line = getMachineLine(machine.type) ?? 'andromeda';
  const tier = getMachineTierIndex(machine.type);
  const theme = getCardTheme(tier, machine.status, line);
  const statusBadge = {
    active: { variant: 'green' as const, label: t('machine.status.active') },
    offline: { variant: 'red' as const, label: t('machine.status.offline') },
    maintenance: { variant: 'amber' as const, label: t('machine.status.maintenance') },
    broken: { variant: 'red' as const, label: t('machine.status.broken') },
  };
  const status = statusBadge[machine.status];
  const isDirty = shouldShowDirtyMachine(machine);
  const hasSprite = Boolean(getMachineImage(machine.type, { dirty: false }));

  const maxDurability = getMaxDurability(machine);
  const durabilityPct = (machine.durability / maxDurability) * 100;
  const barVariant =
    durabilityPct > 50 ? 'green' : durabilityPct > 20 ? 'yellow' : 'red';

  const prepaidDays = getPrepaidEnergyDays(machine);
  const canClaim = canClaimMachineRewards(machine);
  const claimBlock = getClaimBlockReason(machine);
  const hoursLeft = canClaim ? 0 : hoursUntilClaim(machine);
  const timeReady = isRewardCycleReady(machine);

  const isActive = machine.status === 'active' && !machine.inventoryPaused;

  return (
    <motion.article
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -6, transition: { duration: 0.25 } }}
      className="h-full"
    >
      <div
        role={readOnly ? undefined : 'button'}
        tabIndex={readOnly ? undefined : 0}
        onClick={readOnly ? undefined : onOpen}
        onKeyDown={
          readOnly
            ? undefined
            : (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onOpen?.();
                }
              }
        }
        className={`relative h-full flex flex-col mcm-hud-card-shell mcm-hud-card-shell--interactive overflow-hidden transition-shadow duration-300 ${readOnly ? '' : 'cursor-pointer'} ${theme.shell} ${theme.ring ?? ''}`}
        style={{ '--card-glow': theme.glowRgb } as React.CSSProperties}
        data-tier={tier}
      >
        {/* ── HERO: minero protagonista ── */}
        <div className={`relative h-56 sm:h-60 overflow-hidden ${theme.hero}`}>
          <MachineHeroBackground line={line} theme={theme} />
          <CardParticleField
            colors={theme.particles}
            seed={machine.id}
            active
            density={18 + tier * 4}
          />

          {/* Grid decorativo por tier */}
          <div
            className={`absolute inset-0 opacity-[0.07] pointer-events-none mcm-card-grid tier-${tier}`}
            aria-hidden
          />

          {/* Glow bajo el minero */}
          <div
            className="mcm-card-glow-floor absolute bottom-8 left-1/2 -translate-x-1/2 w-3/4 h-16 rounded-full blur-2xl pointer-events-none"
            style={{ background: `rgba(${theme.glowRgb}, 0.35)` }}
          />

          {/* Pedestal */}
          <div className="absolute bottom-0 left-0 right-0 h-12 bg-gradient-to-t from-black/70 to-transparent pointer-events-none" />

          {/* Badges */}
          <div className="absolute top-3 left-3 right-3 flex justify-between items-start z-10">
            <div className="flex flex-col items-start gap-1">
              <MachineStatusLed active={machine.status === 'active'} label={status.label} />
              {isDirty && (
                <Badge variant="amber" className="text-[9px]">
                  {t('machine.status.dirty')}
                </Badge>
              )}
            </div>
            {tier > 0 && <Badge variant="purple">EVO {tier}</Badge>}
          </div>

          {/* Imagen principal — centrada y algo más pequeña que el hero */}
          <div className="absolute inset-0 flex items-center justify-center z-[5] px-3 pb-10 pointer-events-none">
            {hasSprite ? (
              <div
                className={`relative h-[76%] w-[82%] max-h-[230px] max-w-[275px] mx-auto ${
                  isActive ? 'animate-mcm-float' : ''
                } ${
                  machine.status === 'broken' || machine.status === 'offline'
                    ? 'grayscale opacity-40'
                    : ''
                } ${machine.status === 'maintenance' ? 'opacity-70 saturate-50' : ''}`}
                style={
                  {
                    '--card-glow': theme.glowRgb,
                    filter:
                      tier >= 4
                        ? `drop-shadow(0 0 20px rgba(${theme.glowRgb}, 0.5))`
                        : undefined,
                  } as React.CSSProperties
                }
              >
                <MachineCrossfadeImage
                  machine={machine}
                  className="h-full w-full"
                  imgClassName="h-full w-full object-contain object-center drop-shadow-[0_8px_32px_rgba(var(--card-glow),0.55)]"
                />
              </div>
            ) : (
              <MachineIcon type={machine.type} className="w-28 h-28" />
            )}
          </div>

          {/* Título sobre el hero */}
          <div className="absolute bottom-3 left-0 right-0 text-center z-10 px-3">
            <h3 className={`font-display font-bold text-lg sm:text-xl tracking-wide ${theme.title}`}>
              {getMachineDisplayName(machine.type)}
            </h3>
            <p className="text-[10px] text-white/40 uppercase tracking-widest mt-0.5">
              {theme.subtitle}
            </p>
          </div>

          <div className="absolute top-3 left-1/2 -translate-x-1/2 z-10 pointer-events-none">
            <DurabilitySegmentLabel
              value={machine.durability}
              max={maxDurability}
              label={t('machine.card.durability')}
              variant={barVariant}
            />
          </div>

          {/* Producción y energía como etiquetas sobre el minero */}
          <div className="absolute bottom-14 left-2 right-2 z-10 flex justify-between items-end gap-2 pointer-events-none">
            <div className="rounded-lg bg-black/60 backdrop-blur-sm border border-white/10 px-2 py-1 shadow-[0_4px_12px_rgba(0,0,0,0.45)]">
              <p className="text-[8px] uppercase tracking-wider text-slate-400 leading-none mb-0.5">
                {t('machine.card.production')}
              </p>
              <p className={`font-mono font-bold text-sm leading-tight whitespace-nowrap ${theme.statProd}`}>
                {machine.production}
                <span className="text-[9px] font-normal text-slate-500 ml-0.5">MCM/d</span>
              </p>
            </div>
            <div className="rounded-lg bg-black/60 backdrop-blur-sm border border-white/10 px-2 py-1 text-right shadow-[0_4px_12px_rgba(0,0,0,0.45)]">
              <p className="text-[8px] uppercase tracking-wider text-slate-400 leading-none mb-0.5">
                {t('machine.card.energy')}
              </p>
              <p className={`font-mono font-bold text-sm leading-tight whitespace-nowrap ${theme.statEnergy}`}>
                {machine.energyCost}
                <span className="text-[9px] font-normal text-slate-500 ml-0.5">MCM/d</span>
              </p>
            </div>
          </div>
        </div>

        {/* ── Stats compactos ── */}
        <div className="relative z-10 px-3 py-2 flex flex-col flex-1 bg-black/25 border-t border-white/5">
          {isActive && (
            <HashDayCounter
              lastClaim={machine.lastClaim}
              dailyProduction={machine.production}
              active={isActive}
              particleColors={theme.particles}
              size="xs"
            />
          )}

          {!canClaim && isActive && claimBlock && timeReady && (
            <p className="text-[9px] text-amber-400/90 mt-1 text-center leading-tight">{claimBlock}</p>
          )}

          {prepaidDays > 1 && isActive && (
            <p className="text-[9px] text-cyan-400/90 mt-1 text-center leading-tight">
              {t('machine.card.prepaidEnergy', { days: prepaidDays })}
            </p>
          )}

          {machine.disasterPaused && machine.status === 'offline' && (
            <p className="text-[9px] text-cyan-300/90 mt-1 text-center leading-tight">
              {t('machine.card.frozenBlizzard')}
            </p>
          )}

          {machine.inventoryPaused && (
            <p className="text-[9px] text-violet-300/90 mt-1 text-center leading-tight">
              {t('inventory.machines.storedPaused')}
            </p>
          )}

          {machine.status === 'offline' && !machine.disasterPaused && !machine.inventoryPaused && (
            <p className="text-[9px] text-red-400/80 mt-1 text-center leading-tight">
              {t('machine.card.noEnergy')}
            </p>
          )}

          <div className="mt-auto pt-1.5">
            {!readOnly && machine.disasterPaused && machine.status === 'offline' && onResumeMining && (
              <Button
                variant="primary"
                size="sm"
                className="!py-1.5 !text-xs"
                fullWidth
                loading={loading}
                onClick={(e) => {
                  e?.stopPropagation();
                  onResumeMining();
                }}
              >
                {t('machine.card.resumeMining')}
              </Button>
            )}
            {!readOnly && machine.status === 'offline' && !machine.disasterPaused && onPayEnergy && (
              <Button
                variant="primary"
                size="sm"
                className="!py-1.5 !text-xs"
                fullWidth
                loading={loading}
                onClick={(e) => {
                  e?.stopPropagation();
                  onPayEnergy();
                }}
              >
                {t('machine.card.payEnergyButton', { cost: machine.energyCost })}
              </Button>
            )}
            {!readOnly && machine.status === 'maintenance' && onRepair && (
              <Button
                variant="danger"
                size="sm"
                className="!py-1.5 !text-xs"
                fullWidth
                loading={loading}
                onClick={(e) => {
                  e?.stopPropagation();
                  onRepair();
                }}
              >
                {t('machine.card.repair')}
              </Button>
            )}
            {!readOnly && machine.status === 'active' && onClaim && (
              <Button
                variant={canClaim ? 'success' : 'ghost'}
                size="sm"
                className="!py-1.5 !text-xs"
                fullWidth
                disabled={!canClaim}
                loading={loading}
                onClick={(e) => {
                  e?.stopPropagation();
                  onClaim();
                }}
              >
                {canClaim
                  ? t('machine.card.claimRewards')
                  : claimBlock && timeReady
                    ? t('machine.card.payEnergyFirst')
                    : t('machine.card.cooldown', { hours: hoursLeft })}
              </Button>
            )}
          </div>
        </div>
      </div>
    </motion.article>
  );
};
