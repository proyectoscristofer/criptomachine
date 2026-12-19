import type { ASIC } from '../types';
import { canPayFarmEnergyWithCoupon, ENERGY_COUPON_FARM_DAYS } from './energyCoupons';
import { selectEnergyPaymentTargets } from './energyCycle';

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export interface EnergyPaymentEstimate {
  machineCount: number;
  totalEnergy: number;
  canUseCoupon: boolean;
  couponsUsed: number;
  mcmWithCoupons: number;
  mcmOnly: number;
}

export function estimateEnergyPayment(
  asics: ASIC[],
  asicIds: string[] | undefined,
  opts: { coupons: number; energyMultiplier?: number }
): EnergyPaymentEstimate | null {
  const targets = selectEnergyPaymentTargets(asics, asicIds, {
    includeOffline: !asicIds?.length,
  });
  if (targets.length === 0) return null;

  const mult = opts.energyMultiplier ?? 1;
  const totalEnergy = round2(
    targets.reduce((sum, a) => sum + a.energyCost, 0) * mult
  );
  const canUseCoupon = canPayFarmEnergyWithCoupon(opts.coupons, asicIds);

  return {
    machineCount: targets.length,
    totalEnergy,
    canUseCoupon,
    couponsUsed: canUseCoupon ? ENERGY_COUPON_FARM_DAYS : 0,
    mcmWithCoupons: canUseCoupon ? 0 : totalEnergy,
    mcmOnly: totalEnergy,
  };
}
