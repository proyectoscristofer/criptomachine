import { logger } from 'firebase-functions/v2';

/**
 * PayKassa payment gateway — SCI (deposits) + API (payouts).
 * Docs: https://paykassa.pro/docs/
 * SCI: https://paykassa.app/sci/0.4/index.php
 * API: https://paykassa.app/api/0.9/index.php
 */

const SCI_URL = 'https://paykassa.app/sci/0.4/index.php';
const API_URL = 'https://paykassa.app/api/0.9/index.php';

export const PAYKASSA_SECRETS = [
  'PAYKASSA_SCI_ID',
  'PAYKASSA_SCI_KEY',
  'PAYKASSA_API_ID',
  'PAYKASSA_API_PASSWORD',
  'PAYKASSA_TEST_MODE',
] as const;

/** PayKassa system IDs (from docs). */
export const PAYKASSA_SYSTEMS = {
  BTC: 11,
  BSC_BEP20: 31,
} as const;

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

interface PaykassaResponse<T> {
  error: boolean;
  message: string;
  data: T;
}

function getSciId(): string {
  return process.env.PAYKASSA_SCI_ID?.trim() ?? '';
}

function getSciKey(): string {
  return process.env.PAYKASSA_SCI_KEY?.trim() ?? '';
}

function getApiId(): string {
  return process.env.PAYKASSA_API_ID?.trim() ?? '';
}

function getApiPassword(): string {
  return process.env.PAYKASSA_API_PASSWORD?.trim() ?? '';
}

/** Merchant ID = SCI ID (PayKassa uses the same merchant for SCI and API). */
function getShopId(): string {
  return getSciId();
}

export function isPaykassaConfigured(): boolean {
  return Boolean(getSciId() && getSciKey() && getApiId() && getApiPassword());
}

export interface PaykassaAutomationDiagnostics {
  configured: boolean;
  sciId: boolean;
  sciKey: boolean;
  apiId: boolean;
  apiPassword: boolean;
}

export function getPaykassaAutomationDiagnostics(): PaykassaAutomationDiagnostics {
  return {
    configured: isPaykassaConfigured(),
    sciId: Boolean(getSciId()),
    sciKey: Boolean(getSciKey()),
    apiId: Boolean(getApiId()),
    apiPassword: Boolean(getApiPassword()),
  };
}

async function paykassaPost<T>(
  url: string,
  params: Record<string, unknown>
): Promise<T> {
  const body = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null) continue;
    if (Array.isArray(value)) {
      body.set(key, JSON.stringify(value));
    } else {
      body.set(key, String(value));
    }
  }

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body.toString(),
  });

  const json = (await res.json()) as PaykassaResponse<T> & { message?: string };
  if (!res.ok || json.error) {
    const detail = json.message || `PayKassa HTTP ${res.status}`;
    logger.warn('paykassaPost failed', { url, detail });
    throw new Error(detail);
  }
  return json.data;
}

function isTestMode(): boolean {
  return process.env.PAYKASSA_TEST_MODE?.trim().toLowerCase() === 'true';
}

function sciParams(func: string, extra: Record<string, unknown>): Record<string, unknown> {
  return {
    func,
    sci_id: getSciId(),
    sci_key: getSciKey(),
    test: isTestMode(),
    ...extra,
  };
}

function apiParams(func: string, extra: Record<string, unknown>): Record<string, unknown> {
  return {
    func,
    api_id: getApiId(),
    api_key: getApiPassword(),
    shop_id: getShopId(),
    test: isTestMode(),
    ...extra,
  };
}

/** Creates a deposit address (sci_create_order_get_data). */
export async function createPaykassaDeposit(input: {
  systemId: number;
  currency: string;
  orderId: string;
  amountUsd: number;
}): Promise<PaykassaDepositResult> {
  if (!getSciId() || !getSciKey()) {
    throw new Error('PAYKASSA_SCI_ID / PAYKASSA_SCI_KEY not configured');
  }
  return paykassaPost<PaykassaDepositResult>(
    SCI_URL,
    sciParams('sci_create_order_get_data', {
      amount: input.amountUsd.toFixed(2),
      system: input.systemId,
      currency: input.currency,
      order_id: input.orderId,
      comment: `MCM deposit ${input.orderId}`,
    })
  );
}

/** Confirms a transaction notification (sci_confirm_transaction_notification). */
export async function confirmPaykassaTransaction(
  privateHash: string
): Promise<PaykassaTransactionResult> {
  if (!getSciId() || !getSciKey()) {
    throw new Error('PAYKASSA_SCI_ID / PAYKASSA_SCI_KEY not configured');
  }
  return paykassaPost<PaykassaTransactionResult>(
    SCI_URL,
    sciParams('sci_confirm_transaction_notification', {
      private_hash: privateHash,
    })
  );
}

/** Confirms an order notification (sci_confirm_order). */
export async function confirmPaykassaOrder(
  privateHash: string
): Promise<PaykassaOrderResult> {
  if (!getSciId() || !getSciKey()) {
    throw new Error('PAYKASSA_SCI_ID / PAYKASSA_SCI_KEY not configured');
  }
  return paykassaPost<PaykassaOrderResult>(
    SCI_URL,
    sciParams('sci_confirm_order', {
      private_hash: privateHash,
    })
  );
}

/** Sends a payout from the merchant balance (api_payment). */
export async function createPaykassaPayout(input: {
  systemId: number;
  currency: string;
  address: string;
  amountCrypto: number;
}): Promise<PaykassaPayoutResult> {
  if (!getApiId() || !getApiPassword()) {
    throw new Error('PAYKASSA_API_ID / PAYKASSA_API_PASSWORD not configured');
  }
  const amount =
    input.amountCrypto < 1
      ? input.amountCrypto.toFixed(8).replace(/\.?0+$/, '')
      : input.amountCrypto.toFixed(6).replace(/\.?0+$/, '');
  return paykassaPost<PaykassaPayoutResult>(
    API_URL,
    apiParams('api_payment', {
      number: input.address,
      tag: '',
      amount,
      system: input.systemId,
      currency: input.currency,
      comment: 'MCM withdrawal',
      priority: 'medium',
    })
  );
}

/** Merchant balances keyed like "binancesmartchain_bep20_usdt" (api_get_shop_balance). */
export async function getPaykassaBalance(): Promise<Record<string, string>> {
  if (!getApiId() || !getApiPassword()) {
    throw new Error('PAYKASSA_API_ID / PAYKASSA_API_PASSWORD not configured');
  }
  return paykassaPost<Record<string, string>>(
    API_URL,
    apiParams('api_get_shop_balance', {})
  );
}

/** Txids by invoice ID (api_get_shop_txids). */
export async function getPaykassaTxIds(
  invoiceIds: string[]
): Promise<Record<string, string[]>> {
  if (!getApiId() || !getApiPassword()) {
    throw new Error('PAYKASSA_API_ID / PAYKASSA_API_PASSWORD not configured');
  }
  return paykassaPost<Record<string, string[]>>(
    API_URL,
    apiParams('api_get_shop_txids', {
      invoices: invoiceIds,
    })
  );
}

/** Snapshot compatible con PaykassaWithdrawalSnapshot (config/withdrawPayoutConfig). */
export interface PaykassaPayoutSnapshot {
  status: string;
  tx_id?: string[];
  tx_url?: string;
}

/** Estado de un payout por su transaction id interno (api_get_shop_txids). */
export async function getPaykassaPayoutStatus(
  transactionId: string
): Promise<PaykassaPayoutSnapshot> {
  const txMap = await getPaykassaTxIds([transactionId]);
  const txids = txMap?.[transactionId];
  if (Array.isArray(txids) && txids.length > 0) {
    return { status: 'completed', tx_id: txids, tx_url: txids[0] };
  }
  return { status: 'pending' };
}

/** Tx hash on-chain del payout, si ya fue transmitido. */
export function getPaykassaPayoutTxUrl(result: PaykassaPayoutResult): string | undefined {
  const txid = result.txid?.trim();
  if (txid) return txid;
  return undefined;
}

const STABLECOIN_CURRENCIES = new Set(['USDT', 'USDC', 'BUSD', 'DAI']);

/** Convierte USD → crypto para el payout. Stablecoins 1:1; BTC vía precio de mercado. */
export async function convertUsdToPaykassaCrypto(
  systemId: number,
  currency: string,
  usdAmount: number
): Promise<number> {
  if (usdAmount <= 0) return 0;
  if (STABLECOIN_CURRENCIES.has(currency.toUpperCase())) {
    return Math.round(usdAmount * 1e6) / 1e6;
  }
  if (systemId === PAYKASSA_SYSTEMS.BTC) {
    const price = await fetchBtcUsdPrice();
    const amount = usdAmount / price;
    return Math.round(amount * 1e8) / 1e8;
  }
  throw new Error(`Unsupported payout currency: ${currency}`);
}

/** Precio BTC/USD vía Binance public API (sin key). */
async function fetchBtcUsdPrice(): Promise<number> {
  const res = await fetch('https://api.binance.com/api/v3/ticker/price?symbol=BTCUSDT', {
    headers: { Accept: 'application/json' },
  });
  if (!res.ok) {
    throw new Error(`BTC price fetch failed: HTTP ${res.status}`);
  }
  const json = (await res.json()) as { price?: string };
  const price = Number(json.price);
  if (!Number.isFinite(price) || price <= 0) {
    throw new Error('BTC price fetch failed: invalid price');
  }
  return price;
}

export function parsePaykassaError(message: string): PaykassaApiError {
  return { key: 'api_error', message: message.trim() || 'PayKassa API error' };
}