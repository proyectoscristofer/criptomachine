import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { isLocalSession } from '../config/devMode';
import {
  getDevDepositsSnapshot,
  getDevUserTransactionsSnapshot,
  subscribeDevGame,
} from '../dev/devGameStore';
import { useCryptoDeposits } from './useCryptoDeposits';
import {
  devDepositToHistoryItem,
  mergeTransactionHistory,
  userTransactionToHistoryItem,
  withdrawalToHistoryItem,
} from '../utils/transactionHistory';
import type { TransactionHistoryItem, UserTransaction, Withdrawal } from '../types';

const MARKETPLACE_TX_LIMIT = 50;

export function useTransactionHistory(
  uid: string | undefined,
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
  const [devDeposits, setDevDeposits] = useState<ReturnType<typeof getDevDepositsSnapshot>>([]);

  useEffect(() => {
    if (!effectiveUid || !isLocalSession()) {
      setDevMarketplaceTx([]);
      setDevDeposits([]);
      return;
    }
    const sync = () => {
      setDevMarketplaceTx(getDevUserTransactionsSnapshot());
      setDevDeposits(getDevDepositsSnapshot());
    };
    sync();
    const unsub = subscribeDevGame(sync);
    return () => {
      unsub();
    };
  }, [effectiveUid]);

  useEffect(() => {
    if (!effectiveUid || isLocalSession()) {
      setMarketplaceTx([]);
      setMarketplaceLoading(false);
      return;
    }

    let cancelled = false;
    let unsubscribe: (() => void) | undefined;

    const init = async () => {
      try {
        const { db } = await import('../config/firebase');
        const { collection, onSnapshot, orderBy, query, where, limit } = await import(
          'firebase/firestore'
        );

        const txQuery = query(
          collection(db, 'user_transactions'),
          where('uid', '==', effectiveUid),
          orderBy('createdAt', 'desc'),
          limit(MARKETPLACE_TX_LIMIT)
        );

        unsubscribe = onSnapshot(
          txQuery,
          (snapshot) => {
            if (cancelled) return;
            setMarketplaceTx(
              snapshot.docs.map(
                (d) =>
                  ({
                    id: d.id,
                    ...d.data(),
                  }) as UserTransaction
              )
            );
            setMarketplaceLoading(false);
          },
          (err) => {
            console.error('Error fetching user_transactions:', err);
            if (!cancelled) setMarketplaceLoading(false);
          }
        );
      } catch (err) {
        console.error('useTransactionHistory init failed:', err);
        if (!cancelled) setMarketplaceLoading(false);
      }
    };

    void init();

    return () => {
      cancelled = true;
      unsubscribe?.();
    };
  }, [effectiveUid]);

  const items: TransactionHistoryItem[] = useMemo(() => {
    const marketplace = isLocalSession() ? devMarketplaceTx : marketplaceTx;
    if (isLocalSession()) {
      return [
        ...withdrawalHistory.map(withdrawalToHistoryItem),
        ...devDeposits.map(devDepositToHistoryItem),
        ...marketplace.map(userTransactionToHistoryItem),
      ].sort((a, b) => b.createdAt - a.createdAt);
    }
    return mergeTransactionHistory(withdrawalHistory, deposits, marketplace);
  }, [withdrawalHistory, deposits, marketplaceTx, devMarketplaceTx, devDeposits]);

  return {
    items,
    loading: depositsLoading || marketplaceLoading,
  };
}
