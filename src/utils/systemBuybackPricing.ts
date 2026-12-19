import { MACHINE_CONFIGS } from '../config/machines';
import {
  FRAGMENTS_PER_BOX,
  FRAGMENTS_REQUIRED_FOR_EVOLUTION,
  SURPRISE_BOXES,
} from '../config/fragments';
import { getMachineLine, getMachineTierIndex } from '../config/machineLines';
import type { MachineLine } from '../config/machineLines';
import type { FragmentStep } from '../config/fragments';
import type { ASIC } from '../types';

/** Descuento al vender al sistema (30 % menos del coste base) */
export const SYSTEM_BUYBACK_DISCOUNT = 0.3;
/** Tope: nunca más del 85 % del precio de catálogo */
export const SYSTEM_BUYBACK_CATALOG_CAP = 0.85;
export const SYSTEM_SELL_COOLDOWN_MINUTES = 5;
export const SYSTEM_SELL_COOLDOWN_MS = SYSTEM_SELL_COOLDOWN_MINUTES * 60 * 1000;

export interface SystemBuybackFragmentStep {
  step: FragmentStep;
  cost: number;
}

export interface SystemBuybackBreakdown {
  catalogPrice: number;
  fragmentCost: number;
  fragmentSteps: SystemBuybackFragmentStep[];
  baseCost: number;
  discountedPrice: number;
  catalogCap: number;
  buybackPrice: number;
  wasCapped: boolean;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

/** Coste esperado en cajas para obtener 10 fragmentos de un paso concreto */
export function expectedCostForEvolutionFragments(
  line: MachineLine,
  step: FragmentStep
): number {
  const box = SURPRISE_BOXES.find((b) => b.line === line);
  if (!box) return 0;

  const weight = box.weights[step - 1];
  const total = box.weights.reduce((a, b) => a + b, 0);
  const expectedPerBox = (FRAGMENTS_PER_BOX * weight) / total;
  const boxesNeeded = FRAGMENTS_REQUIRED_FOR_EVOLUTION / expectedPerBox;
  return round2(boxesNeeded * box.price);
}

export function getSystemBuybackBreakdown(machineType: string): SystemBuybackBreakdown | null {
  const cfg = MACHINE_CONFIGS[machineType];
  if (!cfg) return null;

  const line = getMachineLine(machineType);
  if (!line) return null;

  const tierIndex = getMachineTierIndex(machineType);
  const catalogPrice = cfg.price;
  const fragmentSteps: SystemBuybackFragmentStep[] = [];

  for (let step = 1; step <= tierIndex; step++) {
    const cost = expectedCostForEvolutionFragments(line, step as FragmentStep);
    fragmentSteps.push({ step: step as FragmentStep, cost });
  }

  const fragmentCost = round2(fragmentSteps.reduce((sum, s) => sum + s.cost, 0));
  const baseCost = round2(catalogPrice + fragmentCost);
  const discountedPrice = round2(baseCost * (1 - SYSTEM_BUYBACK_DISCOUNT));
  const catalogCap = round2(catalogPrice * SYSTEM_BUYBACK_CATALOG_CAP);
  const wasCapped = discountedPrice > catalogCap;
  const buybackPrice = round2(Math.min(discountedPrice, catalogCap));

  return {
    catalogPrice,
    fragmentCost,
    fragmentSteps,
    baseCost,
    discountedPrice,
    catalogCap,
    buybackPrice,
    wasCapped,
  };
}

export function getSystemBuybackPrice(machineType: string): number {
  return getSystemBuybackBreakdown(machineType)?.buybackPrice ?? 0;
}

export function getSystemSellCooldownRemaining(
  asic: Pick<ASIC, 'boughtAt'>,
  now = Date.now()
): number {
  const elapsed = now - asic.boughtAt;
  return Math.max(0, SYSTEM_SELL_COOLDOWN_MS - elapsed);
}

export function canSellToSystemNow(asic: Pick<ASIC, 'boughtAt'>, now = Date.now()): boolean {
  return getSystemSellCooldownRemaining(asic, now) === 0;
}

export function formatCooldownRemaining(ms: number): string {
  if (ms >= 60 * 60 * 1000) {
    const hours = Math.ceil(ms / (60 * 60 * 1000));
    return hours <= 1 ? '1 h' : `${hours} h`;
  }
  const minutes = Math.ceil(ms / (60 * 1000));
  return minutes <= 1 ? '1 min' : `${minutes} min`;
}

/** @deprecated Use formatCooldownRemaining */
export function formatCooldownHours(ms: number): string {
  return formatCooldownRemaining(ms);
}
