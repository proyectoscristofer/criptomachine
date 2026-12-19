import stormShieldCard from '../assets/shop/storm-shield-card.png';
import tornadoShieldCard from '../assets/shop/tornado-shield-card.png';
import blizzardShieldCard from '../assets/shop/blizzard-shield-card.png';
import sandstormShieldCard from '../assets/shop/sandstorm-shield-card.png';
import type { NaturalDisasterType } from '../types';

export type ShopExtraId =
  | 'storm_shield'
  | 'tornado_shield'
  | 'blizzard_shield'
  | 'sandstorm_shield';

export type ShopExtraCardTheme = 'violet' | 'cyan' | 'frost' | 'sand';

export interface ShopExtraDef {
  id: ShopExtraId;
  price: number;
  titleKey: string;
  descKey: string;
  badgeKey: string;
  featureKeys: string[];
  inventoryNoteKey: string;
  imageSrc: string;
  disasterType: NaturalDisasterType;
  cardTheme: ShopExtraCardTheme;
  particleColors: [string, string, string];
  glowRgb: string;
}

export const SHOP_EXTRAS: ShopExtraDef[] = [
  {
    id: 'storm_shield',
    price: 50,
    titleKey: 'shop.extras.stormShield.title',
    descKey: 'shop.extras.stormShield.desc',
    badgeKey: 'shop.extras.stormShield.badge',
    featureKeys: [
      'shop.extras.stormShield.feature1',
      'shop.extras.stormShield.feature2',
      'shop.extras.stormShield.feature3',
    ],
    inventoryNoteKey: 'shop.extras.stormShield.inventoryNote',
    imageSrc: stormShieldCard,
    disasterType: 'storm',
    cardTheme: 'violet',
    particleColors: ['#a78bfa', '#8b5cf6', '#c4b5fd'],
    glowRgb: '167, 139, 250',
  },
  {
    id: 'tornado_shield',
    price: 50,
    titleKey: 'shop.extras.tornadoShield.title',
    descKey: 'shop.extras.tornadoShield.desc',
    badgeKey: 'shop.extras.tornadoShield.badge',
    featureKeys: [
      'shop.extras.tornadoShield.feature1',
      'shop.extras.tornadoShield.feature2',
      'shop.extras.tornadoShield.feature3',
    ],
    inventoryNoteKey: 'shop.extras.tornadoShield.inventoryNote',
    imageSrc: tornadoShieldCard,
    disasterType: 'tornado',
    cardTheme: 'cyan',
    particleColors: ['#67e8f9', '#22d3ee', '#a5f3fc'],
    glowRgb: '34, 211, 238',
  },
  {
    id: 'blizzard_shield',
    price: 50,
    titleKey: 'shop.extras.blizzardShield.title',
    descKey: 'shop.extras.blizzardShield.desc',
    badgeKey: 'shop.extras.blizzardShield.badge',
    featureKeys: [
      'shop.extras.blizzardShield.feature1',
      'shop.extras.blizzardShield.feature2',
      'shop.extras.blizzardShield.feature3',
    ],
    inventoryNoteKey: 'shop.extras.blizzardShield.inventoryNote',
    imageSrc: blizzardShieldCard,
    disasterType: 'blizzard',
    cardTheme: 'frost',
    particleColors: ['#bae6fd', '#7dd3fc', '#e0f2fe'],
    glowRgb: '125, 211, 252',
  },
  {
    id: 'sandstorm_shield',
    price: 50,
    titleKey: 'shop.extras.sandstormShield.title',
    descKey: 'shop.extras.sandstormShield.desc',
    badgeKey: 'shop.extras.sandstormShield.badge',
    featureKeys: [
      'shop.extras.sandstormShield.feature1',
      'shop.extras.sandstormShield.feature2',
      'shop.extras.sandstormShield.feature3',
    ],
    inventoryNoteKey: 'shop.extras.sandstormShield.inventoryNote',
    imageSrc: sandstormShieldCard,
    disasterType: 'sandstorm',
    cardTheme: 'sand',
    particleColors: ['#fcd34d', '#f59e0b', '#fde68a'],
    glowRgb: '245, 158, 11',
  },
];

export function getShopExtra(id: ShopExtraId): ShopExtraDef {
  const item = SHOP_EXTRAS.find((entry) => entry.id === id);
  if (!item) throw new Error(`Unknown shop extra: ${id}`);
  return item;
}

export function getShopExtrasPriceRange(): { min: number; max: number } | null {
  if (!SHOP_EXTRAS.length) return null;
  const prices = SHOP_EXTRAS.map((entry) => entry.price);
  return { min: Math.min(...prices), max: Math.max(...prices) };
}

export function isShopExtraId(value: string): value is ShopExtraId {
  return SHOP_EXTRAS.some((entry) => entry.id === value);
}

/** Protocolos de desastre que consumen una tarjeta del inventario. */
export function shopExtraIdFromCountermeasure(
  countermeasureId: string
): ShopExtraId | null {
  if (countermeasureId === 'sandstorm_use_card') return 'sandstorm_shield';
  if (countermeasureId === 'storm_use_card') return 'storm_shield';
  if (countermeasureId === 'tornado_use_card') return 'tornado_shield';
  if (countermeasureId === 'blizzard_use_card') return 'blizzard_shield';
  return null;
}
