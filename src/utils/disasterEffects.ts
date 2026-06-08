import type { ASIC, ActiveNaturalDisaster, NaturalDisasterType } from '../types';
import i18n from '../i18n';
import { getMaxDurability } from './asicEconomy';
import { isMachineMining, markOfflinePause } from './energyCycle';

/** Tormenta de arena: durabilidad al 20% cada 3 h */
export const SANDSTORM_REPAIR_INTERVAL_MS = 3 * 60 * 60 * 1000;
export const SANDSTORM_DURABILITY_FRACTION = 0.2;

/** Nevada: las máquinas activas se congelan de nuevo cada 8 h */
export const BLIZZARD_REFREEZE_INTERVAL_MS = 8 * 60 * 60 * 1000;

export const BLIZZARD_ENERGY_MULTIPLIER = 2;
export const STORM_PRODUCTION_MULTIPLIER = 0.5;
export const TORNADO_DURABILITY_MULTIPLIER = 0.7;

export function getDisasterProductionMultiplier(
  type: NaturalDisasterType | undefined | null
): number {
  if (type === 'storm') return STORM_PRODUCTION_MULTIPLIER;
  return 1;
}

export function getDisasterEnergyMultiplier(
  type: NaturalDisasterType | undefined | null
): number {
  if (type === 'blizzard') return BLIZZARD_ENERGY_MULTIPLIER;
  return 1;
}

export function getDisasterGameplaySummary(type: NaturalDisasterType): string {
  return i18n.t(`disasters.${type}.effect`);
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

/** Al activar tormenta de arena: durabilidad = 20% del máximo (solo equipos encendidos) */
export function applySandstormOnActivate(asics: ASIC[]): void {
  for (const a of asics) {
    if (a.status === 'broken' || a.status === 'offline') continue;
    const max = getMaxDurability(a);
    a.durability = round2(max * SANDSTORM_DURABILITY_FRACTION);
    if (a.durability < 5) {
      a.status = 'maintenance';
    }
  }
}

/** Cada 3 h con tormenta de arena activa: obliga reparación (solo equipos minando) */
export function applySandstormPeriodicRepair(asics: ASIC[]): void {
  for (const a of asics) {
    if (!isMachineMining(a)) continue;
    a.durability = Math.min(a.durability, 4);
    a.status = 'maintenance';
  }
}

/** Congela máquinas activas (nevada) */
export function applyBlizzardFreeze(asics: ASIC[], now = Date.now()): void {
  for (const a of asics) {
    if (a.status === 'active') {
      markOfflinePause(a, now);
      a.status = 'offline';
      a.disasterPaused = true;
    }
  }
}

/** −30% durabilidad instantáneo (solo equipos encendidos o en mantenimiento) */
export function applyTornadoDurabilityHit(asics: ASIC[]): void {
  for (const a of asics) {
    if (a.status === 'broken' || a.status === 'offline') continue;
    a.durability = round2(Math.max(0, a.durability * TORNADO_DURABILITY_MULTIPLIER));
    if (a.durability < 5 && a.status !== 'broken') {
      a.status = 'maintenance';
    }
  }
}

export function applyDisasterStartEffects(
  type: NaturalDisasterType,
  asics: ASIC[],
  disaster: ActiveNaturalDisaster,
  now = Date.now()
): void {
  switch (type) {
    case 'sandstorm':
      applySandstormOnActivate(asics);
      disaster.lastSandstormRepairAt = now;
      break;
    case 'blizzard':
      applyBlizzardFreeze(asics, now);
      disaster.lastBlizzardFreezeAt = now;
      break;
    case 'tornado':
      applyTornadoDurabilityHit(asics);
      break;
    default:
      break;
  }
}

/** Efectos periódicos mientras el desastre sigue activo */
export function applyDisasterOngoingEffects(
  disaster: ActiveNaturalDisaster,
  asics: ASIC[],
  now = Date.now()
): boolean {
  let changed = false;

  if (disaster.type === 'sandstorm') {
    const last = disaster.lastSandstormRepairAt ?? disaster.startedAt;
    if (now - last >= SANDSTORM_REPAIR_INTERVAL_MS) {
      applySandstormPeriodicRepair(asics);
      disaster.lastSandstormRepairAt = now;
      changed = true;
    }
  }

  if (disaster.type === 'blizzard') {
    const last = disaster.lastBlizzardFreezeAt ?? disaster.startedAt;
    if (now - last >= BLIZZARD_REFREEZE_INTERVAL_MS) {
      applyBlizzardFreeze(asics, now);
      disaster.lastBlizzardFreezeAt = now;
      changed = true;
    }
  }

  return changed;
}

export function clearDisasterFlagsFromAsics(asics: ASIC[]): void {
  for (const a of asics) {
    if (a.disasterPaused) {
      a.disasterPaused = false;
    }
  }
}
