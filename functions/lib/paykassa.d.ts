export declare const PAYKASSA_SECRETS: readonly ["PAYKASSA_SCI_ID", "PAYKASSA_SCI_KEY", "PAYKASSA_API_ID", "PAYKASSA_API_PASSWORD", "PAYKASSA_TEST_MODE"];
/** PayKassa system IDs (from docs). */
export declare const PAYKASSA_SYSTEMS: {
    readonly BTC: 11;
    readonly BSC_BEP20: 31;
};
export type PaykassaErrorKey = 'api_error';
export interface PaykassaApiError {
    key: PaykassaErrorKey;
    message: string;
}
export interface PaykassaDepositResult {
    invoice: string;
    order_id: string;
    wallet: string;
    amount: string;
    system: string;
    currency: string;
    url: string;
    tag?: string | false;
}
export interface PaykassaTransactionResult {
    transaction: string;
    txid: string;
    shop_id: string;
    order_id: string;
    amount: string;
    fee: string;
    currency: string;
    system: string;
    address_from?: string;
    address: string;
    tag?: string;
    confirmations: string;
    required_confirmations: string;
    /** 'yes' — confirmed and credited, 'no' — not yet */
    status: string;
    static: string;
    date_update: string;
    explorer_address_link: string;
    explorer_transaction_link: string;
}
export interface PaykassaOrderResult {
    transaction: string;
    shop_id: string;
    order_id: string;
    amount: string;
    currency: string;
    system: string;
    address: string;
    tag?: string;
    hash: string;
    partial: string;
}
export interface PaykassaPayoutResult {
    shop_id: string;
    transaction: string;
    payment_id: string;
    txid: string;
    amount: string;
    amount_pay: string;
    system: string;
    currency: string;
    number: string;
    shop_commission_percent: string;
    shop_commission_amount: string;
    paid_commission: string;
}
export declare function isPaykassaConfigured(): boolean;
export interface PaykassaAutomationDiagnostics {
    configured: boolean;
    sciId: boolean;
    sciKey: boolean;
    apiId: boolean;
    apiPassword: boolean;
}
export declare function getPaykassaAutomationDiagnostics(): PaykassaAutomationDiagnostics;
/** Creates a deposit address (sci_create_order_get_data). */
export declare function createPaykassaDeposit(input: {
    systemId: number;
    currency: string;
    orderId: string;
    amountUsd: number;
}): Promise<PaykassaDepositResult>;
/** Confirms a transaction notification (sci_confirm_transaction_notification). */
export declare function confirmPaykassaTransaction(privateHash: string): Promise<PaykassaTransactionResult>;
/** Confirms an order notification (sci_confirm_order). */
export declare function confirmPaykassaOrder(privateHash: string): Promise<PaykassaOrderResult>;
/** Sends a payout from the merchant balance (api_payment). */
export declare function createPaykassaPayout(input: {
    systemId: number;
    currency: string;
    address: string;
    amountCrypto: number;
}): Promise<PaykassaPayoutResult>;
/** Merchant balances keyed like "binancesmartchain_bep20_usdt" (api_get_shop_balance). */
export declare function getPaykassaBalance(): Promise<Record<string, string>>;
/** Txids by invoice ID (api_get_shop_txids). */
export declare function getPaykassaTxIds(invoiceIds: string[]): Promise<Record<string, string[]>>;
/** Snapshot compatible con PaykassaWithdrawalSnapshot (config/withdrawPayoutConfig). */
export interface PaykassaPayoutSnapshot {
    status: string;
    tx_id?: string[];
    tx_url?: string;
}
/** Estado de un payout por su transaction id interno (api_get_shop_txids). */
export declare function getPaykassaPayoutStatus(transactionId: string): Promise<PaykassaPayoutSnapshot>;
/** Tx hash on-chain del payout, si ya fue transmitido. */
export declare function getPaykassaPayoutTxUrl(result: PaykassaPayoutResult): string | undefined;
/** Convierte USD → crypto para el payout. Stablecoins 1:1; BTC vía precio de mercado. */
export declare function convertUsdToPaykassaCrypto(systemId: number, currency: string, usdAmount: number): Promise<number>;
export declare function parsePaykassaError(message: string): PaykassaApiError;
//# sourceMappingURL=paykassa.d.ts.map