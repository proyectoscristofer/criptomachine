/// <reference lib="deno.ns" />
// Helpers de economía para Edge Functions.
// Portados de functions/src/{energyCycle,energyCoupons,asicEconomy,security}.ts

export const ONE_DAY_MS = 24 * 60 * 60 * 1000;
export const REPAIR_CYCLE_DAYS = 7;
export const REPAIR_CYCLE_MS = REPAIR_CYCLE_DAYS * ONE_DAY_MS;
export const REPAIR_PROFIT_PENALTY = 0.98;
export const REPAIR_MAX_DURABILITY_PENALTY = 0.98;
export const DEFAULT_MAX_DURABILITY = 100;
export const WEAR_PER_CLAIM = DEFAULT_MAX_DURABILITY / REPAIR_CYCLE_DAYS;
export const ENERGY_COUPON_FARM_DAYS = 1;

export function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

// ---------------------------------------------------------------------------
// Energy cycle
// ---------------------------------------------------------------------------

export interface EnergyAsic {
  lastEnergyPaid?: number;
  boughtAt?: number;
  createdAt?: number;
  status: string;
  durability?: number;
  disasterPaused?: boolean;
  lastClaim?: number;
  offlineSince?: number;
  nextRepairDue?: number;
  [key: string]: unknown;
}

export function getLastEnergyPaid(asic: EnergyAsic): number {
  return asic.lastEnergyPaid ?? asic.boughtAt ?? asic.createdAt;
}

export function getEnergyCoveredUntil(asic: EnergyAsic): number {
  return getLastEnergyPaid(asic) + ONE_DAY_MS;
}

export function isMachineMining(asic: Pick<EnergyAsic, 'status' | 'disasterPaused'>): boolean {
  return asic.status === 'active' && !asic.disasterPaused;
}

export function markOfflinePause(asic: EnergyAsic, now = Date.now()): void {
  if (asic.status === 'active' && asic.offlineSince == null) {
    asic.offlineSince = now;
  }
}

export function resumeOfflinePause(asic: EnergyAsic, now = Date.now()): void {
  if (asic.offlineSince == null || asic.lastClaim == null) return;
  const pausedMs = now - asic.offlineSince;
  asic.lastClaim += pausedMs;
  if (asic.nextRepairDue != null) {
    asic.nextRepairDue += pausedMs;
  }
  delete asic.offlineSince;
}

export function applyEnergyShutdown(asics: EnergyAsic[], now = Date.now()): void {
  for (const asic of asics) {
    if (asic.status === 'active' && getEnergyCoveredUntil(asic) <= now) {
      markOfflinePause(asic, now);
      asic.status = 'offline';
    }
  }
}

export function canPayEnergy(asic: { status: string }): boolean {
  return asic.status === 'active';
}

export function canReactivateWithEnergy(asic: {
  status: string;
  disasterPaused?: boolean;
}): boolean {
  return asic.status === 'offline' && !asic.disasterPaused;
}

export function selectEnergyPaymentTargets<T extends { id: string; status: string; disasterPaused?: boolean }>(
  asics: T[],
  asicIds?: string[],
  opts?: { includeOffline?: boolean }
): T[] {
  if (asicIds && asicIds.length > 0) {
    return asics.filter(
      (a) => asicIds.includes(a.id) && (canPayEnergy(a) || canReactivateWithEnergy(a))
    );
  }
  if (opts?.includeOffline) {
    return asics.filter((a) => canPayEnergy(a) || canReactivateWithEnergy(a));
  }
  return asics.filter((a) => canPayEnergy(a));
}

export function reactivateAfterEnergyPaid(asic: EnergyAsic): void {
  if (asic.status !== 'offline') return;
  if (asic.disasterPaused) return;
  resumeOfflinePause(asic);
  asic.status = asic.durability < 5 ? 'maintenance' : 'active';
}

export function applyEnergyPayment(asic: EnergyAsic, now = Date.now()): void {
  asic.lastEnergyPaid = Math.max(now, getEnergyCoveredUntil(asic));
  reactivateAfterEnergyPaid(asic);
}

export function hasEnergyForClaim(asic: EnergyAsic, now = Date.now()): boolean {
  return getEnergyCoveredUntil(asic) > now;
}

export function getPrepaidEnergyDays(asic: EnergyAsic, now = Date.now()): number {
  const remaining = getEnergyCoveredUntil(asic) - now;
  if (remaining <= 0) return 0;
  return Math.ceil(remaining / ONE_DAY_MS);
}

// ---------------------------------------------------------------------------
// Energy coupons
// ---------------------------------------------------------------------------

export function isFarmWideEnergyPayment(asicIds?: string[]): boolean {
  return !asicIds?.length;
}

export function canPayFarmEnergyWithCoupon(coupons: number, asicIds?: string[]): boolean {
  return isFarmWideEnergyPayment(asicIds) && coupons >= ENERGY_COUPON_FARM_DAYS;
}

export interface FarmEnergyPaymentSplit {
  couponsUsed: number;
  balanceDeduction: number;
  totalEnergyCost: number;
}

export function splitFarmEnergyPayment(
  totalEnergyCost: number,
  balance: number,
  coupons: number,
  useCoupons: boolean,
  asicIds?: string[]
): FarmEnergyPaymentSplit | { error: 'insufficient_balance' | 'insufficient_coupons' } {
  if (useCoupons && canPayFarmEnergyWithCoupon(coupons, asicIds)) {
    return {
      couponsUsed: ENERGY_COUPON_FARM_DAYS,
      balanceDeduction: 0,
      totalEnergyCost,
    };
  }

  if (balance < totalEnergyCost) {
    return { error: 'insufficient_balance' };
  }

  return {
    couponsUsed: 0,
    balanceDeduction: totalEnergyCost,
    totalEnergyCost,
  };
}

// ---------------------------------------------------------------------------
// ASIC economy
// ---------------------------------------------------------------------------

export interface AsicEconomyFields {
  type: string;
  energyCost: number;
  production: number;
  profitMultiplier?: number;
  status?: string;
  disasterPaused?: boolean;
  durability?: number;
  lastClaim?: number;
  lastEnergyPaid?: number;
  boughtAt?: number;
  createdAt?: number;
  offlineSince?: number;
  nextRepairDue?: number;
  [key: string]: unknown;
}

export interface AsicRepairFields extends AsicEconomyFields {
  durability: number;
  maxDurability?: number;
  status?: string;
}

export interface MachineConfig {
  price: number;
  energyCost: number;
  production: number;
  repairCost: number;
  level?: number;
}

// Configuración de máquinas (completar con todas las series)
export const MACHINE_CONFIGS: Record<string, MachineConfig> = {
  'Andromeda-V0': { price: 10, energyCost: 1, production: 1.2, repairCost: 2 },
  'Andromeda-V1': { price: 25, energyCost: 2, production: 3, repairCost: 5 },
  'Andromeda-V2': { price: 60, energyCost: 4, production: 7.5, repairCost: 12 },
  'Andromeda-V3': { price: 150, energyCost: 8, production: 18, repairCost: 30 },
  'Andromeda-V4': { price: 350, energyCost: 15, production: 42, repairCost: 70 },
  'Andromeda-V5': { price: 800, energyCost: 30, production: 95, repairCost: 160 },
  'Nebula-V1': { price: 40, energyCost: 3, production: 5, repairCost: 8 },
  'Nebula-V2': { price: 100, energyCost: 6, production: 12, repairCost: 20 },
  'Nebula-V3': { price: 250, energyCost: 12, production: 30, repairCost: 50 },
  'Nebula-V4': { price: 600, energyCost: 25, production: 70, repairCost: 120 },
  'Nebula-V5': { price: 1400, energyCost: 50, production: 160, repairCost: 280 },
  'TitanGrid-V1': { price: 80, energyCost: 5, production: 10, repairCost: 16 },
  'TitanGrid-V2': { price: 200, energyCost: 10, production: 24, repairCost: 40 },
  'TitanGrid-V3': { price: 500, energyCost: 20, production: 60, repairCost: 100 },
  'TitanGrid-V4': { price: 1200, energyCost: 40, production: 140, repairCost: 240 },
  'TitanGrid-V5': { price: 2800, energyCost: 80, production: 320, repairCost: 560 },
};

export function baseNetDailyProfit(type: string): number {
  const cfg = MACHINE_CONFIGS[type];
  if (!cfg) return 0;
  return cfg.production - cfg.energyCost - cfg.repairCost / REPAIR_CYCLE_DAYS;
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

export function applyClaimWear(asic: { status: string; disasterPaused?: boolean; durability?: number }): void {
  if (!isMachineMining(asic)) return;
  asic.durability = Math.max(0, (asic.durability ?? 100) - WEAR_PER_CLAIM);
  if (asic.durability < 5) {
    asic.status = 'maintenance';
  }
}

// ---------------------------------------------------------------------------
// Farm totals
// ---------------------------------------------------------------------------

export interface ASICLike {
  status?: string;
  production: number;
  energyCost: number;
  [key: string]: unknown;
}

export function recalcFarmTotalsFromAsics(asics: ASICLike[]) {
  const active = asics.filter((a) => a.status === 'active');
  return {
    totalProduction: round2(active.reduce((s, a) => s + a.production, 0)),
    totalEnergyCost: round2(active.reduce((s, a) => s + a.energyCost, 0)),
  };
}

export function assertBalance(balance: number): void {
  if (!Number.isFinite(balance) || balance < 0) {
    throw new Error('Invalid balance');
  }
}
