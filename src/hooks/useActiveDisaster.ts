import { useEffect, useState } from 'react';
import { isLocalSession } from '../config/devMode';
import type { ActiveNaturalDisaster } from '../types';
import { getActiveDisasterSnapshot, subscribeDevGame } from '../dev/devGameStore';

const DISASTER_ROOT_CLASSES = [
  'mcm-disaster-active',
  'mcm-disaster-active--blizzard',
  'mcm-disaster-active--storm',
  'mcm-disaster-active--sandstorm',
  'mcm-disaster-active--tornado',
] as const;

function normalizeActiveDisaster(
  data: ActiveNaturalDisaster | null | undefined
): ActiveNaturalDisaster | null {
  if (!data) return null;
  if (Date.now() >= data.endsAt) return null;
  return data;
}

function disasterUnchanged(
  prev: ActiveNaturalDisaster | null,
  next: ActiveNaturalDisaster | null
): boolean {
  if (prev === next) return true;
  if (!prev || !next) return false;
  return (
    prev.type === next.type &&
    prev.endsAt === next.endsAt &&
    prev.startedAt === next.startedAt &&
    prev.countermeasure === next.countermeasure &&
    prev.countermeasureActivatedAt === next.countermeasureActivatedAt
  );
}

function syncDisasterRootClass(disaster: ActiveNaturalDisaster | null): void {
  const root = document.documentElement;
  root.classList.remove(...DISASTER_ROOT_CLASSES);
  if (disaster) {
    root.classList.add('mcm-disaster-active', `mcm-disaster-active--${disaster.type}`);
  }
}

/** Desastre activo: dev local o `config/naturalDisaster` en producción. */
export function useActiveDisaster(): ActiveNaturalDisaster | null {
  const [disaster, setDisaster] = useState<ActiveNaturalDisaster | null>(() =>
    normalizeActiveDisaster(isLocalSession() ? getActiveDisasterSnapshot() : null)
  );

  useEffect(() => {
    syncDisasterRootClass(disaster);
  }, [disaster]);

  useEffect(() => () => syncDisasterRootClass(null), []);

  useEffect(() => {
    if (isLocalSession()) {
      const sync = () => {
        const next = normalizeActiveDisaster(getActiveDisasterSnapshot());
        setDisaster((prev) => (disasterUnchanged(prev, next) ? prev : next));
      };
      sync();
      const unsub = subscribeDevGame(sync);
      const tick = setInterval(sync, 1000);
      return () => {
        unsub();
        clearInterval(tick);
      };
    }

    let unsub: (() => void) | undefined;
    let cancelled = false;

    void (async () => {
      const { db } = await import('../config/firebase');
      const { doc, onSnapshot } = await import('firebase/firestore');
      if (cancelled) return;
      const ref = doc(db, 'config', 'naturalDisaster');
      unsub = onSnapshot(ref, (snap) => {
        const next = snap.exists()
          ? normalizeActiveDisaster(snap.data() as ActiveNaturalDisaster)
          : null;
        setDisaster((prev) => (disasterUnchanged(prev, next) ? prev : next));
      });
    })();

    return () => {
      cancelled = true;
      unsub?.();
    };
  }, []);

  return disaster;
}
