import type { ASIC, NaturalDisasterType, User } from '../types';
import { MACHINE_CONFIGS } from './machines';

/** Filtros de arena (% del coste de reparación de catálogo de la flota) */
export const SANDSTORM_FILTERS_RATE = 0.22;
/** Reparación de emergencia (% del coste de reparación de catálogo) */
export const SANDSTORM_EMERGENCY_REPAIR_RATE = 0.75;

export type DisasterCountermeasureId =
  | 'blizzard_use_card'
  | 'blizzard_hibernate'
  | 'storm_shelter'
  | 'storm_use_card'
  | 'sandstorm_use_card'
  | 'sandstorm_shelter'
  | 'sandstorm_filters'
  | 'sandstorm_emergency_repair'
  | 'tornado_use_card'
  | 'tornado_shield'
  | 'tornado_shelter';

export type CountermeasureCostType = 'free' | 'mcm' | 'coupons' | 'inventory';

export interface CountermeasureDefinition {
  id: DisasterCountermeasureId;
  costType: CountermeasureCostType;
}

export const COUNTERMEASURES_BY_DISASTER: Record<
  NaturalDisasterType,
  CountermeasureDefinition[]
> = {
  blizzard: [
    { id: 'blizzard_use_card', costType: 'inventory' },
    { id: 'blizzard_hibernate', costType: 'free' },
  ],
  storm: [
    { id: 'storm_use_card', costType: 'inventory' },
    { id: 'storm_shelter', costType: 'free' },
  ],
  sandstorm: [
    { id: 'sandstorm_use_card', costType: 'inventory' },
    { id: 'sandstorm_shelter', costType: 'free' },
  ],
  tornado: [
    { id: 'tornado_use_card', costType: 'inventory' },
    { id: 'tornado_shelter', costType: 'free' },
  ],
};

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export function getCountermeasuresForDisaster(
  type: NaturalDisasterType
): CountermeasureDefinition[] {
  return COUNTERMEASURES_BY_DISASTER[type] ?? [];
}

export function isCountermeasureValidForDisaster(
  id: DisasterCountermeasureId,
  type: NaturalDisasterType
): boolean {
  return COUNTERMEASURES_BY_DISASTER[type]?.some((c) => c.id === id) ?? false;
}

export function isShelterCountermeasure(id: DisasterCountermeasureId): boolean {
  return (
    id === 'blizzard_hibernate' ||
    id === 'storm_shelter' ||
    id === 'tornado_shelter' ||
    id === 'sandstorm_shelter'
  );
}

const INVENTORY_CARD_COUNTERMEASURES: DisasterCountermeasureId[] = [
  'blizzard_use_card',
  'storm_use_card',
  'sandstorm_use_card',
  'tornado_use_card',
];

export function isInventoryCardCountermeasure(
  id: DisasterCountermeasureId | undefined
): id is DisasterCountermeasureId {
  return id != null && INVENTORY_CARD_COUNTERMEASURES.includes(id);
}

/** Refugio gratuito puede sustituirse por tarjeta de inventario comprada después. */
export function canUpgradeShelterToCard(
  current: DisasterCountermeasureId | undefined,
  cardId: DisasterCountermeasureId
): boolean {
  if (!current) return true;
  if (current === cardId) return true;
  return isShelterCountermeasure(current) && isInventoryCardCountermeasure(cardId);
}

export function countermeasureBlocksActivation(
  current: DisasterCountermeasureId | undefined,
  next: DisasterCountermeasureId
): boolean {
  if (!current) return false;
  if (canUpgradeShelterToCard(current, next)) return false;
  if (current === next && isInventoryCardCountermeasure(next)) return false;
  return true;
}

export function blocksSandstormPeriodicRepairs(
  id: DisasterCountermeasureId | undefined,
  sandstormShieldUntil = 0,
  now = Date.now()
): boolean {
  if (sandstormShieldUntil > now) return true;
  return id === 'sandstorm_shelter' || id === 'sandstorm_use_card' || id === 'sandstorm_filters' || id === 'sandstorm_emergency_repair';
}

export function blocksBlizzardFreeze(id: DisasterCountermeasureId | undefined): boolean {
  return id === 'blizzard_use_card' || id === 'blizzard_hibernate';
}

export function blocksTornadoDurability(id: DisasterCountermeasureId | undefined): boolean {
  return id === 'tornado_shield' || id === 'tornado_use_card' || id === 'tornado_shelter';
}

export function blocksClaimWear(id: DisasterCountermeasureId | undefined): boolean {
  return (
    id === 'storm_shelter' ||
    id === 'tornado_shelter' ||
    id === 'blizzard_hibernate' ||
    id === 'sandstorm_shelter'
  );
}

function sumRepairCosts(asics: ASIC[]): number {
  return round2(
    asics.reduce((s, a) => {
      const cfg = MACHINE_CONFIGS[a.type];
      return cfg ? s + cfg.repairCost : s;
    }, 0)
  );
}

export interface CountermeasureCost {
  type: CountermeasureCostType;
  mcm: number;
  coupons: number;
  inventoryItem?: 'storm_shield' | 'tornado_shield' | 'blizzard_shield' | 'sandstorm_shield';
  inventoryCount?: number;
}

export function calcCountermeasureCost(
  id: DisasterCountermeasureId,
  asics: ASIC[],
  _user: Pick<User, 'balance' | 'coupons'>,
  inventoryCount = 0
): CountermeasureCost {
  switch (id) {
    case 'blizzard_use_card':
      return {
        type: 'inventory',
        mcm: 0,
        coupons: 0,
        inventoryItem: 'blizzard_shield',
        inventoryCount,
      };
    case 'blizzard_hibernate':
    case 'storm_shelter':
    case 'tornado_shelter':
    case 'sandstorm_shelter':
      return { type: 'free', mcm: 0, coupons: 0 };
    case 'storm_use_card':
      return {
        type: 'inventory',
        mcm: 0,
        coupons: 0,
        inventoryItem: 'storm_shield',
        inventoryCount,
      };
    case 'tornado_use_card':
      return {
        type: 'inventory',
        mcm: 0,
        coupons: 0,
        inventoryItem: 'tornado_shield',
        inventoryCount,
      };
    case 'sandstorm_use_card':
      return {
        type: 'inventory',
        mcm: 0,
        coupons: 0,
        inventoryItem: 'sandstorm_shield',
        inventoryCount,
      };
    case 'sandstorm_filters':
      return {
        type: 'mcm',
        mcm: round2(sumRepairCosts(asics) * SANDSTORM_FILTERS_RATE),
        coupons: 0,
      };
    case 'sandstorm_emergency_repair':
      return {
        type: 'mcm',
        mcm: round2(sumRepairCosts(asics) * SANDSTORM_EMERGENCY_REPAIR_RATE),
        coupons: 0,
      };
    default:
      return { type: 'free', mcm: 0, coupons: 0 };
  }
}

export function canAffordCountermeasure(
  cost: CountermeasureCost,
  user: Pick<User, 'balance' | 'coupons'>
): boolean {
  if (cost.type === 'free') return true;
  if (cost.type === 'inventory') return (cost.inventoryCount ?? 0) > 0;
  if (cost.type === 'mcm') return user.balance >= cost.mcm;
  return user.coupons >= cost.coupons;
}
