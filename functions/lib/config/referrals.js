"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.REFERRAL_ACCRUAL_INTERVAL_MS = exports.REFERRAL_FIRST_PURCHASE_DISCOUNT_RATE = exports.REFERRAL_PRODUCTION_BOOST_MS = exports.REFERRAL_PRODUCTION_SHARE_RATE = exports.REFERRAL_FIRST_MACHINE_COUPONS = exports.REFERRAL_REWARD_MACHINE = exports.REFERRAL_POINTS_FOR_REWARD = exports.REFERRAL_POINTS_PER_REFERRAL = void 0;
exports.REFERRAL_POINTS_PER_REFERRAL = 1;
exports.REFERRAL_POINTS_FOR_REWARD = 4;
exports.REFERRAL_REWARD_MACHINE = 'Spark-V1';
/** Cupones de energía para el referidor cuando un referido compra su primera máquina */
exports.REFERRAL_FIRST_MACHINE_COUPONS = 3;
/** Porcentaje de la producción diaria del referido acreditado al referidor (sin afectar al referido) */
exports.REFERRAL_PRODUCTION_SHARE_RATE = 0.1;
/** Duración del boost de producción por referido (90 días) */
exports.REFERRAL_PRODUCTION_BOOST_MS = 90 * 24 * 60 * 60 * 1000;
/** Descuento en la primera máquina para referidos de usuarios en lista promo admin */
exports.REFERRAL_FIRST_PURCHASE_DISCOUNT_RATE = 0.1;
/** Intervalo de acumulación del 10% (cada 24 h) */
exports.REFERRAL_ACCRUAL_INTERVAL_MS = 24 * 60 * 60 * 1000;
//# sourceMappingURL=referrals.js.map