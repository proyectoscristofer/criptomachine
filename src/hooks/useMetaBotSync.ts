import { useEffect, useRef } from 'react';
import { ONE_DAY_MS, isMetaBotRunning } from '../config/metaBot';
import { cloudFunctionsService } from '../services/cloudFunctionsService';
import type { User } from '../types';

const SYNC_INTERVAL_MS = 15 * 60 * 1000;

/** Triggers server Meta Bot run when 24 h have passed since last run */
export function useMetaBotSync(userData: User | null | undefined) {
  const syncingRef = useRef(false);

  useEffect(() => {
    if (!userData || !isMetaBotRunning(userData.metaBotExpiresAt, userData.metaBotEnabled)) return;

    const trySync = async () => {
      const lastRun = userData.metaBotLastRunAt ?? 0;
      if (Date.now() - lastRun < ONE_DAY_MS) return;
      if (syncingRef.current) return;

      syncingRef.current = true;
      try {
        await cloudFunctionsService.syncMetaBot();
      } catch (err) {
        console.warn('useMetaBotSync:', err);
      } finally {
        syncingRef.current = false;
      }
    };

    void trySync();
    const id = window.setInterval(() => void trySync(), SYNC_INTERVAL_MS);
    return () => clearInterval(id);
  }, [userData?.metaBotExpiresAt, userData?.metaBotLastRunAt, userData?.metaBotEnabled]);
}
