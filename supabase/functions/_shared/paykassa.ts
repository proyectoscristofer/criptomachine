/// <reference lib="deno.ns" />
// Helper de PayKassa para Edge Functions.
// Portado de functions/src/paykassa.ts

const SCI_URL = 'https://paykassa.app/sci/0.4/index.php';
const API_URL = 'https://paykassa.app/api/0.9/index.php';

export const PAYKASSA_SYSTEMS = {
  BTC: 11,
  BSC_BEP20: 31,
} as const;

function getSciId(): string {
  return Deno.env.get('PAYKASSA_SCI_ID')?.trim() ?? '';
}
function getSciKey(): string {
  return Deno.env.get('PAYKASSA_SCI_KEY')?.trim() ?? '';
}
function getApiId(): string {
  return Deno.env.get('PAYKASSA_API_ID')?.trim() ?? '';
}
function getApiPassword(): string {
  return Deno.env.get('PAYKASSA_API_PASSWORD')?.trim() ?? '';
}
function getShopId(): string {
  return getSciId();
}

export function isPaykassaConfigured(): boolean {
  return Boolean(getSciId() && getSciKey() && getApiId() && getApiPassword());
}

function isTestMode(): boolean {
  return Deno.env.get('PAYKASSA_TEST_MODE')?.trim().toLowerCase() === 'true';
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

interface PaykassaResponse<T> {
  error: boolean;
  message: string;
  data: T;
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
    throw new Error(detail);
  }
  return json.data;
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

/** Crea una dirección de depósito (sci_create_order_get_data). */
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

/** Confirma una notificación de transacción (sci_confirm_transaction_notification). */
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

/** Confirma una notificación de orden (sci_confirm_order). */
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

/** Envía un payout desde el balance del merchant (api_payment). */
export async function createPaykassaPayout(input: {
  systemId: number;
  currency: string;
  address: string;
  amountCrypto: number;
}): Promise<PaykassaPayoutResult> {
  if (!getApiId() || !getApiPassword()) {
    throw new Error('PAYKASSA_API_ID / PAYKASSA_API_PASSWORD not configured');
  }
  return paykassaPost<PaykassaPayoutResult>(
    API_URL,
    apiParams('api_payment', {
      system: input.systemId,
      currency: input.currency,
      amount: input.amountCrypto.toFixed(8),
      address: input.address,
      priority: 'medium',
    })
  );
}

/** Obtiene los txids de un invoice (sci_get_transactions). */
export async function getPaykassaTxIds(
  invoiceIds: string[]
): Promise<Record<string, string[]>> {
  if (!getSciId() || !getSciKey()) {
    throw new Error('PAYKASSA_SCI_ID / PAYKASSA_SCI_KEY not configured');
  }
  const result = await paykassaPost<{ transactions: Array<{ invoice_id: string; txid: string }> }>(
    SCI_URL,
    sciParams('sci_get_transactions', {
      invoice_id: invoiceIds.join(','),
    })
  );
  const map: Record<string, string[]> = {};
  for (const tx of result.transactions ?? []) {
    if (!map[tx.invoice_id]) map[tx.invoice_id] = [];
    map[tx.invoice_id].push(tx.txid);
  }
  return map;
}
