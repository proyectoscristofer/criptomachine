import { useEffect, useState } from 'react';
import { isLocalSession } from '../config/devMode';
import type { ActiveNaturalDisaster } from '../types';
import { getActiveDisasterSnapshot, subscribeDevGame } from '../dev/devGameStore';
import { fetchConfig } from '../services/supabaseDataService';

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
  // Validar que el documento tenga los campos mínimos (type + endsAt).
  // Un objeto vacío {} o incompleto en la BD no debe tratarse como desastre activo.
  if (!data.type || typeof data.endsAt !== 'number' || !Number.isFinite(data.endsAt)) return null;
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

    let cancelled = false;

        const load = async () => {
          try {
            const next = normalizeActiveDisaster(
              (await fetchConfig<ActiveNaturalDisaster>('naturalDisaster')) ?? null
            );
            if (!cancelled) {
              setDisaster((prev) => (disasterUnchanged(prev, next) ? prev : next));
            }
          } catch (err) {
            console.error('useActiveDisaster load failed:', err);
          }
        };

        void load();

        // Poll cada 15s como respaldo + actualización al volver al foco
        const interval = setInterval(load, 15_000);
        window.addEventListener('focus', load);

        return () => {
          cancelled = true;
          clearInterval(interval);
          window.removeEventListener('focus', load);
        };
  }, []);

  return disaster;
}
