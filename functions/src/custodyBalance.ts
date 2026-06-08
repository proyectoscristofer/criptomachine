import { logger } from 'firebase-functions/v2';
import { db } from './firebaseAdmin';
import {
  getNowPaymentsBalance,
  getNowPaymentsEstimate,
  getNowPaymentsModeLabel,
  parseNowPaymentsError,
  type NowPaymentsErrorKey,
} from './nowpayments';

/** Margen mínimo sobre retiros pendientes antes de alertar */
const WITHDRAWAL_COVERAGE_BUFFER = 1.2;
/** Reserva mínima operativa en USD */
const MIN_USD_RESERVE = 50;

export interface CustodyBalanceLine {
  currency: string;
  amount: number;
  pendingAmount: number;
  usdEstimate: number;
}

export interface AdminCustodyAlert {
  availableUsd: number;
  pendingUsd: number;
  openWithdrawalsUsd: number;
  mcmInCirculation: number;
  coverageRatio: number;
  lowLiquidity: boolean;
  lines: CustodyBalanceLine[];
  mode: 'sandbox' | 'live';
  fetchedAt: number;
  error?: string;
  errorKey?: NowPaymentsErrorKey;
  rejectedIp?: string;
}

function isStablecoinCurrency(currency: string): boolean {
  const c = currency.toLowerCase();
  return (
    c.includes('usdt') ||
    c.includes('usdc') ||
    c === 'busd' ||
    c === 'dai' ||
    c === 'usd'
  );
}

async function currencyToUsd(currency: string, amount: number): Promise<number> {
  if (amount <= 0) return 0;
  if (isStablecoinCurrency(currency)) return amount;

  try {
    const est = await getNowPaymentsEstimate(amount, currency.toLowerCase(), 'usd');
    return est.estimated_amount;
  } catch (err) {
    logger.warn('custodyBalance estimate failed', { currency, amount, err });
    return 0;
  }
}

async function sumOpenWithdrawalsUsd(): Promise<number> {
  const snap = await db.collection('withdrawals').where('status', 'in', ['pending', 'processing']).get();
  let total = 0;
  snap.forEach((doc) => {
    total += Number(doc.data().netMcm) || 0;
  });
  return Math.round(total * 100) / 100;
}

export async function fetchAdminCustodyAlert(mcmInCirculation: number): Promise<AdminCustodyAlert> {
  const fetchedAt = Date.now();
  const base: AdminCustodyAlert = {
    availableUsd: 0,
    pendingUsd: 0,
    openWithdrawalsUsd: 0,
    mcmInCirculation,
    coverageRatio: 0,
    lowLiquidity: false,
    lines: [],
    mode: getNowPaymentsModeLabel(),
    fetchedAt,
  };

  try {
    const [balance, openWithdrawalsUsd] = await Promise.all([
      getNowPaymentsBalance(),
      sumOpenWithdrawalsUsd(),
    ]);

    const lines: CustodyBalanceLine[] = [];
    let availableUsd = 0;
    let pendingUsd = 0;

    for (const [currency, entry] of Object.entries(balance)) {
      const [availUsd, pendUsd] = await Promise.all([
        currencyToUsd(currency, entry.amount),
        currencyToUsd(currency, entry.pendingAmount),
      ]);
      availableUsd += availUsd;
      pendingUsd += pendUsd;
      if (entry.amount > 0 || entry.pendingAmount > 0) {
        lines.push({
          currency,
          amount: entry.amount,
          pendingAmount: entry.pendingAmount,
          usdEstimate: Math.round(availUsd * 100) / 100,
        });
      }
    }

    availableUsd = Math.round(availableUsd * 100) / 100;
    pendingUsd = Math.round(pendingUsd * 100) / 100;
    const requiredUsd = Math.max(
      openWithdrawalsUsd * WITHDRAWAL_COVERAGE_BUFFER,
      MIN_USD_RESERVE
    );
    const coverageRatio =
      mcmInCirculation > 0 ? Math.round((availableUsd / mcmInCirculation) * 1000) / 1000 : 0;

    return {
      ...base,
      availableUsd,
      pendingUsd,
      openWithdrawalsUsd,
      coverageRatio,
      lowLiquidity: availableUsd < requiredUsd,
      lines: lines.sort((a, b) => b.usdEstimate - a.usdEstimate),
    };
  } catch (err) {
    const rawMessage = err instanceof Error ? err.message : 'Error leyendo balance NOWPayments';
    const parsed = parseNowPaymentsError(rawMessage);
    logger.error('fetchAdminCustodyAlert failed', {
      message: parsed.message,
      errorKey: parsed.key,
      rejectedIp: parsed.rejectedIp,
    });
    return {
      ...base,
      lowLiquidity: true,
      error: parsed.message,
      errorKey: parsed.key,
      rejectedIp: parsed.rejectedIp,
    };
  }
}
