import * as admin from 'firebase-admin';
import { type PaykassaWithdrawalSnapshot } from './config/withdrawPayoutConfig';
import { getPaykassaAutomationDiagnostics, type PaykassaPayoutResult } from './paykassa';
import type { WithdrawalDoc } from './withdrawals';
/** Firebase/GCP egress path — secrets de PayKassa (SCI + API). */
export declare const PAYKASSA_WITHDRAWAL_SECRETS: readonly ["PAYKASSA_SCI_ID", "PAYKASSA_SCI_KEY", "PAYKASSA_API_ID", "PAYKASSA_API_PASSWORD", "PAYKASSA_TEST_MODE"];
export declare function isPayoutAutomationConfigured(): boolean;
export type PayoutAutomationDiagnostics = ReturnType<typeof getPaykassaAutomationDiagnostics>;
export declare function getPayoutAutomationDiagnostics(): PayoutAutomationDiagnostics;
export declare function isInsufficientLiquidityError(message: string): boolean;
export type PayoutAttemptResult = 'submitted' | 'deferred';
export declare function deferWithdrawalForLiquidity(withdrawalRef: admin.firestore.DocumentReference, withdrawalId: string, withdrawal: WithdrawalDoc, reason: string): Promise<void>;
export declare function executeWithdrawalPayout(withdrawalId: string, withdrawal: WithdrawalDoc): Promise<PayoutAttemptResult>;
export declare function processDeferredWithdrawalsBatch(): Promise<number>;
export declare function submitWithdrawalToPaykassa(withdrawalId: string, withdrawal: WithdrawalDoc): Promise<PaykassaPayoutResult>;
export declare function markWithdrawalCompleted(withdrawalRef: admin.firestore.DocumentReference, data: WithdrawalDoc, opts?: {
    txHash?: string;
    payoutStatus?: string;
}): Promise<boolean>;
export declare function refundFailedWithdrawal(withdrawalRef: admin.firestore.DocumentReference, reason: string, payoutStatus?: string): Promise<boolean>;
export declare function syncWithdrawalPayoutStatus(withdrawalId: string, remote: PaykassaWithdrawalSnapshot): Promise<'completed' | 'failed' | 'unchanged'>;
export declare function pollProcessingWithdrawal(withdrawalId: string): Promise<void>;
//# sourceMappingURL=withdrawalPayouts.d.ts.map