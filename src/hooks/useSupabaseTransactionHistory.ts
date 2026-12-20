/**
 * Hook de historial de transacciones con Supabase.
 * Reemplaza useTransactionHistory.ts (Firestore).
 */

import { useEffect, useState } from 'react';
import { useSupabaseAuth } from '../context/SupabaseAuthContext';
import { isLocalSession } from '../config/devMode';
import { getDevUserTransactionsSnapshot, subscribeDevGame } from '../dev/devGameStore';
import type { TransactionHistoryItem } from '../types';
import { fetchTransactions, subscribeToTable } from '../services/supabaseDataService';

const HISTORY_LIMIT = 50;

export function useSupabaseTransactionHistory() {
  const { currentUser } = useSupabaseAuth();
  const [transactions, setTransactions] = useState<TransactionHistoryItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!currentUser) {
      setTransactions([]);
      setLoading(false);
      return;
    }

    if (isLocalSession()) {
      const sync = () => {
        setTransactions(getDevUserTransactionsSnapshot() as unknown as TransactionHistoryItem[]);
        setLoading(false);
      };
      sync();
      return subscribeDevGame(sync);
    }

    let cancelled = false;

    const load = async () => {
      try {
        const rows = await fetchTransactions(currentUser.uid);
        if (!cancelled) {
          setTransactions(rows.slice(0, HISTORY_LIMIT) as unknown as TransactionHistoryItem[]);
          setLoading(false);
        }
      } catch (err) {
        console.error('useSupabaseTransactionHistory load failed:', err);
        if (!cancelled) setLoading(false);
      }
    };

    void load();

    const unsub = subscribeToTable('user_transactions', 'data->>uid', currentUser.uid, () => {
      void load();
    });

    return () => {
      cancelled = true;
      unsub();
    };
  }, [currentUser]);

  return { transactions, loading };
}
