import * as crypto from 'crypto';
import { logger } from 'firebase-functions/v2';

const API_BASE = 'https://api.cryptomus.com';

/** IP from which Cryptomus sends webhooks (optional inbound check). */
export const CRYPTOMUS_WEBHOOK_IP = '91.227.144.54';

export const CRYPTOMUS_SECRETS = [
  'CRYPTOMUS_MERCHANT_ID',
  'CRYPTOMUS_PAYMENT_API_KEY',
  'CRYPTOMUS_PAYOUT_API_KEY',
] as const;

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
  limit?: { min_amount?: string; max_amount?: string };
}

interface CryptomusApiResponse<T> {
  state: number;
  result?: T;
  message?: string;
  errors?: Record<string, string[]>;
}

function getMerchantId(): string {
  return process.env.CRYPTOMUS_MERCHANT_ID?.trim() ?? '';
}

function getPaymentApiKey(): string {
  return process.env.CRYPTOMUS_PAYMENT_API_KEY?.trim() ?? '';
}

function getPayoutApiKey(): string {
  return process.env.CRYPTOMUS_PAYOUT_API_KEY?.trim() ?? '';
}

/** JSON body serialized like Cryptomus PHP (slashes escaped). */
function serializeCryptomusBody(data: Record<string, unknown>): string {
  return JSON.stringify(data).replace(/\//g, '\\/');
}

export function signCryptomusBody(data: Record<string, unknown>, apiKey: string): string {
  const encoded = Buffer.from(serializeCryptomusBody(data), 'utf8').toString('base64');
  return crypto.createHash('md5').update(encoded + apiKey, 'utf8').digest('hex');
}

export function verifyCryptomusWebhook(body: Record<string, unknown>, apiKey: string): boolean {
  const sign = body.sign;
  if (typeof sign !== 'string' || !apiKey) return false;
  const payload = { ...body };
  delete payload.sign;
  return signCryptomusBody(payload, apiKey) === sign;
}

function parseCryptomusError(message: string): CryptomusApiError {
  return { key: 'api_error', message: message.trim() || 'Cryptomus API error' };
}

async function cryptomusRequest<T>(
  path: string,
  body: Record<string, unknown>,
  keyType: 'payment' | 'payout'
): Promise<T> {
  const merchant = getMerchantId();
  const apiKey = keyType === 'payout' ? getPayoutApiKey() : getPaymentApiKey();
  if (!merchant || !apiKey) {
    throw new Error('Cryptomus API not configured');
  }

  const sign = signCryptomusBody(body, apiKey);
  const res = await fetch(`${API_BASE}${path}`, {
    method: 'POST',
    headers: {
      merchant,
      sign,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });

  const json = (await res.json()) as CryptomusApiResponse<T>;
  if (!res.ok || json.state !== 0 || json.result == null) {
    const detail =
      json.message ||
      Object.values(json.errors ?? {})
        .flat()
        .join(', ') ||
      `Cryptomus HTTP ${res.status}`;
    logger.warn('cryptomusRequest failed', { path, detail });
    throw new Error(detail);
  }
  return json.result;
}

export function getPaymentWebhookUrl(): string {
  const explicit = process.env.CRYPTOMUS_PAYMENT_WEBHOOK_URL?.trim();
  if (explicit) return explicit;
  const projectId =
    process.env.GCLOUD_PROJECT || process.env.GCP_PROJECT || 'studio-504420323-4ac72';
  return `https://us-central1-${projectId}.cloudfunctions.net/cryptomusPaymentWebhook`;
}

export function getPayoutWebhookUrl(): string {
  const explicit = process.env.CRYPTOMUS_PAYOUT_WEBHOOK_URL?.trim();
  if (explicit) return explicit;
  const projectId =
    process.env.GCLOUD_PROJECT || process.env.GCP_PROJECT || 'studio-504420323-4ac72';
  return `https://us-central1-${projectId}.cloudfunctions.net/cryptomusPayoutWebhook`;
}

export function isCryptomusConfigured(): boolean {
  return Boolean(getMerchantId() && getPaymentApiKey() && getPayoutApiKey());
}

export interface CryptomusAutomationDiagnostics {
  configured: boolean;
  merchantId: boolean;
  paymentApiKey: boolean;
  payoutApiKey: boolean;
}

export function getCryptomusAutomationDiagnostics(): CryptomusAutomationDiagnostics {
  const merchantId = Boolean(getMerchantId());
  const paymentApiKey = Boolean(getPaymentApiKey());
  const payoutApiKey = Boolean(getPayoutApiKey());
  return {
    configured: merchantId && paymentApiKey && payoutApiKey,
    merchantId,
    paymentApiKey,
    payoutApiKey,
  };
}

export async function createCryptomusPayment(input: {
  amountUsd: number;
  orderId: string;
  toCurrency: string;
  network: string;
  lifetimeSec?: number;
}): Promise<CryptomusPaymentResult> {
  return cryptomusRequest<CryptomusPaymentResult>(
    '/v1/payment',
    {
      amount: String(input.amountUsd),
      currency: 'USD',
      to_currency: input.toCurrency,
      network: input.network,
      order_id: input.orderId,
      url_callback: getPaymentWebhookUrl(),
      lifetime: input.lifetimeSec ?? 3600,
      is_payment_multiple: false,
    },
    'payment'
  );
}

export async function getCryptomusPaymentInfo(
  ref: { uuid?: string; orderId?: string }
): Promise<CryptomusPaymentResult> {
  const body: Record<string, string> = {};
  if (ref.uuid) body.uuid = ref.uuid;
  if (ref.orderId) body.order_id = ref.orderId;
  return cryptomusRequest<CryptomusPaymentResult>('/v1/payment/info', body, 'payment');
}

export async function getCryptomusPaymentServices(): Promise<CryptomusPaymentService[]> {
  return cryptomusRequest<CryptomusPaymentService[]>('/v1/payment/services', {}, 'payment');
}

export async function createCryptomusPayout(input: {
  amountUsd: number;
  orderId: string;
  toCurrency: string;
  network: string;
  address: string;
}): Promise<CryptomusPayoutResult> {
  return cryptomusRequest<CryptomusPayoutResult>(
    '/v1/payout',
    {
      amount: input.amountUsd.toFixed(2),
      currency: 'USD',
      to_currency: input.toCurrency,
      network: input.network,
      from_currency: 'USDT',
      order_id: input.orderId,
      address: input.address,
      is_subtract: true,
      url_callback: getPayoutWebhookUrl(),
    },
    'payout'
  );
}

export async function getCryptomusPayoutInfo(
  ref: { uuid?: string; orderId?: string }
): Promise<CryptomusPayoutResult> {
  const body: Record<string, string> = {};
  if (ref.uuid) body.uuid = ref.uuid;
  if (ref.orderId) body.order_id = ref.orderId;
  return cryptomusRequest<CryptomusPayoutResult>('/v1/payout/info', body, 'payout');
}

export interface CryptomusWalletBalance {
  uuid: string;
  balance: string;
  currency_code: string;
}

/** Business wallet balances (USDT, BTC, …). */
export async function getCryptomusWalletBalances(): Promise<CryptomusWalletBalance[]> {
  try {
    return await cryptomusRequest<CryptomusWalletBalance[]>('/v1/balance', {}, 'payment');
  } catch (err) {
    logger.warn('getCryptomusWalletBalances fallback empty', {
      msg: err instanceof Error ? err.message : String(err),
    });
    return [];
  }
}

export { parseCryptomusError };
