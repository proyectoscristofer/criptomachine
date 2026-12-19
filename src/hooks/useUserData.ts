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
import { waitForAuthToken } from '../utils/firebaseAuthReady';

const LIVE_SYNC_MS = 1_000;
const DATA_LOAD_TIMEOUT_MS = 12_000;

function snapshotErrorMessage(err: unknown): string {
  const code =
    err && typeof err === 'object' && 'code' in err
      ? String((err as { code?: string }).code)
      : '';
  if (code === 'permission-denied') {
    return i18n.t('errors.firestore.permissionDenied');
  }
  if (code === 'unauthenticated') {
    return i18n.t('errors.firestore.unauthenticated');
  }
  if (err instanceof Error && err.message) return err.message;
  return i18n.t('errors.data.loadFailed');
}

export const useUserData = () => {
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

    let unsubscribeUser: (() => void) | undefined;
    let unsubscribeFarm: (() => void) | undefined;
    let unsubscribeInventory: (() => void) | undefined;
    let unsubscribeMarketplace: (() => void) | undefined;
    let unsubscribeWithdrawals: (() => void) | undefined;
    let initDone = false;

    const init = async () => {
      try {
        await waitForAuthToken(true, currentUser.uid);
        const { db } = await import('../config/firebase');
        const { collection, doc, onSnapshot, orderBy, query, where } = await import(
          'firebase/firestore'
        );

        const userRef = doc(db, 'users', currentUser.uid);
        const farmRef = doc(db, 'farms', currentUser.uid);
        const inventoryRef = doc(db, 'inventory', currentUser.uid);

        unsubscribeUser = onSnapshot(
          userRef,
          async (snapshot) => {
            if (snapshot.exists()) {
              setUserData(snapshot.data() as User);
              finishLoading();
              return;
            }

            // Caché vacía al reabrir la PWA no implica cuenta nueva — esperar confirmación del servidor.
            if (snapshot.metadata.fromCache) {
              return;
            }

            try {
              const { ensureUserDocuments } = await import('../services/userInitService');
              const initResult = await ensureUserDocuments(
                currentUser.uid,
                currentUser.email
              );
              if (!initResult.ok && initResult.error) {
                setError(initResult.error);
              }
            } catch (err) {
              console.error('ensureUserDocuments from useUserData:', err);
              setError(
                err instanceof Error ? err.message : i18n.t('errors.data.initAccountFailed')
              );
            }
            finishLoading();
          },
          (err) => {
            console.error('Error fetching user data:', err);
            setError(snapshotErrorMessage(err));
            finishLoading();
          }
        );

        unsubscribeFarm = onSnapshot(
          farmRef,
          (snapshot) => {
            if (snapshot.exists()) {
              const farm = snapshot.data() as Farm;
              applyConfigEnergyToFarm(farm);
              setFarmData(farm);
            } else {
              const now = Date.now();
              setFarmData({
                uid: currentUser.uid,
                asics: [],
                totalProduction: 0,
                totalEnergyCost: 0,
                createdAt: now,
                updatedAt: now,
              });
            }
          },
          (err) => {
            console.error('Error fetching farm data:', err);
          }
        );

        unsubscribeInventory = onSnapshot(
          inventoryRef,
          (snapshot) => {
            if (snapshot.exists()) {
              setInventoryData(snapshot.data() as UserInventory);
            } else {
              setInventoryData({
                uid: currentUser.uid,
                machines: [],
                unopenedBoxes: {},
                updatedAt: Date.now(),
              });
            }
          },
          (err) => {
            console.error('Error fetching inventory data:', err);
          }
        );
        unsubscribeMarketplace = onSnapshot(
          collection(db, 'marketplace_listings'),
          (snapshot) => {
            const rows = snapshot.docs
              .map((d) => ({ id: d.id, ...d.data() }) as MarketplaceListing)
              .sort((a, b) => (b.listedAt ?? 0) - (a.listedAt ?? 0));
            setMarketplaceListings(rows);
            setMarketplaceLoading(false);
            setMarketplaceError(null);
          },
          (err) => {
            console.error('Error fetching marketplace:', err);
            setMarketplaceError(snapshotErrorMessage(err));
            setMarketplaceLoading(false);
          }
        );

        const withdrawalsQuery = query(
          collection(db, 'withdrawals'),
          where('uid', '==', currentUser.uid),
          orderBy('createdAt', 'desc')
        );
        unsubscribeWithdrawals = onSnapshot(
          withdrawalsQuery,
          (snapshot) => {
            setWithdrawalHistory(
              snapshot.docs.map(
                (d) =>
                  ({
                    id: d.id,
                    amountMcm: d.data().amountMcm,
                    feeMcm: d.data().feeMcm,
                    netMcm: d.data().netMcm,
                    balanceAfter: d.data().balanceAfter,
                    status: d.data().status,
                    requestedAt: d.data().requestedAt,
                    processAt: d.data().processAt,
                    completedAt: d.data().completedAt,
                    payoutStatus: d.data().payoutStatus,
                    payoutTxHash: d.data().payoutTxHash,
                    failureReason: d.data().failureReason,
                  }) as Withdrawal
              )
            );
          },
          (err) => {
            console.error('Error fetching withdrawals:', err);
          }
        );

        void import('../services/cloudFunctionsService').then(({ cloudFunctionsService }) => {
          void cloudFunctionsService.syncWithdrawals();
        });

        initDone = true;
      } catch (err) {
        console.error('useUserData init failed:', err);
        setError(err instanceof Error ? err.message : i18n.t('errors.data.loadFailed'));
        finishLoading();
      }
    };

    init();

    return () => {
      cancelled = true;
      clearTimeout(timeoutId);
      if (initDone) {
        unsubscribeUser?.();
        unsubscribeFarm?.();
        unsubscribeInventory?.();
        unsubscribeMarketplace?.();
        unsubscribeWithdrawals?.();
      }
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
