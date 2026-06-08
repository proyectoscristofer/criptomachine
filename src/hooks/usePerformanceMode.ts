import { useCallback, useSyncExternalStore } from 'react';
import {
  getPerformanceMode,
  isLowPerformanceMode,
  setPerformanceMode,
  subscribePerformanceMode,
  type PerformanceMode,
} from '../config/performanceMode';

export function usePerformanceMode() {
  const mode = useSyncExternalStore(subscribePerformanceMode, getPerformanceMode, () => 'normal' as PerformanceMode);
  const isLow = mode === 'low';

  const setMode = useCallback((next: PerformanceMode) => {
    setPerformanceMode(next);
  }, []);

  return {
    mode,
    isLow,
    isLowPerformance: isLow,
    setMode,
    setNormal: () => setMode('normal'),
    setLow: () => setMode('low'),
  };
}

export { isLowPerformanceMode };
