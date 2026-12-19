/** 1 cupón = 1 día completo de energía para toda la granja (pago global). */
export const ENERGY_COUPON_FARM_DAYS = 1;

export function isFarmWideEnergyPayment(asicIds?: string[]): boolean {
  return !asicIds?.length;
}

export function canPayFarmEnergyWithCoupon(coupons: number, asicIds?: string[]): boolean {
  return isFarmWideEnergyPayment(asicIds) && coupons >= ENERGY_COUPON_FARM_DAYS;
}

export interface FarmEnergyPaymentSplit {
  couponsUsed: number;
  balanceDeduction: number;
  totalEnergyCost: number;
}

export function splitFarmEnergyPayment(
  totalEnergyCost: number,
  balance: number,
  coupons: number,
  useCoupons: boolean,
  asicIds?: string[]
): FarmEnergyPaymentSplit | { error: 'insufficient_balance' | 'insufficient_coupons' } {
  if (useCoupons && canPayFarmEnergyWithCoupon(coupons, asicIds)) {
    return {
      couponsUsed: ENERGY_COUPON_FARM_DAYS,
      balanceDeduction: 0,
      totalEnergyCost,
    };
  }

  if (balance < totalEnergyCost) {
    return { error: 'insufficient_balance' };
  }

  return {
    couponsUsed: 0,
    balanceDeduction: totalEnergyCost,
    totalEnergyCost,
  };
}
