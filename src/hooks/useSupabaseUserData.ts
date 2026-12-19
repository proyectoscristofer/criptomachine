/**
 * Hook de datos de usuario con Supabase (reemplaza useUserData de Firestore).
 * Carga users, farms, inventory, marketplace y withdrawals desde Supabase.
 */

import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { isLocalSession } from '../config/devMode';
import {
  getDevUserSnapshot,
  getDevFarmSnapshot,
  getDevInventorySnapshot,
  getDevWithdrawalHistorySnapshot,
  getDevMarketplaceSnapshot,
  subscribeDevGame,
  syncDevEnergyState,
} from '../dev/devGameStore';
import type { User, Farm, UserInventory, Withdrawal, MarketplaceListing } from '../types';
import { applyConfigEnergyToFarm } from '../utils/asicEconomy';
import i18n from '../i18n';
import {
  fetchUser,
  fetchFarm,
  fetchInventory,
  fetchMarketplaceListings,
  fetchWithdrawals,
  subscribeToTable,
} from '../services/supabaseDataService';

const LIVE_SYNC_MS = 1_000;
const DATA_LOAD_TIMEOUT_MS = 12_000;

export const useSupabaseUserData = () => {
  const { currentUser } = useAuth();
  const [userData, setUserData] = useState<User | null>(null);
  const [farmData, setFarmData] = useState<Farm | null>(null);
  const [inventoryData, setInventoryData] = useState<UserInventory | null>(null);
  const [withdrawalHistory, setWithdrawalHistory] = useState<Withdrawal[]>([]);
  const [marketplaceListings, setMarketplaceListings] = useState<MarketplaceListing[]>([]);
  const [marketplaceLoading, setMarketplaceLoading] = useState(true);
  const [marketplaceError, setMarketplaceError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!currentUser) {
      setUserData(null);
      setFarmData(null);
      setInventoryData(null);
      setWithdrawalHistory([]);
      setMarketplaceListings([]);
      setMarketplaceLoading(false);
      setMarketplaceError(null);
      setLoading(false);
      setError(null);
      return;
    }

    setLoading(true);
    setMarketplaceLoading(true);
    setMarketplaceError(null);
    setError(null);

    let cancelled = false;
    const finishLoading = () => {
      if (!cancelled) setLoading(false);
    };

    const timeoutId = window.setTimeout(() => {
      if (!cancelled) {
        setError((prev) => prev ?? i18n.t('errors.data.loadTimeout'));
        finishLoading();
      }
    }, DATA_LOAD_TIMEOUT_MS);

    if (isLocalSession()) {
      const sync = () => {
        setUserData(getDevUserSnapshot());
        setFarmData(getDevFarmSnapshot());
        setInventoryData(getDevInventorySnapshot());
        setWithdrawalHistory(getDevWithdrawalHistorySnapshot());
        setMarketplaceListings(getDevMarketplaceSnapshot());
        setMarketplaceLoading(false);
        setMarketplaceError(null);
        finishLoading();
      };
      sync();
      const unsub = subscribeDevGame(sync);
      const liveTick = setInterval(() => {
        syncDevEnergyState();
        sync();
      }, LIVE_SYNC_MS);
      return () => {
        cancelled = true;
        clearTimeout(timeoutId);
        unsub();
        clearInterval(liveTick);
      };
    }

    const uid = currentUser.uid;
    let unsubscribers: Array<() => void> = [];

    const loadAll = async () => {
      try {
        const [user, farm, inventory, marketplace, withdrawals] = await Promise.all([
          fetchUser(uid),
          fetchFarm(uid),
          fetchInventory(uid),
          fetchMarketplaceListings(),
          fetchWithdrawals(uid),
        ]);

        if (cancelled) return;

        setUserData(user);
        if (farm) {
          applyConfigEnergyToFarm(farm);
          setFarmData(farm);
        } else {
          const now = Date.now();
          setFarmData({ uid, asics: [], totalProduction: 0, totalEnergyCost: 0, createdAt: now, updatedAt: now });
        }
        setInventoryData(inventory ?? { uid, machines: [], unopenedBoxes: {}, updatedAt: Date.now() });
        setMarketplaceListings(marketplace);
        setWithdrawalHistory(withdrawals);
        setMarketplaceLoading(false);
        setMarketplaceError(null);
        finishLoading();
      } catch (err) {
        console.error('useSupabaseUserData load failed:', err);
        if (!cancelled) {
          setError(err instanceof Error ? err.message : i18n.t('errors.data.loadFailed'));
          setMarketplaceError(err instanceof Error ? err.message : i18n.t('errors.data.loadFailed'));
          setMarketplaceLoading(false);
          finishLoading();
        }
      }
    };

    void loadAll();

    // Realtime: recargar cuando cambien los datos
    unsubscribers.push(
      subscribeToTable('users', 'data->>uid', uid, () => {
        void fetchUser(uid).then((u) => !cancelled && setUserData(u));
      }),
      subscribeToTable('farms', 'data->>uid', uid, () => {
        void fetchFarm(uid).then((f) => {
          if (!cancelled && f) {
            applyConfigEnergyToFarm(f);
            setFarmData(f);
          }
        });
      }),
      subscribeToTable('inventory', 'data->>uid', uid, () => {
        void fetchInventory(uid).then((inv) => !cancelled && setInventoryData(inv));
      }),
      subscribeToTable('withdrawals', 'data->>uid', uid, () => {
        void fetchWithdrawals(uid).then((w) => !cancelled && setWithdrawalHistory(w));
      })
    );

    // Marketplace: recargar al cambiar
    unsubscribers.push(
      subscribeToTable('marketplace_listings', 'status', 'active', () => {
        void fetchMarketplaceListings().then((m) => {
          if (!cancelled) {
            setMarketplaceListings(m);
            setMarketplaceLoading(false);
          }
        });
      })
    );

    return () => {
      cancelled = true;
      clearTimeout(timeoutId);
      unsubscribers.forEach((unsub) => unsub());
    };
  }, [currentUser]);

  return {
    userData,
    farmData,
    inventoryData,
    withdrawalHistory,
    marketplaceListings,
    marketplaceLoading,
    marketplaceError,
    loading,
    error,
  };
};
