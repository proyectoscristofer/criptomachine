import { REPAIR_CYCLE_DAYS } from './machineBalance';
import { MACHINE_CONFIGS } from './machines';
import { isMachineMining } from './energyCycle';

/** Cada reparación reduce la rentabilidad neta un 2 % (acumulativo) */
export const REPAIR_PROFIT_PENALTY = 0.98;
/** Cada reparación reduce la durabilidad máxima un 2 % (acumulativo) */
export const REPAIR_MAX_DURABILITY_PENALTY = 0.98;
export const DEFAULT_MAX_DURABILITY = 100;
export const WEAR_PER_CLAIM = DEFAULT_MAX_DURABILITY / REPAIR_CYCLE_DAYS;

export function applyClaimWear(asic: { status: string; disasterPaused?: boolean; durability: number }): void {
  if (!isMachineMining(asic)) return;
  asic.durability = Math.max(0, asic.durability - WEAR_PER_CLAIM);
  if (asic.durability < 5) {
    asic.status = 'maintenance';
  }
}

interface AsicEconomyFields {
  type: string;
  energyCost: number;
  production: number;
  profitMultiplier?: number;
}

interface AsicRepairFields extends AsicEconomyFields {
  durability: number;
  maxDurability?: number;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export function baseNetDailyProfit(type: string): number {
  const cfg = MACHINE_CONFIGS[type];
  if (!cfg) return 0;
  return cfg.production - cfg.energyCost - cfg.repairCost / REPAIR_CYCLE_DAYS;
}

export function syncFarmEconomyFromConfig<T extends { asics: AsicEconomyFields[] }>(
  farm: T
): T & { totalProduction: number; totalEnergyCost: number } {
  const asics = farm.asics.map((a) => syncAsicEconomyFromConfig(a));
  const active = asics.filter((a) => (a as { status?: string }).status === 'active');
  return {
    ...farm,
    asics,
    totalProduction: round2(active.reduce((s, a) => s + a.production, 0)),
    totalEnergyCost: round2(active.reduce((s, a) => s + a.energyCost, 0)),
  };
}

export function syncAsicEconomyFromConfig<T extends AsicEconomyFields>(asic: T): T {
  const cfg = MACHINE_CONFIGS[asic.type];
  if (!cfg) return asic;
  const mult = asic.profitMultiplier ?? 1;
  const net = round2(baseNetDailyProfit(asic.type) * mult);
  return {
    ...asic,
    energyCost: cfg.energyCost,
    production: round2(net + cfg.energyCost + cfg.repairCost / REPAIR_CYCLE_DAYS),
  };
}

export function applyRepairPenalties<T extends AsicRepairFields>(asic: T): T {
  const maxDurability = round2(
    (asic.maxDurability ?? DEFAULT_MAX_DURABILITY) * REPAIR_MAX_DURABILITY_PENALTY
  );
  const profitMultiplier = round2((asic.profitMultiplier ?? 1) * REPAIR_PROFIT_PENALTY);
  return syncAsicEconomyFromConfig({
    ...asic,
    maxDurability,
    durability: maxDurability,
    profitMultiplier,
  });
}
