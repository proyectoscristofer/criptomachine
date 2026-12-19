export interface AutomationAsic {
    id: string;
    type: string;
    level: number;
    status: 'active' | 'offline' | 'broken' | 'maintenance';
    durability: number;
    maxDurability?: number;
    energyCost: number;
    production: number;
    lastClaim: number;
    lastEnergyPaid?: number;
    createdAt: number;
    boughtAt: number;
    nextRepairDue?: number;
    offlineSince?: number;
    disasterPaused?: boolean;
    profitMultiplier?: number;
    totalEarned?: number;
}
export interface AutomationUser {
    balance: number;
    coupons: number;
    updatedAt: number;
    metaBotLastRunAt?: number;
}
export interface AutomationFarm {
    uid?: string;
    asics: AutomationAsic[];
    totalProduction: number;
    totalEnergyCost: number;
    updatedAt: number;
}
export interface FarmAutomationSummary {
    skipped: boolean;
    skipReason?: string;
    serviceFee?: number;
    rewardsClaimed?: number;
    energyPaid?: number;
    energyCost?: number;
    couponsUsed?: number;
    repaired?: number;
    repairCostTotal?: number;
    cooldownAdvanced?: boolean;
}
export interface FarmPendingActions {
    payEnergy: boolean;
    claimRewards: boolean;
    repair: boolean;
    /** Timestamp del siguiente vencimiento futuro (energía, cosecha o reparación) */
    nextActionAt: number | null;
}
/** Criterio de reparación compartido con runFarmJobTurn/runFarmJobAction */
export declare function isRepairDue(asic: AutomationAsic, now: number): boolean;
/** Qué acciones necesita la granja ahora mismo y cuándo vence la siguiente */
export declare function computeFarmPendingActions(asics: AutomationAsic[], now: number): FarmPendingActions;
export declare function estimateClaimableRewards(asics: AutomationAsic[], now: number): number;
export declare function claimBotRewards(asics: AutomationAsic[], now: number): {
    asics: AutomationAsic[];
    rewardsClaimed: number;
};
export declare function payBotEnergy(asics: AutomationAsic[], balance: number, coupons: number, now: number): {
    asics: AutomationAsic[];
    balance: number;
    coupons: number;
    energyCost: number;
    energyPaidCount: number;
    couponsUsed: number;
    ok: boolean;
};
/**
 * Procesa la granja máquina por máquina: reparar (si toca) → pagar luz → cobrar recompensa.
 * Así el saldo de una máquina puede financiar la siguiente.
 * `chargeServiceFee`: MetaBot cobra 5% al final si hubo claims y hay saldo; trabajadores no.
 */
export declare function runFarmAutomationActions(userData: AutomationUser, farmData: AutomationFarm, now: number, options: {
    chargeServiceFee: boolean;
}): {
    user: AutomationUser;
    farm: AutomationFarm;
    summary: FarmAutomationSummary;
};
//# sourceMappingURL=farmAutomation.d.ts.map