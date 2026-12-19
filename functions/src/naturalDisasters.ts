import { DEFAULT_MAX_DURABILITY } from './asicEconomy';

export type NaturalDisasterType = 'blizzard' | 'storm' | 'sandstorm' | 'tornado';

export interface ActiveNaturalDisasterDoc {
  type: NaturalDisasterType;
  startedAt: number;
  endsAt: number;
  lastSandstormRepairAt?: number;
  lastBlizzardFreezeAt?: number;
  lastTornadoGustAt?: number;
  countermeasure?: string;
  countermeasureActivatedAt?: number;
  triggeredBy?: string;
  triggeredAt?: number;
}

export const NATURAL_DISASTER_TYPES: NaturalDisasterType[] = [
  'blizzard',
  'storm',
  'sandstorm',
  'tornado',
];

export const DISASTER_DURATION_MS = 24 * 60 * 60 * 1000;
export const STORM_PRODUCTION_MULTIPLIER = 0.5;
export const BLIZZARD_ENERGY_MULTIPLIER = 2;

const SANDSTORM_DURABILITY_FRACTION = 0.2;
const TORNADO_DURABILITY_MULTIPLIER = 0.7;

export interface DisasterFarmAsic {
  status: string;
  durability: number;
  maxDurability?: number;
  disasterPaused?: boolean;
  offlineSince?: number;
  lastClaim?: number;
  nextRepairDue?: number;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function getMaxDurability(asic: DisasterFarmAsic): number {
  return asic.maxDurability ?? DEFAULT_MAX_DURABILITY;
}

function applySandstormOnActivate(asics: DisasterFarmAsic[]): void {
  for (const a of asics) {
    if (a.status === 'broken' || a.status === 'offline') continue;
    const max = getMaxDurability(a);
    a.durability = round2(max * SANDSTORM_DURABILITY_FRACTION);
    if (a.durability < 5) a.status = 'maintenance';
  }
}

function applyBlizzardFreeze(asics: DisasterFarmAsic[], now: number): void {
  for (const a of asics) {
    if (a.status === 'active') {
      if (a.offlineSince == null) a.offlineSince = now;
      a.status = 'offline';
      a.disasterPaused = true;
    }
  }
}

function applyTornadoDurabilityHit(asics: DisasterFarmAsic[]): void {
  for (const a of asics) {
    if (a.status === 'broken' || a.status === 'offline') continue;
    a.durability = round2(Math.max(0, a.durability * TORNADO_DURABILITY_MULTIPLIER));
    if (a.durability < 5) a.status = 'maintenance';
  }
}

const TORNADO_SHIELD_DURABILITY_RESTORE = 0.2;

export function applyTornadoShieldRestore(asics: DisasterFarmAsic[]): void {
  for (const a of asics) {
    if (a.status === 'broken') continue;
    const max = getMaxDurability(a);
    a.durability = round2(Math.min(max, a.durability + max * TORNADO_SHIELD_DURABILITY_RESTORE));
    if (a.durability >= 5 && a.status === 'maintenance') {
      a.status = 'active';
    }
  }
}

export function applyDisasterStartEffects(
  type: NaturalDisasterType,
  asics: DisasterFarmAsic[],
  disaster: ActiveNaturalDisasterDoc,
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

export function clearDisasterFlagsFromAsics(asics: DisasterFarmAsic[]): void {
  for (const a of asics) {
    if (a.disasterPaused) {
      a.disasterPaused = false;
      if (a.offlineSince != null && a.lastClaim != null) {
        const pausedMs = Date.now() - a.offlineSince;
        a.lastClaim += pausedMs;
        if (a.nextRepairDue != null) {
          a.nextRepairDue += pausedMs;
        }
        delete a.offlineSince;
      }
    }
  }
}

export function getActiveDisasterProductionMultiplier(
  disaster: ActiveNaturalDisasterDoc | null | undefined,
  now = Date.now(),
  stormShieldUntil = 0
): number {
  if (!disaster || now >= disaster.endsAt) return 1;
  if (disaster.type === 'storm') {
    if (stormShieldUntil > now) return 1;
    if (disaster.countermeasure === 'storm_shelter') return 0;
    return STORM_PRODUCTION_MULTIPLIER;
  }
  return 1;
}

export function getActiveDisasterEnergyMultiplier(
  disaster: ActiveNaturalDisasterDoc | null | undefined,
  now = Date.now(),
  blizzardShieldUntil = 0
): number {
  if (!disaster || now >= disaster.endsAt) return 1;
  if (disaster.type === 'blizzard') {
    if (blizzardShieldUntil > now) return 1;
    return BLIZZARD_ENERGY_MULTIPLIER;
  }
  return 1;
}

export function applyBlizzardShieldUnfreeze(asics: DisasterFarmAsic[]): void {
  for (const a of asics) {
    if (!a.disasterPaused) continue;
    a.disasterPaused = false;
    if (a.offlineSince != null && a.lastClaim != null) {
      const pausedMs = Date.now() - a.offlineSince;
      a.lastClaim += pausedMs;
      if (a.nextRepairDue != null) {
        a.nextRepairDue += pausedMs;
      }
      delete a.offlineSince;
    }
    if (a.durability >= 5) {
      a.status = 'active';
    }
  }
}

export function isNaturalDisasterType(value: string): value is NaturalDisasterType {
  return (NATURAL_DISASTER_TYPES as string[]).includes(value);
}
