import type {
  ASIC,
  ActiveNaturalDisaster,
  DisasterCountermeasureId,
  NaturalDisasterType,
} from '../types';
import {
  blocksBlizzardFreeze,
  blocksSandstormPeriodicRepairs,
  blocksTornadoDurability,
} from '../config/disasterCountermeasures';
import i18n from '../i18n';
import { getMaxDurability } from './asicEconomy';
import { isMachineMining, markOfflinePause, resumeOfflinePause } from './energyCycle';

/** Tormenta de arena: durabilidad al 20% cada 3 h */
export const SANDSTORM_REPAIR_INTERVAL_MS = 3 * 60 * 60 * 1000;
export const SANDSTORM_DURABILITY_FRACTION = 0.2;

/** Nevada: las máquinas activas se congelan de nuevo cada 8 h */
export const BLIZZARD_REFREEZE_INTERVAL_MS = 8 * 60 * 60 * 1000;

export const BLIZZARD_ENERGY_MULTIPLIER = 2;
export const STORM_PRODUCTION_MULTIPLIER = 0.5;
export const TORNADO_DURABILITY_MULTIPLIER = 0.7;
export const TORNADO_GUST_INTERVAL_MS = 6 * 60 * 60 * 1000;
export const TORNADO_GUST_DURABILITY_MULTIPLIER = 0.9;
export const TORNADO_SHIELD_DURABILITY_RESTORE = 0.2;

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

function isShelterCountermeasure(id: DisasterCountermeasureId | undefined): boolean {
  return (
    id === 'blizzard_hibernate' ||
    id === 'storm_shelter' ||
    id === 'tornado_shelter' ||
    id === 'sandstorm_shelter'
  );
}

export function getEffectiveDisasterProductionMultiplier(
  disaster: ActiveNaturalDisaster | null | undefined,
  stormShieldUntil?: number | null,
  now = Date.now()
): number {
  if (!disaster) return 1;
  if (disaster.type === 'storm' && (stormShieldUntil ?? 0) > now) return 1;
  if (isShelterCountermeasure(disaster.countermeasure)) return 0;
  return getDisasterProductionMultiplier(disaster.type);
}

export function getEffectiveDisasterEnergyMultiplier(
  disaster: ActiveNaturalDisaster | null | undefined,
  blizzardShieldUntil?: number | null,
  now = Date.now()
): number {
  if (!disaster) return 1;
  if (isShelterCountermeasure(disaster.countermeasure)) return 0;
  if (disaster.type === 'blizzard') {
    if ((blizzardShieldUntil ?? 0) > now) return 1;
    if (disaster.countermeasure === 'blizzard_use_card') return 1;
  }
  return getDisasterEnergyMultiplier(disaster.type);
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
    if (a.durability < 5) {
      a.status = 'maintenance';
    }
  }
}

/** Rafagas periódicas del tornado (−10% durabilidad) */
export function applyTornadoPeriodicGust(asics: ASIC[]): void {
  for (const a of asics) {
    if (a.status === 'broken' || a.status === 'offline') continue;
    a.durability = round2(Math.max(0, a.durability * TORNADO_GUST_DURABILITY_MULTIPLIER));
    if (a.durability < 5) {
      a.status = 'maintenance';
    }
  }
}

export function applyTornadoShieldRestore(asics: ASIC[]): void {
  for (const a of asics) {
    if (a.status === 'broken') continue;
    const max = getMaxDurability(a);
    a.durability = round2(Math.min(max, a.durability + max * TORNADO_SHIELD_DURABILITY_RESTORE));
    if (a.durability >= 5 && a.status === 'maintenance') {
      a.status = 'active';
    }
  }
}

export function applyCountermeasureShelter(asics: ASIC[], now = Date.now()): void {
  for (const a of asics) {
    if (a.status !== 'active') continue;
    markOfflinePause(a, now);
    a.status = 'offline';
    a.disasterPaused = true;
  }
}

export function applyBlizzardHeatingUnfreeze(asics: ASIC[]): void {
  for (const a of asics) {
    if (!a.disasterPaused) continue;
    a.disasterPaused = false;
    resumeOfflinePause(a);
    if (a.durability >= 5) {
      a.status = 'active';
    }
  }
}

/** Reanuda equipos apagados por refugio/hibernación al activar una tarjeta. */
export function resumeFromDisasterShelter(asics: ASIC[]): void {
  applyBlizzardHeatingUnfreeze(asics);
}

export function applyCountermeasureActivation(
  countermeasureId: DisasterCountermeasureId,
  asics: ASIC[],
  now = Date.now()
): void {
  switch (countermeasureId) {
    case 'blizzard_use_card':
      applyBlizzardHeatingUnfreeze(asics);
      break;
    case 'blizzard_hibernate':
    case 'storm_shelter':
    case 'tornado_shelter':
    case 'sandstorm_shelter':
      applyCountermeasureShelter(asics, now);
      break;
    case 'tornado_shield':
    case 'tornado_use_card':
      applyTornadoShieldRestore(asics);
      break;
    default:
      break;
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
      disaster.lastTornadoGustAt = now;
      break;
    default:
      break;
  }
}

/** Efectos periódicos mientras el desastre sigue activo */
export function applyDisasterOngoingEffects(
  disaster: ActiveNaturalDisaster,
  asics: ASIC[],
  now = Date.now(),
  opts?: { tornadoShieldUntil?: number | null; blizzardShieldUntil?: number | null; sandstormShieldUntil?: number | null }
): boolean {
  let changed = false;
  const tornadoShieldActive = (opts?.tornadoShieldUntil ?? 0) > now;
  const blizzardShieldActive = (opts?.blizzardShieldUntil ?? 0) > now;

  if (
    disaster.type === 'sandstorm' &&
    !blocksSandstormPeriodicRepairs(disaster.countermeasure, opts?.sandstormShieldUntil ?? 0, now)
  ) {
    const last = disaster.lastSandstormRepairAt ?? disaster.startedAt;
    if (now - last >= SANDSTORM_REPAIR_INTERVAL_MS) {
      applySandstormPeriodicRepair(asics);
      disaster.lastSandstormRepairAt = now;
      changed = true;
    }
  }

  if (disaster.type === 'blizzard' && !blocksBlizzardFreeze(disaster.countermeasure) && !blizzardShieldActive) {
    const last = disaster.lastBlizzardFreezeAt ?? disaster.startedAt;
    if (now - last >= BLIZZARD_REFREEZE_INTERVAL_MS) {
      applyBlizzardFreeze(asics, now);
      disaster.lastBlizzardFreezeAt = now;
      changed = true;
    }
  }

  if (
    disaster.type === 'tornado' &&
    !blocksTornadoDurability(disaster.countermeasure) &&
    !tornadoShieldActive
  ) {
    const last = disaster.lastTornadoGustAt ?? disaster.startedAt;
    if (now - last >= TORNADO_GUST_INTERVAL_MS) {
      applyTornadoPeriodicGust(asics);
      disaster.lastTornadoGustAt = now;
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
