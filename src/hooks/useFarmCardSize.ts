import { useCallback, useSyncExternalStore } from 'react';
import {
  getFarmCardSizeMode,
  setFarmCardSizeMode,
  subscribeFarmCardSize,
  type FarmCardSizeMode,
} from '../config/farmCardSize';

export function useFarmCardSize() {
  const mode = useSyncExternalStore(
    subscribeFarmCardSize,
    getFarmCardSizeMode,
    () => 'normal' as FarmCardSizeMode
  );
  const isCompact = mode === 'compact';

  const setMode = useCallback((next: FarmCardSizeMode) => {
    setFarmCardSizeMode(next);
  }, []);

  return {
    mode,
    isCompact,
    setMode,
    setNormal: () => setMode('normal'),
    setCompact: () => setMode('compact'),
  };
}
