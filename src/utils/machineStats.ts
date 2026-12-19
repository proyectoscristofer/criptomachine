import type { ASIC, Farm } from '../types';
import { MACHINE_CONFIGS, calcEvolutionFuseCost } from '../config/machines';
import {
  canEvolveMachine,
  getEvolutionTarget,
  getMachineDisplayName,
  getMachineLine,
  getMachineTierIndex,
  getLegacyMapForLine,
  getSeriesMetaForType,
  getThemesForLine,
  type MachineLine,
} from '../config/machineLines';
import {
  FRAGMENTS_REQUIRED_FOR_EVOLUTION,
  getEvolutionFragmentLabel,
  getRequiredFragmentId,
  seriesUsesFragments,
} from '../config/fragments';
import type { FragmentId } from '../config/fragments';
import { effectiveNetDailyProfit, getMaxDurability, repairCountFromMaxDurability, repairCountFromMultiplier, WEAR_PER_CLAIM } from './asicEconomy';
import { getPrepaidEnergyDays } from './energyCycle';
import {
  canClaimMachineRewards,
  getClaimBlockReason,
  hoursUntilClaim,
  REWARD_CYCLE_MS,
} from './rewardCycle';
import i18n from '../i18n';

const LINE_LABELS: Record<MachineLine, string> = {
  spark: 'SPARK',
  andromeda: 'ANDROMEDA',
  nebula: 'NEBULA SERIES',
  titangrid: 'TITAN-GRID',
  voidrunner: 'VOID-RUNNER',
  genesisprime: 'GENESIS-PRIME',
  ironfoundry: 'IRON-FOUNDRY',
  coredrill: 'CORE-DRILL',
  fluxreactor: 'FLUX-REACTOR',
  steelforge: 'STEEL-FORGE',
  gridmaster: 'GRID-MASTER',
  megahash: 'MEGA-HASH',
};

export interface MachineDetailStats {
  totalEarned: number;
  daysOwned: number;
  claimsUntilMaintenance: number;
  daysUntilBroken: number;
  hoursUntilNextClaim: number;
  canClaimNow: boolean;
  claimBlockReason: string | null;
  netDaily: number;
  repairCost: number;
  daysUntilRepairDue: number | null;
  profitMultiplier: number;
  repairPenaltyCount: number;
  maxDurability: number;
  maxDurabilityPenaltyCount: number;
  prepaidEnergyDays: number;
  evolutionPossible: boolean;
  evolutionTarget: string | null;
  sameTierCount: number;
  evolutionReason: string;
  /** Fragmento necesario para la siguiente evolución */
  fragmentId: FragmentId | null;
  fragmentLabel: string | null;
  fragmentRequired: number;
  fragmentOwned: number;
  fragmentsReady: boolean;
  evolutionCost: number;
}

function normalizeType(type: string, line: MachineLine): string {
  const legacy = getLegacyMapForLine(line);
  return legacy[type] ?? type;
}

export function countSameTierActive(farm: Farm | null, machineType: string): number {
  const line = getMachineLine(machineType);
  if (!line) {
    return farm?.asics?.filter((a) => a.type === machineType && a.status === 'active').length ?? 0;
  }
  const legacyMap = getLegacyMapForLine(line);
  const normalized = normalizeType(machineType, line);
  const legacyKeys = Object.entries(legacyMap)
    .filter(([, v]) => v === normalized)
    .map(([k]) => k);
  const match = new Set([machineType, normalized, ...legacyKeys]);
  return farm?.asics?.filter((a) => match.has(a.type) && a.status === 'active').length ?? 0;
}

export function getMachineDetailStats(
  machine: ASIC,
  farm: Farm | null,
  fragments?: Record<string, number>,
  balance?: number
): MachineDetailStats {
  const now = Date.now();
  const line = getMachineLine(machine.type);
  const meta = getSeriesMetaForType(machine.type);
  const config =
    MACHINE_CONFIGS[machine.type] ??
    MACHINE_CONFIGS[meta?.tiers[0] ?? 'Andromeda-V0'];
  const totalEarned = machine.totalEarned ?? 0;
  const daysOwned = Math.max(0, (now - machine.boughtAt) / REWARD_CYCLE_MS);

  const claimsUntilMaintenance =
    machine.durability <= 5 ? 0 : Math.ceil((machine.durability - 5) / WEAR_PER_CLAIM);

  const canClaimNow = canClaimMachineRewards(machine, now);
  const claimBlockReason = getClaimBlockReason(machine, now);
  const hoursUntilNextClaim = canClaimNow ? 0 : hoursUntilClaim(machine, now);

  const sameTierCount = countSameTierActive(farm, machine.type);
  const evoTarget = getEvolutionTarget(machine.type);
  const evoTargetConfig = evoTarget ? MACHINE_CONFIGS[evoTarget] : null;
  const evolutionCost = evoTargetConfig
    ? calcEvolutionFuseCost(evoTargetConfig.production)
    : 0;
  const canEvoType = canEvolveMachine(machine.type);
  const lineName = line ? LINE_LABELS[line] : 'desconocida';
  const fragId = getRequiredFragmentId(machine.type);
  const fragLabel = fragId ? getEvolutionFragmentLabel(machine.type) : null;
  const needsFragments = Boolean(line && fragId && seriesUsesFragments(line));
  const fragmentOwned = fragId ? (fragments?.[fragId] ?? 0) : 0;
  const fragmentsReady = needsFragments
    ? fragmentOwned >= FRAGMENTS_REQUIRED_FOR_EVOLUTION
    : true;

  let evolutionPossible = false;
  let evolutionReason = '';

  if (!line) {
    evolutionReason = i18n.t('machine.stats.noEvolutionLine');
  } else if (!canEvoType || !evoTarget) {
    evolutionReason = i18n.t('machine.stats.maxEvolution', { line: lineName });
  } else if (machine.status !== 'active') {
    evolutionReason = i18n.t('machine.stats.mustBeActive');
  } else if (sameTierCount < 2) {
    evolutionReason = i18n.t('machine.stats.needTwoUnits', {
      name: getMachineDisplayName(machine.type),
      count: sameTierCount,
    });
  } else if (needsFragments && !fragmentsReady && fragLabel) {
    evolutionReason = i18n.t('machine.stats.needFragments', {
      required: FRAGMENTS_REQUIRED_FOR_EVOLUTION,
      fragment: fragLabel,
      owned: fragmentOwned,
    });
  } else if (balance != null && balance < evolutionCost) {
    evolutionReason = i18n.t('machine.stats.needEvolutionMcm', { cost: evolutionCost });
  } else {
    evolutionPossible = true;
    evolutionReason = i18n.t('machine.stats.canFuse', {
      from: getMachineDisplayName(machine.type),
      to: getMachineDisplayName(evoTarget),
    });
  }

  const daysUntilRepairDue = machine.nextRepairDue
    ? Math.max(0, Math.ceil((machine.nextRepairDue - now) / REWARD_CYCLE_MS))
    : null;

  return {
    totalEarned,
    daysOwned: Math.floor(daysOwned * 10) / 10,
    claimsUntilMaintenance,
    daysUntilBroken: claimsUntilMaintenance,
    hoursUntilNextClaim,
    canClaimNow,
    claimBlockReason,
    netDaily: effectiveNetDailyProfit(machine),
    repairCost: config.repairCost,
    daysUntilRepairDue,
    profitMultiplier: machine.profitMultiplier ?? 1,
    repairPenaltyCount: repairCountFromMultiplier(machine.profitMultiplier),
    maxDurability: getMaxDurability(machine),
    maxDurabilityPenaltyCount: repairCountFromMaxDurability(machine.maxDurability),
    prepaidEnergyDays: getPrepaidEnergyDays(machine, now),
    evolutionPossible,
    evolutionTarget: evoTarget ? getMachineDisplayName(evoTarget) : null,
    sameTierCount,
    evolutionReason,
    fragmentId: fragId,
    fragmentLabel: fragLabel,
    fragmentRequired: FRAGMENTS_REQUIRED_FOR_EVOLUTION,
    fragmentOwned,
    fragmentsReady,
    evolutionCost,
  };
}

export function getTierLabel(tier: number, line: MachineLine = 'andromeda'): string {
  const pool = getThemesForLine(line);
  return pool[Math.min(tier, pool.length - 1)]?.label ?? 'UNKNOWN';
}

export { getMachineTierIndex, getMachineDisplayName, getMachineLine };
