import { type WithdrawalNetworkId } from './config/withdrawalPayout';
export type WithdrawalStatus = 'pending' | 'processing' | 'completed' | 'failed';
export interface WithdrawalDoc {
    uid: string;
    amountMcm: number;
    feeMcm: number;
    netMcm: number;
    feeRate: number;
    status: WithdrawalStatus;
    balanceAfter: number;
    requestedAt: number;
    processAt: number;
    completedAt?: number;
    refundedAt?: number;
    payoutNetwork?: WithdrawalNetworkId;
    payoutAddress?: string;
    payoutBatchId?: string;
    payoutItemId?: string;
    payoutStatus?: string;
    payoutTxHash?: string;
    failureReason?: string;
    createdAt: number;
    updatedAt: number;
}
export declare function processDueWithdrawalsForUser(uid: string): Promise<number>;
export declare const requestWithdrawal: import("firebase-functions/https").CallableFunction<any, Promise<{
    success?: boolean;
    data?: Record<string, unknown>;
}>, unknown>;
export declare const syncWithdrawals: import("firebase-functions/https").CallableFunction<any, Promise<{
    success?: boolean;
    data?: Record<string, unknown>;
}>, unknown>;
export declare const setWithdrawalPayout: import("firebase-functions/https").CallableFunction<any, Promise<unknown>, unknown>;
export declare const getWithdrawalConfig: import("firebase-functions/https").CallableFunction<any, Promise<{
    success?: boolean;
    data?: Record<string, unknown>;
}>, unknown>;
/** Sincroniza estado de retiros en proceso con NOWPayments */
export declare const processPendingWithdrawals: import("firebase-functions/v2/scheduler").ScheduleFunction;
//# sourceMappingURL=withdrawals.d.ts.map