/** IP from which Cryptomus sends webhooks (optional inbound check). */
export declare const CRYPTOMUS_WEBHOOK_IP = "91.227.144.54";
export declare const CRYPTOMUS_SECRETS: readonly ["CRYPTOMUS_MERCHANT_ID", "CRYPTOMUS_PAYMENT_API_KEY", "CRYPTOMUS_PAYOUT_API_KEY"];
export type CryptomusErrorKey = 'api_error';
export interface CryptomusApiError {
    key: CryptomusErrorKey;
    message: string;
}
export interface CryptomusPaymentResult {
    uuid: string;
    order_id: string;
    amount: string;
    payer_amount: string;
    payer_currency: string;
    currency: string;
    network: string;
    address: string;
    payment_status: string;
    url?: string;
    expired_at?: number;
    is_final?: boolean;
}
export interface CryptomusPayoutResult {
    uuid: string;
    order_id: string;
    amount: string;
    currency: string;
    network: string;
    address: string;
    status: string;
    txid?: string | null;
    is_final?: boolean;
}
export interface CryptomusPaymentService {
    network: string;
    currency: string;
    is_available: boolean;
    limit?: {
        min_amount?: string;
        max_amount?: string;
    };
}
export declare function signCryptomusBody(data: Record<string, unknown>, apiKey: string): string;
export declare function verifyCryptomusWebhook(body: Record<string, unknown>, apiKey: string): boolean;
declare function parseCryptomusError(message: string): CryptomusApiError;
export declare function getPaymentWebhookUrl(): string;
export declare function getPayoutWebhookUrl(): string;
export declare function isCryptomusConfigured(): boolean;
export interface CryptomusAutomationDiagnostics {
    configured: boolean;
    merchantId: boolean;
    paymentApiKey: boolean;
    payoutApiKey: boolean;
}
export declare function getCryptomusAutomationDiagnostics(): CryptomusAutomationDiagnostics;
export declare function createCryptomusPayment(input: {
    amountUsd: number;
    orderId: string;
    toCurrency: string;
    network: string;
    lifetimeSec?: number;
}): Promise<CryptomusPaymentResult>;
export declare function getCryptomusPaymentInfo(ref: {
    uuid?: string;
    orderId?: string;
}): Promise<CryptomusPaymentResult>;
export declare function getCryptomusPaymentServices(): Promise<CryptomusPaymentService[]>;
export declare function createCryptomusPayout(input: {
    amountUsd: number;
    orderId: string;
    toCurrency: string;
    network: string;
    address: string;
}): Promise<CryptomusPayoutResult>;
export declare function getCryptomusPayoutInfo(ref: {
    uuid?: string;
    orderId?: string;
}): Promise<CryptomusPayoutResult>;
export interface CryptomusWalletBalance {
    uuid: string;
    balance: string;
    currency_code: string;
}
/** Business wallet balances (USDT, BTC, …). */
export declare function getCryptomusWalletBalances(): Promise<CryptomusWalletBalance[]>;
export { parseCryptomusError };
//# sourceMappingURL=cryptomus.d.ts.map