import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { isLocalSession } from '../config/devMode';
import {
  getDevNotificationsSnapshot,
  markAllDevNotificationsRead,
  markDevNotificationRead,
  subscribeDevGame,
} from '../dev/devGameStore';
import type { UserNotification } from '../types';
import { waitForAuthToken } from '../utils/firebaseAuthReady';

const NOTIFICATIONS_LIMIT = 40;

export function useNotifications() {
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
    let unsubscribe: (() => void) | undefined;

    const init = async () => {
      try {
        await waitForAuthToken(true, currentUser.uid);
        const { db } = await import('../config/firebase');
        const { collection, limit, onSnapshot, orderBy, query, where } = await import(
          'firebase/firestore'
        );

        const notificationsQuery = query(
          collection(db, 'user_notifications'),
          where('uid', '==', currentUser.uid),
          orderBy('createdAt', 'desc'),
          limit(NOTIFICATIONS_LIMIT)
        );

        unsubscribe = onSnapshot(
          notificationsQuery,
          (snapshot) => {
            if (cancelled) return;
            setNotifications(
              snapshot.docs.map(
                (docSnap) =>
                  ({
                    id: docSnap.id,
                    ...(docSnap.data() as Omit<UserNotification, 'id'>),
                  }) as UserNotification
              )
            );
            setLoading(false);
          },
          (err) => {
            console.error('useNotifications:', err);
            if (!cancelled) setLoading(false);
          }
        );
      } catch (err) {
        console.error('useNotifications init:', err);
        if (!cancelled) setLoading(false);
      }
    };

    void init();

    return () => {
      cancelled = true;
      unsubscribe?.();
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
        const { db } = await import('../config/firebase');
        const { doc, updateDoc } = await import('firebase/firestore');
        await updateDoc(doc(db, 'user_notifications', notificationId), {
          read: true,
          readAt: Date.now(),
        });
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
      const { db } = await import('../config/firebase');
      const { doc, writeBatch } = await import('firebase/firestore');
      const batch = writeBatch(db);
      const now = Date.now();
      for (const notification of unread) {
        batch.update(doc(db, 'user_notifications', notification.id), {
          read: true,
          readAt: now,
        });
      }
      await batch.commit();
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
