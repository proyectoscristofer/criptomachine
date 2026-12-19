import { getEnergyCoveredUntil } from './energyCycle';
import type { ASIC } from '../types';

function getEnergyPaidBase(asic: ASIC): number {
  return asic.lastEnergyPaid ?? asic.boughtAt ?? asic.createdAt;
}

/** Congela producción, energía, reparación y cualquier temporizador en inventario. */
export function pauseAsicForInventory(asic: ASIC, now = Date.now()): ASIC {
  const paused: ASIC = { ...asic, inventoryPaused: true };
  if (paused.offlineSince == null) {
    paused.offlineSince = now;
  }
  if (paused.status === 'active' && !paused.disasterPaused) {
    paused.status = 'offline';
  }
  return paused;
}

function shiftAsicTimersAfterInventory(asic: ASIC, now: number): void {
  if (asic.offlineSince == null) return;
  const pausedMs = now - asic.offlineSince;
  if (pausedMs <= 0) {
    delete asic.offlineSince;
    return;
  }
  if (asic.lastClaim != null) asic.lastClaim += pausedMs;
  if (asic.nextRepairDue != null) asic.nextRepairDue += pausedMs;
  asic.lastEnergyPaid = getEnergyPaidBase(asic) + pausedMs;
  delete asic.offlineSince;
}

/** Reanuda desde inventario sin consumir energía ni producir durante el almacenaje. */
export function resumeAsicFromInventory(asic: ASIC, now = Date.now()): ASIC {
  const resumed: ASIC = { ...asic };
  delete resumed.inventoryPaused;
  shiftAsicTimersAfterInventory(resumed, now);
  if (resumed.disasterPaused) return resumed;
  if (resumed.status === 'offline' && getEnergyCoveredUntil(resumed) > now) {
    resumed.status = resumed.durability < 5 ? 'maintenance' : 'active';
  }
  return resumed;
}
