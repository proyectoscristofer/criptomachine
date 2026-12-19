import { logger } from 'firebase-functions/v2';
import { db } from './firebaseAdmin';
import {
  convertUsdToPaykassaCrypto,
  getPaykassaBalance,
  isPaykassaConfigured,
  parsePaykassaError,
  PAYKASSA_SYSTEMS,
  type PaykassaErrorKey,
} from './paykassa';
import { CRYPTO_PAY_CURRENCIES } from './config/depositConfig';
import { WITHDRAWAL_NETWORK_PAYOUT } from './config/withdrawPayoutConfig';
import type { WithdrawalNetworkId } from './config/withdrawalPayout';

/** Margen mínimo sobre retiros pendientes antes de alertar */
const WITHDRAWAL_COVERAGE_BUFFER = 1.2;
/** Reserva mínima operativa en USD */
const MIN_USD_RESERVE = 50;

/** PayKassa balance keys (api_get_shop_balance). */
const PAYKASSA_BALANCE_KEYS: Record<string, string> = {
  USDT_BSC: 'binancesmartchain_bep20_usdt',
  BTC: 'bitcoin_btc',
  USDT_TRX: 'tron_trc20_usdt',
  TRX: 'tron_trx',
};

const CUSTODY_SYSTEMS = [
  ...new Set([
    ...Object.values(CRYPTO_PAY_CURRENCIES).map((entry) => entry.systemId),
    ...Object.values(WITHDRAWAL_NETWORK_PAYOUT),
    PAYKASSA_SYSTEMS.BSC_BEP20,
    PAYKASSA_SYSTEMS.BTC,
  ]),
];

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
  provider: 'paykassa';
  fetchedAt: number;
  error?: string;
  errorKey?: PaykassaErrorKey;
}

function isStablecoinSystem(systemId: number): boolean {
  return systemId === PAYKASSA_SYSTEMS.BSC_BEP20;
}

async function balanceToUsd(systemId: number, amount: number): Promise<number> {
  if (amount <= 0) return 0;
  if (isStablecoinSystem(systemId)) {
    return Math.round(amount * 100) / 100;
  }

  try {
    const cryptoPerUsd = await convertUsdToPaykassaCrypto(systemId, 'BTC', 1);
    if (!Number.isFinite(cryptoPerUsd) || cryptoPerUsd <= 0) return 0;
    return Math.round((amount / cryptoPerUsd) * 100) / 100;
  } catch (err) {
    logger.warn('balanceToUsd quote failed', {
      systemId,
      msg: err instanceof Error ? err.message : String(err),
    });
    return 0;
  }
}

async function sumOpenWithdrawalsUsd(): Promise<number> {
  const snap = await db.collection('withdrawals').where('status', 'in', ['pending', 'processing']).get();
  let total = 0;
  snap.forEach((doc) => {
    const data = doc.data();
    if (data.payoutSystemPaused === true || data.payoutUserPaused === true) return;
    total += Number(data.netMcm) || 0;
  });
  return Math.round(total * 100) / 100;
}

/** Comprueba si la wallet PayKassa de la red tiene fondos para este retiro neto (USD). */
export async function canPayoutWithdrawal(
  netMcm: number,
  network: WithdrawalNetworkId
): Promise<boolean> {
  const systemId = WITHDRAWAL_NETWORK_PAYOUT[network];
  if (!systemId || netMcm <= 0) return false;

  try {
    const balances = await getPaykassaBalance();
    const key = PAYKASSA_BALANCE_KEYS[network];
    const raw = key ? balances[key] : undefined;
    const amount = Number(raw) || 0;
    if (isStablecoinSystem(systemId)) {
      return amount >= netMcm;
    }
    const usdEstimate = await balanceToUsd(systemId, amount);
    return usdEstimate >= netMcm;
  } catch (err) {
    logger.warn('canPayoutWithdrawal failed', {
      network,
      msg: err instanceof Error ? err.message : String(err),
    });
    return false;
  }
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
    provider: 'paykassa',
    fetchedAt,
  };

  if (!isPaykassaConfigured()) {
    return {
      ...base,
      lowLiquidity: true,
      error: 'Depósitos no configurados en el servidor (faltan secrets de PayKassa).',
      errorKey: 'api_error',
    };
  }

  try {
    const [balances, openWithdrawalsUsd] = await Promise.all([
      getPaykassaBalance(),
      sumOpenWithdrawalsUsd(),
    ]);

    const lines: CustodyBalanceLine[] = [];
    let availableUsd = 0;

    for (const systemId of CUSTODY_SYSTEMS) {
      const balanceKey = keyForSystem(systemId);
      const raw = balances[balanceKey];
      const amount = Number(raw) || 0;
      const usdEstimate = await balanceToUsd(systemId, amount);
      availableUsd += usdEstimate;
      if (amount > 0 || usdEstimate > 0) {
        lines.push({
          currency: balanceKey,
          amount,
          pendingAmount: 0,
          usdEstimate: Math.round(usdEstimate * 100) / 100,
        });
      }
    }

    availableUsd = Math.round(availableUsd * 100) / 100;
    const requiredUsd = Math.max(
      openWithdrawalsUsd * WITHDRAWAL_COVERAGE_BUFFER,
      MIN_USD_RESERVE
    );
    const coverageRatio =
      mcmInCirculation > 0 ? Math.round((availableUsd / mcmInCirculation) * 1000) / 1000 : 0;

    return {
      ...base,
      availableUsd,
      pendingUsd: 0,
      openWithdrawalsUsd,
      coverageRatio,
      lowLiquidity: availableUsd < requiredUsd,
      lines: lines.sort((a, b) => b.usdEstimate - a.usdEstimate),
    };
  } catch (err) {
    const rawMessage = err instanceof Error ? err.message : 'Error leyendo balance PayKassa';
    const parsed = parsePaykassaError(rawMessage);
    logger.error('fetchAdminCustodyAlert failed', {
      message: parsed.message,
      errorKey: parsed.key,
    });
    return {
      ...base,
      lowLiquidity: true,
      error: parsed.message,
      errorKey: parsed.key,
    };
  }
}

function keyForSystem(systemId: number): string {
  if (systemId === PAYKASSA_SYSTEMS.BTC) return PAYKASSA_BALANCE_KEYS.BTC;
  if (systemId === PAYKASSA_SYSTEMS.BSC_BEP20) return PAYKASSA_BALANCE_KEYS.USDT_BSC;
  return PAYKASSA_BALANCE_KEYS.USDT_TRX;
}

