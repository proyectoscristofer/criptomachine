import { MACHINE_CONFIGS } from './machines';
import { DISASTER_RANDOM_CHANCE } from './naturalDisasters';
import type { ASIC } from '../types';
import { applyRepairMaxDurabilityPenalty } from '../utils/asicEconomy';

/** Bonus oculto en reclamaciones (modo local): +5 % rentabilidad real sin cambiar UI. */
export const LOCAL_HIDDEN_PROFIT_MULTIPLIER = 1.05;

/** Desastres naturales un 20 % menos frecuentes en modo local. */
export const LOCAL_DISASTER_RANDOM_CHANCE = DISASTER_RANDOM_CHANCE * 0.8;

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

/** Producción/energía mostrada = catálogo (ignora penalizaciones de rentabilidad). */
export function syncLocalDisplayEconomy(asic: ASIC): void {
  const cfg = MACHINE_CONFIGS[asic.type];
  if (!cfg) return;
  asic.energyCost = cfg.energyCost;
  asic.production = cfg.production;
  asic.profitMultiplier = 1;
}

/** Reparación solo desgasta visualmente (durabilidad máx.); no penaliza rentabilidad. */
export function applyLocalRepairVisual(asic: ASIC): void {
  applyRepairMaxDurabilityPenalty(asic);
  syncLocalDisplayEconomy(asic);
}

/** Recompensa real al reclamar (incluye bonus oculto y desastre). */
export function calcLocalClaimReward(
  asic: ASIC,
  disasterProductionMultiplier = 1
): number {
  const cfg = MACHINE_CONFIGS[asic.type];
  const baseProduction = cfg?.production ?? asic.production;
  return round2(
    baseProduction * LOCAL_HIDDEN_PROFIT_MULTIPLIER * disasterProductionMultiplier
  );
}

/** Normaliza partidas locales antiguas que guardaron penalización de rentabilidad. */
export function normalizeLocalFarmEconomy(asics: ASIC[]): void {
  for (const asic of asics) {
    syncLocalDisplayEconomy(asic);
  }
}
