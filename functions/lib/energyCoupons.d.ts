/** 1 cupón = 1 día completo de energía para toda la granja (pago global). */
export declare const ENERGY_COUPON_FARM_DAYS = 1;
export declare function isFarmWideEnergyPayment(asicIds?: string[]): boolean;
export declare function canPayFarmEnergyWithCoupon(coupons: number, asicIds?: string[]): boolean;
export interface FarmEnergyPaymentSplit {
    couponsUsed: number;
    balanceDeduction: number;
    totalEnergyCost: number;
}
export declare function splitFarmEnergyPayment(totalEnergyCost: number, balance: number, coupons: number, useCoupons: boolean, asicIds?: string[]): FarmEnergyPaymentSplit | {
    error: 'insufficient_balance' | 'insufficient_coupons';
};
//# sourceMappingURL=energyCoupons.d.ts.map