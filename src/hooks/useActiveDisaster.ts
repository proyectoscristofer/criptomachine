import { useEffect, useState } from 'react';
import { isLocalSession } from '../config/devMode';
import type { ActiveNaturalDisaster } from '../types';
import { getActiveDisasterSnapshot, subscribeDevGame } from '../dev/devGameStore';

/** Desastre activo (modo local). En producción será null hasta backend. */
export function useActiveDisaster(): ActiveNaturalDisaster | null {
  const [disaster, setDisaster] = useState<ActiveNaturalDisaster | null>(() =>
    isLocalSession() ? getActiveDisasterSnapshot() : null
  );

  useEffect(() => {
    if (!isLocalSession()) return;

    const sync = () => setDisaster(getActiveDisasterSnapshot());
    sync();
    const unsub = subscribeDevGame(sync);
    const tick = setInterval(sync, 1000);
    return () => {
      unsub();
      clearInterval(tick);
    };
  }, []);

  return disaster;
}
