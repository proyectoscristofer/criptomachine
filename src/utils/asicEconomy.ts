import { REPAIR_CYCLE_DAYS } from '../config/machineBalance';
import { MACHINE_CONFIGS } from '../config/machines';
import type { ASIC } from '../types';
import { isMachineMining } from './energyCycle';

/** Cada reparación reduce la rentabilidad neta un 2 % (acumulativo) */
export const REPAIR_PROFIT_PENALTY = 0.98;
/** Cada reparación reduce la durabilidad máxima un 2 % (acumulativo) */
export const REPAIR_MAX_DURABILITY_PENALTY = 0.98;
export const DEFAULT_MAX_DURABILITY = 100;
/** Desgaste por reclamación diaria (7 días hasta mantenimiento) */
export const WEAR_PER_CLAIM = DEFAULT_MAX_DURABILITY / REPAIR_CYCLE_DAYS;

/** Desgaste por reclamación — solo si la máquina está encendida y minando */
export function applyClaimWear(asic: ASIC): void {
  if (!isMachineMining(asic)) return;
  asic.durability = Math.max(0, asic.durability - WEAR_PER_CLAIM);
  if (asic.durability < 5) {
    asic.status = 'maintenance';
  }
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export function baseNetDailyProfit(type: string): number {
  const cfg = MACHINE_CONFIGS[type];
  if (!cfg) return 0;
  return cfg.production - cfg.energyCost - cfg.repairCost / REPAIR_CYCLE_DAYS;
}

export function effectiveNetDailyProfit(asic: ASIC): number {
  return round2(baseNetDailyProfit(asic.type) * (asic.profitMultiplier ?? 1));
}

/** Sincroniza energía/producción desde config respetando penalización por reparaciones */
export function syncAsicEconomyFromConfig(asic: ASIC): void {
  const cfg = MACHINE_CONFIGS[asic.type];
  if (!cfg) return;
  const mult = asic.profitMultiplier ?? 1;
  asic.energyCost = cfg.energyCost;
  const net = round2(baseNetDailyProfit(asic.type) * mult);
  asic.production = round2(net + cfg.energyCost + cfg.repairCost / REPAIR_CYCLE_DAYS);
}

/** Aplica costes energéticos actuales del catálogo a todas las máquinas de la granja */
export function applyConfigEnergyToFarm(farm: { asics: ASIC[]; totalProduction?: number; totalEnergyCost?: number }): void {
  for (const asic of farm.asics) {
    syncAsicEconomyFromConfig(asic);
  }
  const active = farm.asics.filter((a) => a.status === 'active');
  farm.totalProduction = round2(active.reduce((s, a) => s + a.production, 0));
  farm.totalEnergyCost = round2(active.reduce((s, a) => s + a.energyCost, 0));
}

export function getMaxDurability(asic: Pick<ASIC, 'maxDurability'>): number {
  return asic.maxDurability ?? DEFAULT_MAX_DURABILITY;
}

/** Pérdida permanente del tope de durabilidad por reparaciones (100 − durabilidad máx.) */
export function getMaxDurabilityWear(asic: Pick<ASIC, 'maxDurability'>): {
  maxDurability: number;
  maxWear: number;
  repairWearCount: number;
} {
  const maxDurability = getMaxDurability(asic);
  return {
    maxDurability,
    maxWear: round2(DEFAULT_MAX_DURABILITY - maxDurability),
    repairWearCount: repairCountFromMaxDurability(asic.maxDurability),
  };
}

export function applyRepairMaxDurabilityPenalty(asic: ASIC): void {
  asic.maxDurability = round2(getMaxDurability(asic) * REPAIR_MAX_DURABILITY_PENALTY);
  asic.durability = asic.maxDurability;
}

export function applyRepairProfitPenalty(asic: ASIC): void {
  asic.profitMultiplier = round2((asic.profitMultiplier ?? 1) * REPAIR_PROFIT_PENALTY);
  syncAsicEconomyFromConfig(asic);
}

export function applyRepairPenalties(asic: ASIC): void {
  applyRepairMaxDurabilityPenalty(asic);
  applyRepairProfitPenalty(asic);
}

export function repairCountFromMultiplier(multiplier: number | undefined): number {
  if (!multiplier || multiplier >= 1) return 0;
  return Math.round(Math.log(multiplier) / Math.log(REPAIR_PROFIT_PENALTY));
}

export function repairCountFromMaxDurability(maxDurability: number | undefined): number {
  const max = maxDurability ?? DEFAULT_MAX_DURABILITY;
  if (max >= DEFAULT_MAX_DURABILITY) return 0;
  return Math.round(Math.log(max / DEFAULT_MAX_DURABILITY) / Math.log(REPAIR_MAX_DURABILITY_PENALTY));
}
