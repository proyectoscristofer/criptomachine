import { depositAssetLabel } from '../config/cryptoDeposits';
import type {
  CryptoDeposit,
  TransactionHistoryItem,
  TransactionHistoryStatus,
  TransactionHistoryType,
  UserTransaction,
  Withdrawal,
} from '../types';

export type TransactionHistoryFilter = 'all' | TransactionHistoryType;

function mapWithdrawalStatus(status: Withdrawal['status']): TransactionHistoryStatus {
  if (status === 'completed') return 'completed';
  if (status === 'failed') return 'failed';
  if (status === 'processing') return 'processing';
  return 'pending';
}

function mapDepositStatus(deposit: CryptoDeposit): TransactionHistoryStatus {
  if (deposit.credited) return 'completed';
  if (deposit.paymentStatus === 'cancelled') return 'cancelled';
  if (['failed', 'refunded', 'expired'].includes(deposit.paymentStatus)) return 'failed';
  if (['waiting', 'confirming', 'confirmed', 'sending', 'partially_paid'].includes(deposit.paymentStatus)) {
    return 'processing';
  }
  return 'pending';
}

export function withdrawalToHistoryItem(entry: Withdrawal): TransactionHistoryItem {
  return {
    id: `withdrawal-${entry.id}`,
    type: 'withdrawal',
    amountMcm: -entry.amountMcm,
    status: mapWithdrawalStatus(entry.status),
    createdAt: entry.requestedAt,
    metadata: {
      feeMcm: entry.feeMcm,
      netMcm: entry.netMcm,
      balanceAfter: entry.balanceAfter,
      failureReason: entry.failureReason,
    },
  };
}

export function devDepositToHistoryItem(deposit: {
  id: string;
  amountMcm: number;
  createdAt: number;
}): TransactionHistoryItem {
  return {
    id: `deposit-${deposit.id}`,
    type: 'deposit',
    amountMcm: deposit.amountMcm,
    status: 'completed',
    createdAt: deposit.createdAt,
    description: 'Dev',
  };
}

export function depositToHistoryItem(deposit: CryptoDeposit): TransactionHistoryItem {
  return {
    id: `deposit-${deposit.id}`,
    type: 'deposit',
    amountMcm: deposit.amountMcm,
    status: mapDepositStatus(deposit),
    createdAt: deposit.creditedAt ?? deposit.createdAt,
    description: depositAssetLabel(deposit.asset),
    metadata: {
      asset: deposit.asset,
      balanceAfter: undefined,
    },
  };
}

export function userTransactionToHistoryItem(tx: UserTransaction): TransactionHistoryItem {
  let signedAmount = Math.abs(tx.amountMcm);
  if (tx.type === 'marketplace_purchase' || tx.type === 'mcm_transfer_sent') {
    signedAmount = -Math.abs(tx.amountMcm);
  }
  const type =
    tx.type === 'marketplace_purchase' || tx.type === 'marketplace_sale'
      ? tx.type
      : tx.type;
  return {
    id: `${tx.type}-${tx.id}`,
    type,
    amountMcm: signedAmount,
    status: tx.status,
    createdAt: tx.createdAt,
    description: tx.description ?? tx.machineType,
    metadata: {
      machineType: tx.machineType,
      counterparty: tx.description,
    },
  };
}

export function mergeTransactionHistory(
  withdrawals: Withdrawal[],
  deposits: CryptoDeposit[],
  marketplaceTx: UserTransaction[]
): TransactionHistoryItem[] {
  const items: TransactionHistoryItem[] = [
    ...withdrawals.map(withdrawalToHistoryItem),
    ...deposits.map(depositToHistoryItem),
    ...marketplaceTx.map(userTransactionToHistoryItem),
  ];
  return items.sort((a, b) => b.createdAt - a.createdAt);
}

export function filterTransactionHistory(
  items: TransactionHistoryItem[],
  filter: TransactionHistoryFilter
): TransactionHistoryItem[] {
  if (filter === 'all') return items;
  return items.filter((item) => item.type === filter);
}

export function formatTransactionDate(ts: number): string {
  return new Date(ts).toLocaleString(undefined, {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatTransactionAmount(amountMcm: number): string {
  const sign = amountMcm >= 0 ? '+' : '−';
  return `${sign}${Math.abs(amountMcm).toFixed(2)}`;
}
