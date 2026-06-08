export declare function isNowPaymentsSandbox(): boolean;
export declare function getNowPaymentsModeLabel(): 'sandbox' | 'live';
export declare function getNowPaymentsApiKey(): string;
export declare function getNowPaymentsIpnSecret(): string;
export declare function getWebhookUrl(): string;
export declare function getPayoutWebhookUrl(): string;
export declare function getNowPaymentsEmail(): string;
export declare function getNowPaymentsPassword(): string;
export declare function getNowPaymentsPayout2faSecret(): string;
export type NowPaymentsErrorKey = 'invalid_ip' | 'api_error';
export interface NowPaymentsApiError {
    key: NowPaymentsErrorKey;
    message: string;
    rejectedIp?: string;
}
/** Parses NOWPayments API error text (e.g. "Access denied | Invalid IP - …"). */
export declare function parseNowPaymentsError(message: string): NowPaymentsApiError;
export interface CreatePaymentPayload {
    price_amount: number;
    price_currency: string;
    pay_currency: string;
    ipn_callback_url: string;
    order_id: string;
    order_description: string;
    is_fixed_rate?: boolean;
    is_fee_paid_by_user?: boolean;
}
export interface NowPaymentResponse {
    payment_id: number | string;
    payment_status: string;
    pay_address: string;
    pay_amount: number;
    pay_currency: string;
    price_amount: number;
    price_currency: string;
    order_id?: string;
    invoice_url?: string;
    expiration_estimate_date?: string;
    created_at?: string;
    updated_at?: string;
}
export declare function createNowPayment(payload: CreatePaymentPayload): Promise<NowPaymentResponse>;
export interface MinAmountResponse {
    currency_from: string;
    currency_to: string;
    min_amount: number;
    fiat_equivalent?: number;
}
export interface EstimateResponse {
    currency_from: string;
    currency_to: string;
    amount: number;
    estimated_amount: number;
}
export interface NowPaymentsRateOptions {
    isFixedRate: boolean;
    isFeePaidByUser: boolean;
}
export declare function getNowPaymentsEstimate(amount: number, currencyFrom: string, currencyTo: string): Promise<EstimateResponse>;
export declare function getNowPaymentsMinAmountUsd(payCurrency: string, options: NowPaymentsRateOptions): Promise<number>;
/** Comprueba que el USD solicitado genera suficiente crypto según /estimate vs /min-amount */
export declare function validateUsdMeetsCryptoMinimum(amountUsd: number, payCurrency: string, options: NowPaymentsRateOptions): Promise<{
    ok: true;
} | {
    ok: false;
    minUsd: number;
    payCrypto: number;
    minCrypto: number;
}>;
export interface NowPaymentsBalanceEntry {
    amount: number;
    pendingAmount: number;
}
export declare function getNowPaymentsBalance(): Promise<Record<string, NowPaymentsBalanceEntry>>;
export declare function getNowPaymentStatus(paymentId: string | number): Promise<NowPaymentResponse>;
export interface CreatePayoutWithdrawalItem {
    address: string;
    currency: string;
    fiat_amount: number;
    fiat_currency: string;
    ipn_callback_url?: string;
    unique_external_id?: string;
    payout_description?: string;
}
export interface CreatePayoutPayload {
    ipn_callback_url: string;
    withdrawals: CreatePayoutWithdrawalItem[];
    execute_at?: string;
    interval?: 'ONETIME';
}
export interface NowPayoutWithdrawalItem {
    id: string;
    address: string;
    currency: string;
    amount: string;
    status: string;
    batch_withdrawal_id?: string;
    hash?: string | null;
    error?: string | null;
    unique_external_id?: string | null;
}
export interface CreatePayoutResponse {
    id: string;
    withdrawals: NowPayoutWithdrawalItem[];
}
export interface NowPayoutStatusResponse {
    id: string;
    address: string;
    currency: string;
    amount: string;
    status: string;
    hash?: string | null;
    error?: string | null;
    unique_external_id?: string | null;
}
export declare function authenticateNowPayments(): Promise<string>;
export declare function createNowPayout(payload: CreatePayoutPayload, jwt: string): Promise<CreatePayoutResponse>;
export declare function verifyNowPayout(batchId: string, verificationCode: string, jwt: string): Promise<void>;
export declare function getNowPayoutStatus(payoutId: string): Promise<NowPayoutStatusResponse>;
export declare function verifyNowPaymentsSignature(body: Record<string, unknown>, signatureHeader: string | undefined): boolean;
//# sourceMappingURL=nowpayments.d.ts.map