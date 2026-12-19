import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  filterTransactionHistory,
  formatTransactionAmount,
  formatTransactionDate,
  type TransactionHistoryFilter,
} from '../utils/transactionHistory';
import type { TransactionHistoryItem, TransactionHistoryType, Withdrawal } from '../types';
import { useTransactionHistory } from '../hooks/useTransactionHistory';

const FILTER_OPTIONS: TransactionHistoryFilter[] = [
  'all',
  'withdrawal',
  'deposit',
  'marketplace_purchase',
  'marketplace_sale',
  'mcm_transfer_sent',
  'mcm_transfer_received',
];

const TYPE_ICONS: Record<TransactionHistoryType, string> = {
  withdrawal: '↗',
  deposit: '↙',
  marketplace_purchase: '🛒',
  marketplace_sale: '💰',
  mcm_transfer_sent: '➡',
  mcm_transfer_received: '⬅',
};

const TYPE_COLORS: Record<TransactionHistoryType, string> = {
  withdrawal: 'text-rose-400',
  deposit: 'text-emerald-400',
  marketplace_purchase: 'text-cyan-400',
  marketplace_sale: 'text-purple-400',
  mcm_transfer_sent: 'text-orange-400',
  mcm_transfer_received: 'text-lime-400',
};

interface TransactionHistoryPanelProps {
  uid?: string;
  withdrawalHistory?: Withdrawal[];
}

function statusClass(status: TransactionHistoryItem['status']): string {
  if (status === 'completed') return 'text-emerald-500/80';
  if (status === 'failed' || status === 'cancelled') return 'text-rose-500/80';
  return 'text-amber-500/80';
}

export const TransactionHistoryPanel: React.FC<TransactionHistoryPanelProps> = ({
  uid,
  withdrawalHistory = [],
}) => {
  const { t } = useTranslation();
  const [filter, setFilter] = useState<TransactionHistoryFilter>('all');
  const { items, loading } = useTransactionHistory(uid, withdrawalHistory);

  const filtered = useMemo(() => filterTransactionHistory(items, filter), [items, filter]);

  const statusLabel = (item: TransactionHistoryItem): string => {
    const key = `transactions.status.${item.status}`;
    const translated = t(key);
    return translated !== key ? translated : item.status;
  };

  const typeLabel = (type: TransactionHistoryType): string => t(`transactions.types.${type}`);

  const descriptionFor = (item: TransactionHistoryItem): string | undefined => {
    if (item.type === 'withdrawal' && item.metadata?.netMcm != null) {
      return t('transactions.withdrawalDetail', {
        net: item.metadata.netMcm.toFixed(2),
        fee: (item.metadata.feeMcm ?? 0).toFixed(2),
      });
    }
    if (item.type === 'deposit' && item.description) {
      return t('transactions.depositDetail', { asset: item.description });
    }
    if (
      (item.type === 'marketplace_purchase' || item.type === 'marketplace_sale') &&
      item.metadata?.machineType
    ) {
      return t('transactions.marketplaceDetail', { machine: item.metadata.machineType });
    }
    if (
      (item.type === 'mcm_transfer_sent' || item.type === 'mcm_transfer_received') &&
      item.metadata?.counterparty
    ) {
      return t('transactions.mcmTransferDetail', { user: item.metadata.counterparty });
    }
    return item.description;
  };

  return (
    <section className="flex flex-col gap-4">
        <div>
          <h3 className="font-display font-bold text-white text-lg mb-1">
            {t('transactions.title')}
          </h3>
          <p className="text-slate-500 text-sm">{t('transactions.subtitle')}</p>
        </div>

        <div className="flex flex-wrap gap-2">
          {FILTER_OPTIONS.map((option) => {
            const selected = filter === option;
            return (
              <button
                key={option}
                type="button"
                onClick={() => setFilter(option)}
                className={`rounded-lg px-2.5 py-1.5 text-[11px] font-medium uppercase tracking-wide border transition-all ${
                  selected
                    ? 'border-cyan-500/50 bg-cyan-500/10 text-cyan-200'
                    : 'border-white/10 bg-slate-900/40 text-slate-500 hover:border-white/20 hover:text-slate-300'
                }`}
              >
                {t(`transactions.filters.${option}`)}
              </button>
            );
          })}
        </div>

        {loading && items.length === 0 ? (
          <p className="text-slate-600 text-sm py-6 text-center">{t('transactions.loading')}</p>
        ) : filtered.length === 0 ? (
          <p className="text-slate-600 text-sm py-6 text-center rounded-xl bg-slate-900/40 border border-white/5">
            {t('transactions.empty')}
          </p>
        ) : (
          <ul className="space-y-2 max-h-72 overflow-y-auto pr-1">
            {filtered.map((item) => {
              const amountColor = item.amountMcm >= 0 ? 'text-emerald-400' : 'text-rose-400';
              const detail = descriptionFor(item);
              return (
                <li
                  key={item.id}
                  className="flex flex-wrap items-start justify-between gap-2 rounded-xl bg-slate-900/50 border border-white/5 px-3 py-2.5 text-sm"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <span className="text-base" aria-hidden>
                        {TYPE_ICONS[item.type]}
                      </span>
                      <span className={`text-xs font-semibold uppercase tracking-wide ${TYPE_COLORS[item.type]}`}>
                        {typeLabel(item.type)}
                      </span>
                      <span className={`font-mono font-semibold ${amountColor}`}>
                        {formatTransactionAmount(item.amountMcm)} MCM
                      </span>
                    </div>
                    {detail && <p className="text-slate-500 text-xs mt-0.5 truncate">{detail}</p>}
                    <p className={`text-[10px] uppercase tracking-wide mt-1 ${statusClass(item.status)}`}>
                      {statusLabel(item)}
                    </p>
                  </div>
                  <time
                    className="text-slate-500 text-xs font-mono shrink-0"
                    dateTime={new Date(item.createdAt).toISOString()}
                  >
                    {formatTransactionDate(item.createdAt)}
                  </time>
                </li>
              );
            })}
          </ul>
        )}
    </section>
  );
};
