import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { isLocalSession } from '../config/devMode';
import { getDevDepositsSnapshot, subscribeDevGame } from '../dev/devGameStore';
import type { CryptoDeposit } from '../types';
import { fetchCryptoDeposits, subscribeToTable } from '../services/supabaseDataService';

const DEPOSITS_LIMIT = 20;

export function useCryptoDeposits(uid?: string) {
  const { currentUser } = useAuth();
  const activeUid = uid ?? currentUser?.uid;
  const [data, setData] = useState<CryptoDeposit[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!activeUid) {
      setData([]);
      setLoading(false);
      return;
    }

    if (isLocalSession()) {
      const sync = () => {
            setData(getDevDepositsSnapshot() as unknown as CryptoDeposit[]);
        setLoading(false);
      };
      sync();
      return subscribeDevGame(sync);
    }

    let cancelled = false;

    const load = async () => {
      try {
        const rows = await fetchCryptoDeposits(activeUid);
        if (!cancelled) {
          setData(rows.slice(0, DEPOSITS_LIMIT));
          setLoading(false);
        }
      } catch (err) {
        console.error('useCryptoDeposits load failed:', err);
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Error');
          setLoading(false);
        }
      }
    };

    void load();

    const unsub = subscribeToTable('crypto_deposits', 'data->>uid', activeUid, () => {
      void load();
    });

    return () => {
      cancelled = true;
      unsub();
    };
  }, [activeUid]);

  return { data, loading, error };
}
