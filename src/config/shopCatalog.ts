import { MACHINE_CONFIGS } from './machines';
import type { MachineType } from '../types';

export type ShopCategoryId = 'basic' | 'industrial' | 'extras';

export interface ShopCatalogEntry {
  type: MachineType;
  tag: string;
  descKey: string;
  featured?: boolean;
}

export interface ShopCategoryDef {
  id: ShopCategoryId;
  titleKey: string;
  subtitleKey: string;
  descriptionKey: string;
  badgeKey: string;
  machineCountKey: string;
  accent: 'cyan' | 'amber' | 'violet';
  icon: string;
  catalog: ShopCatalogEntry[];
}

const BASIC_CATALOG: ShopCatalogEntry[] = [
  { type: 'Spark-V1', tag: 'SPARK', descKey: 'shop.catalog.sparkV1', featured: true },
  { type: 'Andromeda-V0', tag: 'ANDROMEDA', descKey: 'shop.catalog.andromedaV0' },
  { type: 'Nebula-V1', tag: 'NEBULA SERIES', descKey: 'shop.catalog.nebulaV1' },
  { type: 'TitanGrid-V1', tag: 'TITAN-GRID', descKey: 'shop.catalog.titanGridV1' },
  { type: 'VoidRunner-V1', tag: 'VOID-RUNNER', descKey: 'shop.catalog.voidRunnerV1' },
  { type: 'GenesisPrime-V1', tag: 'GENESIS-PRIME', descKey: 'shop.catalog.genesisPrimeV1' },
];

/** Catálogo industrial — tier V1 de cada línea Gen 6+. */
const INDUSTRIAL_CATALOG: ShopCatalogEntry[] = [
  { type: 'IronFoundry-V1', tag: 'IRON-FOUNDRY', descKey: 'shop.catalog.ironFoundryV1' },
  { type: 'CoreDrill-V1', tag: 'CORE-DRILL', descKey: 'shop.catalog.coreDrillV1' },
  { type: 'FluxReactor-V1', tag: 'FLUX-REACTOR', descKey: 'shop.catalog.fluxReactorV1', featured: true },
  { type: 'SteelForge-V1', tag: 'STEEL-FORGE', descKey: 'shop.catalog.steelForgeV1' },
  { type: 'GridMaster-V1', tag: 'GRID-MASTER', descKey: 'shop.catalog.gridMasterV1' },
  { type: 'MegaHash-V1', tag: 'MEGA-HASH', descKey: 'shop.catalog.megaHashV1' },
];

export const SHOP_CATEGORIES: ShopCategoryDef[] = [
  {
    id: 'basic',
    titleKey: 'shop.categories.basic.title',
    subtitleKey: 'shop.categories.basic.subtitle',
    descriptionKey: 'shop.categories.basic.description',
    badgeKey: 'shop.categories.basic.badge',
    machineCountKey: 'shop.categories.basic.machineCount',
    accent: 'cyan',
    icon: '⚡',
    catalog: BASIC_CATALOG,
  },
  {
    id: 'industrial',
    titleKey: 'shop.categories.industrial.title',
    subtitleKey: 'shop.categories.industrial.subtitle',
    descriptionKey: 'shop.categories.industrial.description',
    badgeKey: 'shop.categories.industrial.badge',
    machineCountKey: 'shop.categories.industrial.machineCount',
    accent: 'amber',
    icon: '🏭',
    catalog: INDUSTRIAL_CATALOG,
  },
  {
    id: 'extras',
    titleKey: 'shop.categories.extras.title',
    subtitleKey: 'shop.categories.extras.subtitle',
    descriptionKey: 'shop.categories.extras.description',
    badgeKey: 'shop.categories.extras.badge',
    machineCountKey: 'shop.categories.extras.itemCount',
    accent: 'violet',
    icon: '🛡️',
    catalog: [],
  },
];

export function getShopCategory(id: ShopCategoryId): ShopCategoryDef {
  const category = SHOP_CATEGORIES.find((c) => c.id === id);
  if (!category) throw new Error(`Unknown shop category: ${id}`);
  return category;
}

export function getShopCategoryPriceRange(category: ShopCategoryDef): { min: number; max: number } | null {
  if (!category.catalog.length) return null;
  const prices = category.catalog.map((e) => MACHINE_CONFIGS[e.type]?.price ?? 0).filter((p) => p > 0);
  if (!prices.length) return null;
  return { min: Math.min(...prices), max: Math.max(...prices) };
}
