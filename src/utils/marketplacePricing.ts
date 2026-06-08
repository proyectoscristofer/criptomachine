import { MACHINE_CONFIGS } from '../config/machines';
import { REPAIR_CYCLE_DAYS } from '../config/machineBalance';
import type { ASIC } from '../types';
import { effectiveNetDailyProfit, getMaxDurability } from './asicEconomy';
import { getMachineTierIndex, getMachineLine } from '../config/machineLines';
import { REWARD_CYCLE_MS } from './rewardCycle';

export interface MarketplacePriceBreakdown {
  catalogPrice: number;
  evolutionTier: number;
  evolutionBonus: number;
  usageBonus: number;
  profitabilityFactor: number;
  conditionFactor: number;
  suggestedPrice: number;
  minPrice: number;
  maxPrice: number;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function catalogNetDaily(type: string): number {
  const cfg = MACHINE_CONFIGS[type];
  if (!cfg) return 0;
  return cfg.production - cfg.energyCost - cfg.repairCost / REPAIR_CYCLE_DAYS;
}

/** Precio sugerido según evolución, uso (ganancias), rentabilidad y estado */
export function suggestMarketplacePrice(asic: ASIC): MarketplacePriceBreakdown {
  const cfg = MACHINE_CONFIGS[asic.type];
  const catalogPrice = cfg?.price ?? 100;
  const line = getMachineLine(asic.type);
  const tier = line != null ? getMachineTierIndex(asic.type) : 0;

  const evolutionBonus = round2(catalogPrice * tier * 0.12);

  const totalEarned = asic.totalEarned ?? 0;
  const usageBonus = round2(Math.min(totalEarned * 0.1, catalogPrice * 0.45));

  const expectedNet = catalogNetDaily(asic.type);
  const actualNet = effectiveNetDailyProfit(asic);
  const profitabilityFactor =
    expectedNet > 0 ? round2(Math.min(1.25, Math.max(0.55, actualNet / expectedNet))) : 1;

  const maxD = getMaxDurability(asic);
  const durabilityRatio = maxD > 0 ? asic.durability / maxD : 1;
  const profitMult = asic.profitMultiplier ?? 1;
  const maxDurabilityRatio = maxD / 100;
  const conditionFactor = round2(
    Math.min(1, Math.max(0.4, durabilityRatio * 0.5 + profitMult * 0.3 + maxDurabilityRatio * 0.2))
  );

  const daysOwned = Math.max(0, (Date.now() - asic.boughtAt) / REWARD_CYCLE_MS);
  const tenureBonus = round2(Math.min(catalogPrice * 0.08, daysOwned * catalogPrice * 0.008));

  const raw =
    (catalogPrice + evolutionBonus + usageBonus + tenureBonus) *
    profitabilityFactor *
    (0.55 + 0.45 * conditionFactor);

  const minPrice = round2(catalogPrice * 0.3);
  const maxPrice = round2(catalogPrice * 1.35);
  const suggestedPrice = round2(Math.min(maxPrice, Math.max(minPrice, raw)));

  return {
    catalogPrice,
    evolutionTier: tier,
    evolutionBonus,
    usageBonus,
    profitabilityFactor,
    conditionFactor,
    suggestedPrice,
    minPrice,
    maxPrice,
  };
}

