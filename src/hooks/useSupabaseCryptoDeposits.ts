/**
 * Hook de depósitos crypto con Supabase.
 * Reemplaza useCryptoDeposits.ts (Firestore).
 */

import { useEffect, useState } from 'react';
import { useSupabaseAuth } from '../context/SupabaseAuthContext';
import { isLocalSession } from '../config/devMode';
import { getDevCryptoDepositsSnapshot, subscribeDevGame } from '../dev/devGameStore';
import type { CryptoDeposit } from '../types';
import { fetchCryptoDeposits, subscribeToTable } from '../services/supabaseDataService';

export function useSupabaseCryptoDeposits() {
  const { currentUser } = useSupabaseAuth();
  const [deposits, setDeposits] = useState<CryptoDeposit[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!currentUser) {
      setDeposits([]);
      setLoading(false);
      return;
    }

    if (isLocalSession()) {
      const sync = () => {
        setDeposits(getDevCryptoDepositsSnapshot());
        setLoading(false);
      };
      sync();
      return subscribeDevGame(sync);
    }

    let cancelled = false;

    const load = async () => {
      try {
        const rows = await fetchCryptoDeposits(currentUser.uid);
        if (!cancelled) {
          setDeposits(rows);
          setLoading(false);
        }
      } catch (err) {
        console.error('useSupabaseCryptoDeposits load failed:', err);
        if (!cancelled) setLoading(false);
      }
    };

    void load();

    const unsub = subscribeToTable('crypto_deposits', 'data->>uid', currentUser.uid, () => {
      void load();
    });

    return () => {
      cancelled = true;
      unsub();
    };
  }, [currentUser]);

  return { deposits, loading };
}
