/**
 * Hook de notificaciones con Supabase.
 * Reemplaza useNotifications.ts (Firestore).
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { isLocalSession } from '../config/devMode';
import {
  getDevNotificationsSnapshot,
  markAllDevNotificationsRead,
  markDevNotificationRead,
  subscribeDevGame,
} from '../dev/devGameStore';
import { supabase } from '../config/supabase';
import type { UserNotification } from '../types';
import { fetchNotifications, subscribeToTable } from '../services/supabaseDataService';

const NOTIFICATIONS_LIMIT = 40;

export function useSupabaseNotifications() {
  const { currentUser } = useAuth();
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

  const unreadCount = useMemo(
    () => notifications.filter((notification) => !notification.read).length,
    [notifications]
  );

  const markRead = useCallback(
    async (notificationId: string) => {
      if (isLocalSession()) {
        markDevNotificationRead(notificationId);
        return;
      }
      if (!currentUser) return;
      try {
        const { data: rows } = await supabase
          .from('user_notifications')
          .select('data')
          .eq('id', notificationId)
          .maybeSingle();
        if (rows?.data) {
          await supabase.from('user_notifications').upsert(
            {
              id: notificationId,
              data: { ...(rows.data as Record<string, unknown>), read: true, readAt: Date.now() },
            },
            { onConflict: 'id' }
          );
        }
      } catch (err) {
        console.error('markNotificationRead:', err);
      }
    },
    [currentUser]
  );

  const markAllRead = useCallback(async () => {
    const unread = notifications.filter((notification) => !notification.read);
    if (!unread.length) return;

    if (isLocalSession()) {
      markAllDevNotificationsRead();
      return;
    }
    if (!currentUser) return;

    try {
      const now = Date.now();
      for (const notification of unread) {
        const { data: rows } = await supabase
          .from('user_notifications')
          .select('data')
          .eq('id', notification.id)
          .maybeSingle();
        if (rows?.data) {
          await supabase.from('user_notifications').upsert(
            {
              id: notification.id,
              data: { ...(rows.data as Record<string, unknown>), read: true, readAt: now },
            },
            { onConflict: 'id' }
          );
        }
      }
    } catch (err) {
      console.error('markAllNotificationsRead:', err);
    }
  }, [currentUser, notifications]);

  return {
    notifications,
    unreadCount,
    loading,
    markRead,
    markAllRead,
  };
}
