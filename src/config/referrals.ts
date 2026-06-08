import type { MachineType } from '../types';

/** Puntos por cada referido que compra su primera máquina */
export const REFERRAL_POINTS_PER_REFERRAL = 1;

/** Puntos necesarios para reclamar la recompensa */
export const REFERRAL_POINTS_FOR_REWARD = 4;

/** Máquina otorgada al canjear 4 puntos */
export const REFERRAL_REWARD_MACHINE: MachineType = 'Spark-V1';

/** Cupones de energía para el referidor cuando un referido compra su primera máquina */
export const REFERRAL_FIRST_MACHINE_COUPONS = 3;
