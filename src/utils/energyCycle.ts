import type { ASIC } from '../types';
import { REWARD_CYCLE_MS } from './rewardCycle';

type OfflinePausableAsic = Pick<ASIC, 'status' | 'lastClaim' | 'offlineSince' | 'nextRepairDue'>;

export function getLastEnergyPaid(asic: ASIC): number {
  return asic.lastEnergyPaid ?? asic.boughtAt ?? asic.createdAt;
}

export function ensureLastEnergyPaid(asic: ASIC, fallback = Date.now()): void {
  if (asic.lastEnergyPaid == null) {
    asic.lastEnergyPaid = asic.boughtAt ?? asic.createdAt ?? fallback;
  }
}

export function getEnergyCoveredUntil(asic: ASIC): number {
  ensureLastEnergyPaid(asic);
  return getLastEnergyPaid(asic) + REWARD_CYCLE_MS;
}

export function msUntilEnergyDue(asic: ASIC, now = Date.now()): number {
  ensureLastEnergyPaid(asic);
  return Math.max(0, getEnergyCoveredUntil(asic) - now);
}

export function isEnergyOverdue(asic: ASIC, now = Date.now()): boolean {
  return asic.status === 'active' && getEnergyCoveredUntil(asic) <= now;
}

/** Máquina encendida y minando (sin congelar por desastre) */
export function isMachineMining(asic: Pick<ASIC, 'status' | 'disasterPaused'>): boolean {
  return asic.status === 'active' && !asic.disasterPaused;
}

/** Congela el temporizador de reclamación al apagarse */
export function markOfflinePause(asic: OfflinePausableAsic, now = Date.now()): void {
  if (asic.status === 'active' && asic.offlineSince == null) {
    asic.offlineSince = now;
  }
}

/** Reanuda el temporizador tras volver a encenderse */
export function resumeOfflinePause(asic: OfflinePausableAsic, now = Date.now()): void {
  if (asic.offlineSince == null) return;
  const pausedMs = now - asic.offlineSince;
  asic.lastClaim += pausedMs;
  if (asic.nextRepairDue != null) {
    asic.nextRepairDue += pausedMs;
  }
  asic.offlineSince = undefined;
}

/** Días de energía prepagada (0 = vence hoy o ya venció) */
export function getPrepaidEnergyDays(asic: ASIC, now = Date.now()): number {
  const remaining = getEnergyCoveredUntil(asic) - now;
  if (remaining <= 0) return 0;
  return Math.ceil(remaining / REWARD_CYCLE_MS);
}

/** Suma 1 día de cobertura; pagos consecutivos se acumulan */
export function applyEnergyPayment(asic: ASIC, now = Date.now()): void {
  ensureLastEnergyPaid(asic);
  asic.lastEnergyPaid = Math.max(now, getEnergyCoveredUntil(asic));
  reactivateAfterEnergyPaid(asic);
}

/** Apaga máquinas activas sin energía pagada en las últimas 24 h */
export function applyEnergyShutdown(asics: ASIC[], now = Date.now()): number {
  let shutDown = 0;
  for (const asic of asics) {
    ensureLastEnergyPaid(asic);
    if (isEnergyOverdue(asic, now)) {
      if (asic.status === 'active') {
        markOfflinePause(asic, now);
      }
      asic.status = 'offline';
      shutDown++;
    }
  }
  return shutDown;
}

/** Solo máquinas encendidas entran en el pago diario automático */
export function canPayEnergy(asic: ASIC): boolean {
  return asic.status === 'active';
}

/** Máquina apagada: se cobra energía solo si el jugador paga explícitamente para encenderla */
export function canReactivateWithEnergy(asic: ASIC): boolean {
  return asic.status === 'offline' && !asic.disasterPaused;
}

export function selectEnergyPaymentTargets(
  asics: ASIC[],
  asicIds?: string[],
  opts?: { includeOffline?: boolean }
): ASIC[] {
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

export function reactivateAfterEnergyPaid(asic: ASIC): void {
  if (asic.status !== 'offline') return;
  if (asic.disasterPaused) return;
  resumeOfflinePause(asic);
  asic.status = asic.durability < 5 ? 'maintenance' : 'active';
}
