"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ENERGY_COUPON_FARM_DAYS = void 0;
exports.isFarmWideEnergyPayment = isFarmWideEnergyPayment;
exports.canPayFarmEnergyWithCoupon = canPayFarmEnergyWithCoupon;
exports.splitFarmEnergyPayment = splitFarmEnergyPayment;
/** 1 cupón = 1 día completo de energía para toda la granja (pago global). */
exports.ENERGY_COUPON_FARM_DAYS = 1;
function isFarmWideEnergyPayment(asicIds) {
    return !asicIds?.length;
}
function canPayFarmEnergyWithCoupon(coupons, asicIds) {
    return isFarmWideEnergyPayment(asicIds) && coupons >= exports.ENERGY_COUPON_FARM_DAYS;
}
function splitFarmEnergyPayment(totalEnergyCost, balance, coupons, useCoupons, asicIds) {
    if (useCoupons && canPayFarmEnergyWithCoupon(coupons, asicIds)) {
        return {
            couponsUsed: exports.ENERGY_COUPON_FARM_DAYS,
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
//# sourceMappingURL=energyCoupons.js.map