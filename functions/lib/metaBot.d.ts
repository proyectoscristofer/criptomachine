export interface MetaBotRunSummary {
    skipped: boolean;
    skipReason?: string;
    serviceFee?: number;
    rewardsClaimed?: number;
    repaired?: number;
    repairCostTotal?: number;
    energyPaid?: number;
    energyCost?: number;
    couponsUsed?: number;
    cooldownAdvanced?: boolean;
}
export declare function runMetaBotForUser(uid: string): Promise<MetaBotRunSummary>;
export declare const purchaseMetaBot: import("firebase-functions/https").CallableFunction<any, Promise<{
    success?: boolean;
    data?: Record<string, unknown>;
}>, unknown>;
/** Client-triggered sync when 24 h elapsed — complements hourly scheduler */
export declare const syncMetaBot: import("firebase-functions/https").CallableFunction<any, Promise<{
    success?: boolean;
    data?: Record<string, unknown>;
}>, unknown>;
export declare const setMetaBotEnabled: import("firebase-functions/https").CallableFunction<any, Promise<{
    success?: boolean;
    data?: Record<string, unknown>;
}>, unknown>;
/** Hourly sweep: runs daily automation for users with active Meta Bot rental */
export declare const processMetaBot: import("firebase-functions/v2/scheduler").ScheduleFunction;
//# sourceMappingURL=metaBot.d.ts.map