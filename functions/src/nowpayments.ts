import * as crypto from 'crypto';

const SANDBOX_BASE = 'https://api-sandbox.nowpayments.io/v1';
const LIVE_BASE = 'https://api.nowpayments.io/v1';

export function isNowPaymentsSandbox(): boolean {
  const raw = process.env.NOWPAYMENTS_SANDBOX?.trim().toLowerCase();
  return raw === 'true' || raw === '1' || raw === 'yes';
}

export function getNowPaymentsModeLabel(): 'sandbox' | 'live' {
  return isNowPaymentsSandbox() ? 'sandbox' : 'live';
}

export function getNowPaymentsApiKey(): string {
  const sandboxKey = process.env.NOWPAYMENTS_SANDBOX_API_KEY?.trim();
  if (isNowPaymentsSandbox() && sandboxKey) return sandboxKey;
  return process.env.NOWPAYMENTS_API_KEY?.trim() ?? '';
}

export function getNowPaymentsIpnSecret(): string {
  const sandboxSecret = process.env.NOWPAYMENTS_SANDBOX_IPN_SECRET?.trim();
  if (isNowPaymentsSandbox() && sandboxSecret) return sandboxSecret;
  return process.env.NOWPAYMENTS_IPN_SECRET?.trim() ?? '';
}

function apiBase(): string {
  return isNowPaymentsSandbox() ? SANDBOX_BASE : LIVE_BASE;
}

export function getWebhookUrl(): string {
  const explicit = process.env.NOWPAYMENTS_WEBHOOK_URL?.trim();
  if (explicit) return explicit;

  const projectId =
    process.env.GCLOUD_PROJECT ||
    process.env.GCP_PROJECT ||
    'studio-504420323-4ac72';

  return `https://us-central1-${projectId}.cloudfunctions.net/nowPaymentsWebhook`;
}

export function getPayoutWebhookUrl(): string {
  const explicit = process.env.NOWPAYMENTS_PAYOUT_WEBHOOK_URL?.trim();
  if (explicit) return explicit;

  const projectId =
    process.env.GCLOUD_PROJECT ||
    process.env.GCP_PROJECT ||
    'studio-504420323-4ac72';

  return `https://us-central1-${projectId}.cloudfunctions.net/nowPaymentsPayoutWebhook`;
}

export function getNowPaymentsEmail(): string {
  return process.env.NOWPAYMENTS_EMAIL?.trim() ?? '';
}

export function getNowPaymentsPassword(): string {
  return process.env.NOWPAYMENTS_PASSWORD?.trim() ?? '';
}

export function getNowPaymentsPayout2faSecret(): string {
  return process.env.NOWPAYMENTS_PAYOUT_2FA_SECRET?.trim() ?? '';
}

export type NowPaymentsErrorKey = 'invalid_ip' | 'api_error';

export interface NowPaymentsApiError {
  key: NowPaymentsErrorKey;
  message: string;
  rejectedIp?: string;
}

/** Parses NOWPayments API error text (e.g. "Access denied | Invalid IP - …"). */
export function parseNowPaymentsError(message: string): NowPaymentsApiError {
  const trimmed = message.trim();
  const invalidIpMatch = trimmed.match(/Invalid\s+IP\s*[-–—]\s*([^\s\]]+)/i);
  if (invalidIpMatch || /invalid\s+ip/i.test(trimmed)) {
    return {
      key: 'invalid_ip',
      message: trimmed,
      rejectedIp: invalidIpMatch?.[1],
    };
  }
  return { key: 'api_error', message: trimmed };
}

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

export async function createNowPayment(
  payload: CreatePaymentPayload
): Promise<NowPaymentResponse> {
  const apiKey = getNowPaymentsApiKey();
  if (!apiKey) {
    throw new Error('NOWPAYMENTS_API_KEY not configured');
  }

  const res = await fetch(`${apiBase()}/payment`, {
    method: 'POST',
    headers: {
      'x-api-key': apiKey,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      ...payload,
      is_fixed_rate: payload.is_fixed_rate ?? true,
      is_fee_paid_by_user: payload.is_fee_paid_by_user ?? true,
    }),
  });

  const body = (await res.json()) as NowPaymentResponse & { message?: string };
  if (!res.ok) {
    const mode = getNowPaymentsModeLabel();
    throw new Error(
      `${body.message || `NOWPayments error ${res.status}`} [${mode} @ ${apiBase()}]`
    );
  }
  return body;
}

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

/** Margen sobre el mínimo API: el tipo de cambio cambia entre consulta y pago */
const MIN_AMOUNT_BUFFER = 1.15;

export interface NowPaymentsRateOptions {
  isFixedRate: boolean;
  isFeePaidByUser: boolean;
}

function rateQueryParams(options: NowPaymentsRateOptions): Record<string, string> {
  return {
    fiat_equivalent: 'usd',
    is_fixed_rate: String(options.isFixedRate),
    is_fee_paid_by_user: String(options.isFeePaidByUser),
  };
}

async function fetchMinAmount(params: URLSearchParams): Promise<MinAmountResponse> {
  const apiKey = getNowPaymentsApiKey();
  if (!apiKey) {
    throw new Error('NOWPAYMENTS_API_KEY not configured');
  }

  const res = await fetch(`${apiBase()}/min-amount?${params}`, {
    headers: { 'x-api-key': apiKey },
  });

  const body = (await res.json()) as MinAmountResponse & { message?: string };
  if (!res.ok) {
    throw new Error(body.message || `NOWPayments min-amount error ${res.status}`);
  }
  return body;
}

export async function getNowPaymentsEstimate(
  amount: number,
  currencyFrom: string,
  currencyTo: string
): Promise<EstimateResponse> {
  const apiKey = getNowPaymentsApiKey();
  if (!apiKey) {
    throw new Error('NOWPAYMENTS_API_KEY not configured');
  }

  const params = new URLSearchParams({
    amount: String(amount),
    currency_from: currencyFrom,
    currency_to: currencyTo,
  });

  const res = await fetch(`${apiBase()}/estimate?${params}`, {
    headers: { 'x-api-key': apiKey },
  });

  const body = (await res.json()) as EstimateResponse & { message?: string };
  if (!res.ok) {
    throw new Error(body.message || `NOWPayments estimate error ${res.status}`);
  }

  if (!Number.isFinite(body.estimated_amount) || body.estimated_amount <= 0) {
    throw new Error('NOWPayments estimate missing estimated_amount');
  }

  return body;
}

export async function getNowPaymentsMinAmountUsd(
  payCurrency: string,
  options: NowPaymentsRateOptions
): Promise<number> {
  const base = rateQueryParams(options);
  const candidates: number[] = [];

  const pairAttempts = [
    new URLSearchParams({ ...base, currency_from: 'usd', currency_to: payCurrency }),
    new URLSearchParams({ ...base, currency_from: payCurrency, currency_to: payCurrency }),
  ];

  for (const params of pairAttempts) {
    try {
      const body = await fetchMinAmount(params);
      if (typeof body.fiat_equivalent === 'number' && body.fiat_equivalent > 0) {
        candidates.push(body.fiat_equivalent);
      }
      if (body.min_amount > 0) {
        const est = await getNowPaymentsEstimate(body.min_amount, payCurrency, 'usd');
        candidates.push(est.estimated_amount);
      }
    } catch {
      // try next pair
    }
  }

  if (candidates.length === 0) {
    throw new Error('NOWPayments min-amount failed');
  }

  const raw = Math.max(...candidates);
  return Math.ceil(raw * MIN_AMOUNT_BUFFER * 100) / 100;
}

/** Comprueba que el USD solicitado genera suficiente crypto según /estimate vs /min-amount */
export async function validateUsdMeetsCryptoMinimum(
  amountUsd: number,
  payCurrency: string,
  options: NowPaymentsRateOptions
): Promise<{ ok: true } | { ok: false; minUsd: number; payCrypto: number; minCrypto: number }> {
  const minUsd = await getNowPaymentsMinAmountUsd(payCurrency, options);
  if (amountUsd < minUsd) {
    return { ok: false, minUsd, payCrypto: 0, minCrypto: 0 };
  }

  try {
    const mono = await fetchMinAmount(
      new URLSearchParams({
        ...rateQueryParams(options),
        currency_from: payCurrency,
        currency_to: payCurrency,
      })
    );

    const estimate = await getNowPaymentsEstimate(amountUsd, 'usd', payCurrency);
    const minCrypto = mono.min_amount;

    if (estimate.estimated_amount + 1e-9 < minCrypto) {
      return {
        ok: false,
        minUsd,
        payCrypto: estimate.estimated_amount,
        minCrypto,
      };
    }
  } catch {
    // Si estimate/min-amount falla, confiamos en minUsd con buffer
  }

  return { ok: true };
}

export interface NowPaymentsBalanceEntry {
  amount: number;
  pendingAmount: number;
}

export async function getNowPaymentsBalance(): Promise<Record<string, NowPaymentsBalanceEntry>> {
  const apiKey = getNowPaymentsApiKey();
  if (!apiKey) {
    throw new Error('NOWPAYMENTS_API_KEY not configured');
  }

  const res = await fetch(`${apiBase()}/balance`, {
    headers: { 'x-api-key': apiKey },
  });

  const body = (await res.json()) as Record<
    string,
    { amount?: number; pendingAmount?: number }
  > & { message?: string };

  if (!res.ok) {
    throw new Error(body.message || `NOWPayments balance error ${res.status}`);
  }

  const parsed: Record<string, NowPaymentsBalanceEntry> = {};
  for (const [currency, entry] of Object.entries(body)) {
    if (currency === 'message' || !entry || typeof entry !== 'object') continue;
    const amount = Number(entry.amount);
    const pendingAmount = Number(entry.pendingAmount);
    if (!Number.isFinite(amount)) continue;
    parsed[currency] = {
      amount,
      pendingAmount: Number.isFinite(pendingAmount) ? pendingAmount : 0,
    };
  }
  return parsed;
}

export async function getNowPaymentStatus(
  paymentId: string | number
): Promise<NowPaymentResponse> {
  const apiKey = getNowPaymentsApiKey();
  if (!apiKey) {
    throw new Error('NOWPAYMENTS_API_KEY not configured');
  }

  const res = await fetch(`${apiBase()}/payment/${paymentId}`, {
    headers: { 'x-api-key': apiKey },
  });

  const body = (await res.json()) as NowPaymentResponse & { message?: string };
  if (!res.ok) {
    throw new Error(body.message || `NOWPayments error ${res.status}`);
  }
  return body;
}

function sortPayload(obj: Record<string, unknown>): Record<string, unknown> {
  return Object.keys(obj)
    .sort()
    .reduce<Record<string, unknown>>((acc, key) => {
      const val = obj[key];
      acc[key] =
        val !== null && typeof val === 'object' && !Array.isArray(val)
          ? sortPayload(val as Record<string, unknown>)
          : val;
      return acc;
    }, {});
}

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

export async function authenticateNowPayments(): Promise<string> {
  const email = getNowPaymentsEmail();
  const password = getNowPaymentsPassword();
  if (!email || !password) {
    throw new Error('NOWPAYMENTS_EMAIL and NOWPAYMENTS_PASSWORD required for payouts');
  }

  const res = await fetch(`${apiBase()}/auth`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });

  const body = (await res.json()) as { token?: string; message?: string };
  if (!res.ok || !body.token) {
    throw new Error(body.message || `NOWPayments auth error ${res.status}`);
  }
  return body.token;
}

export async function createNowPayout(
  payload: CreatePayoutPayload,
  jwt: string
): Promise<CreatePayoutResponse> {
  const apiKey = getNowPaymentsApiKey();
  if (!apiKey) {
    throw new Error('NOWPAYMENTS_API_KEY not configured');
  }

  const res = await fetch(`${apiBase()}/payout`, {
    method: 'POST',
    headers: {
      'x-api-key': apiKey,
      Authorization: `Bearer ${jwt}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  const body = (await res.json()) as CreatePayoutResponse & { message?: string };
  if (!res.ok || !body.id) {
    throw new Error(body.message || `NOWPayments payout error ${res.status}`);
  }
  return body;
}

export async function verifyNowPayout(batchId: string, verificationCode: string, jwt: string): Promise<void> {
  const apiKey = getNowPaymentsApiKey();
  if (!apiKey) {
    throw new Error('NOWPAYMENTS_API_KEY not configured');
  }

  const res = await fetch(`${apiBase()}/payout/${batchId}/verify`, {
    method: 'POST',
    headers: {
      'x-api-key': apiKey,
      Authorization: `Bearer ${jwt}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ verification_code: verificationCode }),
  });

  const body = (await res.json()) as { message?: string };
  if (!res.ok) {
    throw new Error(body.message || `NOWPayments payout verify error ${res.status}`);
  }
}

export async function getNowPayoutStatus(payoutId: string): Promise<NowPayoutStatusResponse> {
  const apiKey = getNowPaymentsApiKey();
  if (!apiKey) {
    throw new Error('NOWPAYMENTS_API_KEY not configured');
  }

  const res = await fetch(`${apiBase()}/payout/${payoutId}`, {
    headers: { 'x-api-key': apiKey },
  });

  const body = (await res.json()) as NowPayoutStatusResponse & { message?: string };
  if (!res.ok) {
    throw new Error(body.message || `NOWPayments payout status error ${res.status}`);
  }
  return body;
}

export function verifyNowPaymentsSignature(
  body: Record<string, unknown>,
  signatureHeader: string | undefined
): boolean {
  const secret = getNowPaymentsIpnSecret();
  if (!secret || !signatureHeader) return false;

  const sorted = sortPayload(body);
  const payload = JSON.stringify(sorted);
  const expected = crypto.createHmac('sha512', secret).update(payload).digest('hex');
  if (expected.length !== signatureHeader.length) return false;
  try {
    return crypto.timingSafeEqual(
      Buffer.from(expected, 'utf8'),
      Buffer.from(signatureHeader, 'utf8')
    );
  } catch {
    return false;
  }
}
