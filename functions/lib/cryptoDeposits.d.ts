import { type CryptoDepositAsset } from './config/depositConfig';
export type CryptoDepositStatus = 'waiting' | 'confirming' | 'confirmed' | 'sending' | 'partially_paid' | 'finished' | 'failed' | 'refunded' | 'expired';
export interface CryptoDepositDoc {
    uid: string;
    orderId: string;
    asset: CryptoDepositAsset;
    payCurrency: string;
    network: string;
    amountUsd: number;
    amountMcm: number;
    payAmount: number;
    payAddress: string;
    paymentId: string;
    paymentStatus: CryptoDepositStatus;
    credited: boolean;
    creditedAt?: number;
    invoiceUrl?: string;
    sandbox?: boolean;
    expiresAt: number;
    createdAt: number;
    updatedAt: number;
}
export declare const createCryptoDeposit: import("firebase-functions/v2/https").CallableFunction<any, Promise<{
    success?: boolean;
    data?: Record<string, unknown>;
}>, unknown>;
export declare const getCryptoPaymentConfig: import("firebase-functions/v2/https").CallableFunction<any, Promise<unknown>, unknown>;
export declare const nowPaymentsWebhook: import("firebase-functions/v2/https").HttpsFunction;
export declare const syncCryptoDeposit: import("firebase-functions/v2/https").CallableFunction<any, Promise<{
    success?: boolean;
    data?: Record<string, unknown>;
}>, unknown>;
//# sourceMappingURL=cryptoDeposits.d.ts.map