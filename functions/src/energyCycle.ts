const ONE_DAY_MS = 24 * 60 * 60 * 1000;

interface EnergyAsic {
  lastEnergyPaid?: number;
  boughtAt: number;
  createdAt: number;
  status: string;
  durability: number;
  disasterPaused?: boolean;
  lastClaim?: number;
  offlineSince?: number;
  nextRepairDue?: number;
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
  asic.offlineSince = undefined;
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
