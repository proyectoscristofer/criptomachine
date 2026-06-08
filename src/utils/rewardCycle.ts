import type { ASIC } from '../types';
import { REPAIR_CYCLE_DAYS } from '../config/machineBalance';
import { getEnergyCoveredUntil } from './energyCycle';
import i18n from '../i18n';

export const REWARD_CYCLE_MS = 24 * 60 * 60 * 1000;
export const REPAIR_CYCLE_MS = REPAIR_CYCLE_DAYS * REWARD_CYCLE_MS;
export { REPAIR_CYCLE_DAYS };

type ClaimableMachine = Pick<
  ASIC,
  'status' | 'lastClaim' | 'lastEnergyPaid' | 'boughtAt' | 'createdAt'
>;

export function hasEnergyForClaim(machine: ClaimableMachine, now = Date.now()): boolean {
  return getEnergyCoveredUntil(machine as ASIC) > now;
}

export function isRewardCycleReady(
  machine: Pick<ASIC, 'lastClaim'>,
  now = Date.now()
): boolean {
  return now - machine.lastClaim >= REWARD_CYCLE_MS;
}

export function canClaimMachineRewards(machine: ClaimableMachine, now = Date.now()): boolean {
  return (
    machine.status === 'active' &&
    isRewardCycleReady(machine, now) &&
    hasEnergyForClaim(machine, now)
  );
}

/** Motivo por el que no se puede reclamar (null = cooldown normal o ya reclamable) */
export function getClaimBlockReason(machine: ClaimableMachine, now = Date.now()): string | null {
  if (machine.status === 'offline') {
    return i18n.t('machine.card.payEnergyToTurnOn');
  }
  if (machine.status !== 'active') {
    return null;
  }
  if (!isRewardCycleReady(machine, now)) {
    return null;
  }
  if (!hasEnergyForClaim(machine, now)) {
    return i18n.t('machine.card.payEnergyBeforeClaim');
  }
  return null;
}

export function msUntilClaim(machine: Pick<ASIC, 'lastClaim'>, now = Date.now()): number {
  return Math.max(0, REWARD_CYCLE_MS - (now - machine.lastClaim));
}

export function hoursUntilClaim(machine: Pick<ASIC, 'lastClaim'>, now = Date.now()): number {
  return Math.ceil(msUntilClaim(machine, now) / (60 * 60 * 1000));
}

/** Corrige saves antiguos que iniciaban lastClaim 24 h antes de la compra */
export function normalizeAsicClaimTimer(asic: ASIC): void {
  if (asic.lastClaim < asic.boughtAt) {
    asic.lastClaim = asic.boughtAt;
    return;
  }
  const neverClaimed = (asic.totalEarned ?? 0) === 0;
  const backdatedStart = asic.boughtAt - asic.lastClaim >= REWARD_CYCLE_MS - 1000;
  if (neverClaimed && backdatedStart) {
    asic.lastClaim = asic.boughtAt;
  }
}
