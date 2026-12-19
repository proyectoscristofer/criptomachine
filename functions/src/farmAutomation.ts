import { assertBalance, round2 } from './security';
import { applyClaimWear, applyRepairPenalties, syncFarmEconomyFromConfig } from './asicEconomy';
import {
  applyEnergyShutdown,
  applyEnergyPayment,
  canPayEnergy,
  canReactivateWithEnergy,
  getEnergyCoveredUntil,
  hasEnergyForClaim,
  selectEnergyPaymentTargets,
} from './energyCycle';
import { splitFarmEnergyPayment } from './energyCoupons';
import { calcMetaBotDailyFee, ONE_DAY_MS } from './config/metaBot';
import { MACHINE_CONFIGS } from './machines';
import { REPAIR_CYCLE_MS } from './machineBalance';

export interface AutomationAsic {
  id: string;
  type: string;
  level: number;
  status: 'active' | 'offline' | 'broken' | 'maintenance';
  durability: number;
  maxDurability?: number;
  energyCost: number;
  production: number;
  lastClaim: number;
  lastEnergyPaid?: number;
  createdAt: number;
  boughtAt: number;
  nextRepairDue?: number;
  offlineSince?: number;
  disasterPaused?: boolean;
  profitMultiplier?: number;
  totalEarned?: number;
}

export interface AutomationUser {
  balance: number;
  coupons: number;
  updatedAt: number;
  metaBotLastRunAt?: number;
}

export interface AutomationFarm {
  uid?: string;
  asics: AutomationAsic[];
  totalProduction: number;
  totalEnergyCost: number;
  updatedAt: number;
}

export interface FarmAutomationSummary {
  skipped: boolean;
  skipReason?: string;
  serviceFee?: number;
  rewardsClaimed?: number;
  energyPaid?: number;
  energyCost?: number;
  couponsUsed?: number;
  repaired?: number;
  repairCostTotal?: number;
  cooldownAdvanced?: boolean;
}

export interface FarmPendingActions {
  payEnergy: boolean;
  claimRewards: boolean;
  repair: boolean;
  /** Timestamp del siguiente vencimiento futuro (energía, cosecha o reparación) */
  nextActionAt: number | null;
}

/** Criterio de reparación compartido con runFarmJobTurn/runFarmJobAction */
export function isRepairDue(asic: AutomationAsic, now: number): boolean {
  return (
    (asic.nextRepairDue != null && asic.nextRepairDue <= now) ||
    asic.status === 'broken' ||
    asic.status === 'maintenance' ||
    asic.durability < 5
  );
}

/** Qué acciones necesita la granja ahora mismo y cuándo vence la siguiente */
export function computeFarmPendingActions(
  asics: AutomationAsic[],
  now: number
): FarmPendingActions {
  const payEnergy = selectEnergyPaymentTargets(asics, undefined, { includeOffline: true }).some(
    (asic) => getEnergyCoveredUntil(asic) <= now
  );
  const claimRewards = estimateClaimableRewards(asics, now) > 0;
  const repair = asics.some((asic) => isRepairDue(asic, now));

  const deadlines: number[] = [];
  for (const asic of asics) {
    if (asic.disasterPaused) continue;
    if (asic.status === 'active' || asic.status === 'offline') {
      const energyDue = getEnergyCoveredUntil(asic);
      if (energyDue > now) deadlines.push(energyDue);
      const claimDue = asic.lastClaim + ONE_DAY_MS;
      if (claimDue > now) deadlines.push(claimDue);
    }
    if (asic.nextRepairDue != null && asic.nextRepairDue > now) {
      deadlines.push(asic.nextRepairDue);
    }
  }

  return {
    payEnergy,
    claimRewards,
    repair,
    nextActionAt: deadlines.length > 0 ? Math.min(...deadlines) : null,
  };
}

function recalcFarmTotalsFromAsics(asics: AutomationAsic[]) {
  const active = asics.filter((a) => a.status === 'active');
  return {
    totalProduction: round2(active.reduce((s, a) => s + a.production, 0)),
    totalEnergyCost: round2(active.reduce((s, a) => s + a.energyCost, 0)),
  };
}

function sortMachinesForAutomation(asics: AutomationAsic[]): AutomationAsic[] {
  return [...asics].sort(
    (a, b) =>
      (a.boughtAt ?? a.createdAt) - (b.boughtAt ?? b.createdAt) || a.id.localeCompare(b.id)
  );
}

function machineNeedsEnergy(asic: AutomationAsic, now: number): boolean {
  if (asic.disasterPaused) return false;
  if (getEnergyCoveredUntil(asic) > now) return false;
  return canPayEnergy(asic) || canReactivateWithEnergy(asic);
}

function canClaimMachine(asic: AutomationAsic, now: number): boolean {
  return (
    asic.status === 'active' &&
    !asic.disasterPaused &&
    now - asic.lastClaim >= ONE_DAY_MS &&
    hasEnergyForClaim(asic, now)
  );
}

export function estimateClaimableRewards(asics: AutomationAsic[], now: number): number {
  return round2(
    asics.reduce((sum, asic) => {
      const timeSinceLastClaim = now - asic.lastClaim;
      if (
        asic.status === 'active' &&
        !asic.disasterPaused &&
        timeSinceLastClaim >= ONE_DAY_MS &&
        hasEnergyForClaim(asic, now)
      ) {
        return sum + asic.production;
      }
      return sum;
    }, 0)
  );
}

export function claimBotRewards(
  asics: AutomationAsic[],
  now: number
): { asics: AutomationAsic[]; rewardsClaimed: number } {
  let rewardsClaimed = 0;
  const updated = asics.map((asic) => {
    const timeSinceLastClaim = now - asic.lastClaim;
    const energyPaidForClaim = hasEnergyForClaim(asic, now);
    if (
      asic.status === 'active' &&
      !asic.disasterPaused &&
      timeSinceLastClaim >= ONE_DAY_MS &&
      energyPaidForClaim
    ) {
      rewardsClaimed = round2(rewardsClaimed + asic.production);
      const next = { ...asic, lastClaim: now };
      applyClaimWear(next);
      return next;
    }
    return asic;
  });
  return { asics: updated, rewardsClaimed };
}

export function payBotEnergy(
  asics: AutomationAsic[],
  balance: number,
  coupons: number,
  now: number
): {
  asics: AutomationAsic[];
  balance: number;
  coupons: number;
  energyCost: number;
  energyPaidCount: number;
  couponsUsed: number;
  ok: boolean;
} {
  const energyTargets = selectEnergyPaymentTargets(asics, undefined, { includeOffline: true });
  if (energyTargets.length === 0) {
    return {
      asics,
      balance,
      coupons,
      energyCost: 0,
      energyPaidCount: 0,
      couponsUsed: 0,
      ok: true,
    };
  }

  const energyCost = round2(energyTargets.reduce((sum, asic) => sum + asic.energyCost, 0));
  const payment = splitFarmEnergyPayment(energyCost, balance, coupons, true, undefined);
  if ('error' in payment) {
    return {
      asics,
      balance,
      coupons,
      energyCost,
      energyPaidCount: 0,
      couponsUsed: 0,
      ok: false,
    };
  }

  const { couponsUsed, balanceDeduction } = payment;

  const targetIds = new Set(energyTargets.map((asic) => asic.id));
  const updatedAsics = asics.map((asic) => {
    if (!targetIds.has(asic.id)) return asic;
    const next = { ...asic };
    applyEnergyPayment(next, now);
    return next;
  });

  return {
    asics: updatedAsics,
    balance: round2(balance - balanceDeduction),
    coupons: coupons - couponsUsed,
    energyCost,
    energyPaidCount: energyTargets.length,
    couponsUsed,
    ok: true,
  };
}

/**
 * Procesa la granja máquina por máquina: reparar (si toca) → pagar luz → cobrar recompensa.
 * Así el saldo de una máquina puede financiar la siguiente.
 * `chargeServiceFee`: MetaBot cobra 5% al final si hubo claims y hay saldo; trabajadores no.
 */
export function runFarmAutomationActions(
  userData: AutomationUser,
  farmData: AutomationFarm,
  now: number,
  options: { chargeServiceFee: boolean }
): { user: AutomationUser; farm: AutomationFarm; summary: FarmAutomationSummary } {
  const farm = syncFarmEconomyFromConfig(farmData);
  applyEnergyShutdown(farm.asics, now);

  let balance = userData.balance;
  let coupons = userData.coupons;
  let energyPaid = 0;
  let energyCost = 0;
  let couponsUsedTotal = 0;
  let rewardsClaimed = 0;
  let repaired = 0;
  let repairCostTotal = 0;

  for (const ordered of sortMachinesForAutomation(farm.asics)) {
    const idx = farm.asics.findIndex((a) => a.id === ordered.id);
    if (idx < 0) continue;
    let asic = farm.asics[idx];

    if (isRepairDue(asic, now)) {
      const cfg = MACHINE_CONFIGS[asic.type];
      if (cfg && balance >= cfg.repairCost) {
        balance = round2(balance - cfg.repairCost);
        repairCostTotal = round2(repairCostTotal + cfg.repairCost);
        repaired += 1;
        asic = applyRepairPenalties({
          ...asic,
          status: 'active' as const,
          nextRepairDue: now + REPAIR_CYCLE_MS,
        });
        farm.asics[idx] = asic;
        applyEnergyShutdown(farm.asics, now);
        asic = farm.asics[idx];
      }
    }

    if (asic.disasterPaused) continue;

    if (machineNeedsEnergy(asic, now)) {
      const cost = round2(asic.energyCost);
      if (balance >= cost) {
        balance = round2(balance - cost);
        energyCost = round2(energyCost + cost);
        energyPaid += 1;
        const next = { ...asic };
        applyEnergyPayment(next, now);
        farm.asics[idx] = next;
        asic = next;
      }
    }

    if (canClaimMachine(asic, now)) {
      const reward = round2(asic.production);
      rewardsClaimed = round2(rewardsClaimed + reward);
      balance = round2(balance + reward);
      const next = { ...asic, lastClaim: now };
      applyClaimWear(next);
      farm.asics[idx] = next;
    }
  }

  applyEnergyShutdown(farm.asics, now);
  const totals = recalcFarmTotalsFromAsics(farm.asics);
  farm.totalProduction = totals.totalProduction;
  farm.totalEnergyCost = totals.totalEnergyCost;
  farm.updatedAt = now;

  const didAnything = energyPaid > 0 || rewardsClaimed > 0 || repaired > 0;
  if (!didAnything) {
    return {
      user: userData,
      farm,
      summary: { skipped: true, skipReason: 'nothing_to_claim', cooldownAdvanced: false },
    };
  }

  let serviceFee = 0;
  if (options.chargeServiceFee && rewardsClaimed > 0) {
    const fee = calcMetaBotDailyFee(farm.totalProduction);
    if (fee > 0 && balance >= fee) {
      serviceFee = fee;
      balance = round2(balance - serviceFee);
    }
  }

  assertBalance(balance);

  return {
    user: {
      ...userData,
      balance,
      coupons,
      metaBotLastRunAt: now,
      updatedAt: now,
    },
    farm,
    summary: {
      skipped: false,
      serviceFee,
      rewardsClaimed,
      energyPaid,
      energyCost,
      couponsUsed: couponsUsedTotal,
      repaired,
      repairCostTotal,
      cooldownAdvanced: true,
    },
  };
}
