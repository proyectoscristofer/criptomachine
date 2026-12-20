/**
 * Hook de notificaciones con Supabase.
 * Reemplaza useNotifications.ts (Firestore).
 */

import { useEffect, useState } from 'react';
import { useSupabaseAuth } from '../context/SupabaseAuthContext';
import { isLocalSession } from '../config/devMode';
import { getDevNotificationsSnapshot, subscribeDevGame } from '../dev/devGameStore';
import type { UserNotification } from '../types';
import { fetchNotifications, subscribeToTable } from '../services/supabaseDataService';

const NOTIFICATIONS_LIMIT = 40;

export function useSupabaseNotifications() {
  const { currentUser } = useSupabaseAuth();
  const [notifications, setNotifications] = useState<UserNotification[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!currentUser) {
      setNotifications([]);
      setLoading(false);
      return;
    }

    if (isLocalSession()) {
      const sync = () => {
        setNotifications(getDevNotificationsSnapshot());
        setLoading(false);
      };
      sync();
      return subscribeDevGame(sync);
    }

    let cancelled = false;

    const load = async () => {
      try {
        const rows = await fetchNotifications(currentUser.uid);
        if (!cancelled) {
          setNotifications(rows.slice(0, NOTIFICATIONS_LIMIT));
          setLoading(false);
        }
      } catch (err) {
        console.error('useSupabaseNotifications load failed:', err);
        if (!cancelled) setLoading(false);
      }
    };

    void load();

    const unsub = subscribeToTable('user_notifications', 'data->>uid', currentUser.uid, () => {
      void load();
    });

    return () => {
      cancelled = true;
      unsub();
    };
  }, [currentUser]);

  return { notifications, loading };
}
