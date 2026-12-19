export const REFERRAL_POINTS_PER_REFERRAL = 1;
export const REFERRAL_POINTS_FOR_REWARD = 4;
export const REFERRAL_REWARD_MACHINE = 'Spark-V1';
/** Cupones de energía para el referidor cuando un referido compra su primera máquina */
export const REFERRAL_FIRST_MACHINE_COUPONS = 3;

/** Porcentaje de la producción diaria del referido acreditado al referidor (sin afectar al referido) */
export const REFERRAL_PRODUCTION_SHARE_RATE = 0.1;
/** Duración del boost de producción por referido (90 días) */
export const REFERRAL_PRODUCTION_BOOST_MS = 90 * 24 * 60 * 60 * 1000;
/** Descuento en la primera máquina para referidos de usuarios en lista promo admin */
export const REFERRAL_FIRST_PURCHASE_DISCOUNT_RATE = 0.1;
/** Intervalo de acumulación del 10% (cada 24 h) */
export const REFERRAL_ACCRUAL_INTERVAL_MS = 24 * 60 * 60 * 1000;
