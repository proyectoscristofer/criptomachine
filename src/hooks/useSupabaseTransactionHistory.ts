/**
 * Hook de historial de transacciones con Supabase.
 * Reemplaza useTransactionHistory.ts (Firestore).
 */

import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { isLocalSession } from '../config/devMode';
import { getDevUserTransactionsSnapshot, subscribeDevGame } from '../dev/devGameStore';
import { useCryptoDeposits } from './useCryptoDeposits';
import {
  devDepositToHistoryItem,
  mergeTransactionHistory,
  userTransactionToHistoryItem,
  withdrawalToHistoryItem,
} from '../utils/transactionHistory';
import type { TransactionHistoryItem, UserTransaction, Withdrawal } from '../types';
import { fetchTransactions, subscribeToTable } from '../services/supabaseDataService';

const HISTORY_LIMIT = 50;

export function useSupabaseTransactionHistory(
  uid?: string,
  withdrawalHistory: Withdrawal[] = []
) {
  const { currentUser } = useAuth();
  const effectiveUid = uid ?? currentUser?.uid;
  const { data: deposits, loading: depositsLoading } = useCryptoDeposits(
    isLocalSession() ? undefined : effectiveUid
  );
  const [marketplaceTx, setMarketplaceTx] = useState<UserTransaction[]>([]);
  const [marketplaceLoading, setMarketplaceLoading] = useState(
    Boolean(effectiveUid) && !isLocalSession()
  );
  const [devMarketplaceTx, setDevMarketplaceTx] = useState<UserTransaction[]>([]);

  useEffect(() => {
    if (!effectiveUid || !isLocalSession()) {
      setDevMarketplaceTx([]);
      return;
    }
    const sync = () => setDevMarketplaceTx(getDevUserTransactionsSnapshot());
    sync();
    return subscribeDevGame(sync);
  }, [effectiveUid]);

  useEffect(() => {
    if (!effectiveUid || isLocalSession()) {
      setMarketplaceTx([]);
      setMarketplaceLoading(false);
      return;
    }

    let cancelled = false;

    const load = async () => {
      try {
        const rows = await fetchTransactions(effectiveUid);
        if (!cancelled) {
          setMarketplaceTx(rows.slice(0, HISTORY_LIMIT) as unknown as UserTransaction[]);
          setMarketplaceLoading(false);
        }
      } catch (err) {
        console.error('useSupabaseTransactionHistory load failed:', err);
        if (!cancelled) setMarketplaceLoading(false);
      }
    };

    void load();

    const unsub = subscribeToTable('user_transactions', 'data->>uid', effectiveUid, () => {
      void load();
    });

    return () => {
      cancelled = true;
      unsub();
    };
  }, [effectiveUid]);

  const items: TransactionHistoryItem[] = useMemo(() => {
    const marketplace = isLocalSession() ? devMarketplaceTx : marketplaceTx;
    if (isLocalSession()) {
      return [
        ...withdrawalHistory.map(withdrawalToHistoryItem),
        ...deposits.map(devDepositToHistoryItem),
        ...marketplace.map(userTransactionToHistoryItem),
      ].sort((a, b) => b.createdAt - a.createdAt);
    }
    return mergeTransactionHistory(withdrawalHistory, deposits, marketplace);
  }, [withdrawalHistory, deposits, marketplaceTx, devMarketplaceTx]);

  return {
    items,
    loading: depositsLoading || marketplaceLoading,
  };
}
