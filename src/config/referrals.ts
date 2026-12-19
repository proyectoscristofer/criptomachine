import type { MachineType } from '../types';

/** Puntos por cada referido que compra su primera máquina */
export const REFERRAL_POINTS_PER_REFERRAL = 1;

/** Puntos necesarios para reclamar la recompensa */
export const REFERRAL_POINTS_FOR_REWARD = 4;

/** Máquina otorgada al canjear 4 puntos */
export const REFERRAL_REWARD_MACHINE: MachineType = 'Spark-V1';

/** Cupones de energía para el referidor cuando un referido compra su primera máquina */
export const REFERRAL_FIRST_MACHINE_COUPONS = 3;

/** Porcentaje de la producción diaria del referido acreditado al referidor */
export const REFERRAL_PRODUCTION_SHARE_RATE = 0.1;
/** Duración del boost de producción por referido (90 días) */
export const REFERRAL_PRODUCTION_BOOST_MS = 90 * 24 * 60 * 60 * 1000;
/** Descuento en la primera máquina para referidos de usuarios en lista promo admin */
export const REFERRAL_FIRST_PURCHASE_DISCOUNT_RATE = 0.1;
