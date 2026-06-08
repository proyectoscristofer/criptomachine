import * as admin from 'firebase-admin';
import type { WithdrawalDoc } from './withdrawals';
export declare function isPayoutAutomationConfigured(): boolean;
export declare function submitWithdrawalToNowPayments(withdrawalId: string, withdrawal: WithdrawalDoc, executeAtMs: number): Promise<{
    batchId: string;
    payoutItemId: string;
    payoutStatus: string;
}>;
export declare function markWithdrawalCompleted(withdrawalRef: admin.firestore.DocumentReference, data: WithdrawalDoc, opts?: {
    txHash?: string;
    payoutStatus?: string;
}): Promise<boolean>;
export declare function refundFailedWithdrawal(withdrawalRef: admin.firestore.DocumentReference, reason: string, payoutStatus?: string): Promise<boolean>;
export declare function syncWithdrawalPayoutStatus(withdrawalId: string, remoteStatus: string, txHash?: string | null): Promise<'completed' | 'failed' | 'unchanged'>;
export declare function pollProcessingWithdrawal(withdrawalId: string): Promise<void>;
export declare const nowPaymentsPayoutWebhook: import("firebase-functions/v2/https").HttpsFunction;
//# sourceMappingURL=withdrawalPayouts.d.ts.map