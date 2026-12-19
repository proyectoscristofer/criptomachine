import type { ActiveNaturalDisaster, NaturalDisasterType, User } from '../types';
import i18n from '../i18n';
import { REWARD_CYCLE_MS } from '../utils/rewardCycle';
import {
  BLIZZARD_ENERGY_MULTIPLIER,
  STORM_PRODUCTION_MULTIPLIER,
} from '../utils/disasterEffects';

export type DisasterBannerUser = Pick<
  User,
  'stormShieldUntil' | 'tornadoShieldUntil' | 'blizzardShieldUntil' | 'sandstormShieldUntil'
>;

export function isDisasterProtocolActive(
  disaster: ActiveNaturalDisaster,
  user: DisasterBannerUser | null | undefined,
  now = Date.now()
): boolean {
  if (disaster.countermeasure) return true;
  return isShopShieldActiveForDisaster(disaster.type, user, now);
}

export function isShopShieldActiveForDisaster(
  type: NaturalDisasterType,
  user: DisasterBannerUser | null | undefined,
  now = Date.now()
): boolean {
  if (!user) return false;
  switch (type) {
    case 'storm':
      return (user.stormShieldUntil ?? 0) > now;
    case 'tornado':
      return (user.tornadoShieldUntil ?? 0) > now;
    case 'blizzard':
      return (user.blizzardShieldUntil ?? 0) > now;
    case 'sandstorm':
      return (user.sandstormShieldUntil ?? 0) > now;
    default:
      return false;
  }
}

export function getDisasterBannerEffect(
  disasterOrType: ActiveNaturalDisaster | NaturalDisasterType,
  user: DisasterBannerUser | null | undefined,
  now = Date.now()
): string {
  const type = typeof disasterOrType === 'string' ? disasterOrType : disasterOrType.type;
  const countermeasure =
    typeof disasterOrType === 'string' ? undefined : disasterOrType.countermeasure;

  if (countermeasure) {
    const activatedKey = `disasters.countermeasures.${countermeasure}.activated`;
    if (i18n.exists(activatedKey)) {
      return i18n.t(activatedKey);
    }
  }

  if (isShopShieldActiveForDisaster(type, user, now)) {
    const cardKey = `disasters.countermeasures.${type}_use_card.activated`;
    if (i18n.exists(cardKey)) {
      return i18n.t(cardKey);
    }
    return i18n.t(`disasters.${type}.shieldActive`);
  }

  return getDisasterEffect(type);
}

export const NATURAL_DISASTER_TYPES: NaturalDisasterType[] = [
  'blizzard',
  'storm',
  'sandstorm',
  'tornado',
];

export const DISASTER_ICONS: Record<NaturalDisasterType, string> = {
  blizzard: '❄️',
  storm: '⛈️',
  sandstorm: '🏜️',
  tornado: '🌪️',
};

export function getDisasterLabel(type: NaturalDisasterType): string {
  return i18n.t(`disasters.${type}.name`);
}

export function getDisasterEffect(type: NaturalDisasterType): string {
  return i18n.t(`disasters.${type}.effect`);
}

/** Duración del evento (1 ciclo de 24 h) */
export const DISASTER_DURATION_MS = REWARD_CYCLE_MS;

/** Probabilidad al avanzar +24 h (si no hay otro activo) */
export const DISASTER_RANDOM_CHANCE = 0.22;

export function pickRandomDisasterType(): NaturalDisasterType {
  return NATURAL_DISASTER_TYPES[Math.floor(Math.random() * NATURAL_DISASTER_TYPES.length)];
}

export function msUntilDisasterEnds(endsAt: number, now = Date.now()): number {
  return Math.max(0, endsAt - now);
}

export function hoursUntilDisasterEnds(endsAt: number, now = Date.now()): number {
  return Math.ceil(msUntilDisasterEnds(endsAt, now) / (60 * 60 * 1000));
}

export { STORM_PRODUCTION_MULTIPLIER, BLIZZARD_ENERGY_MULTIPLIER };
