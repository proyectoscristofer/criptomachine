import { useCallback, useSyncExternalStore } from 'react';
import {
  getDeviceMode,
  isSmartphoneMode,
  setDeviceMode,
  subscribeDeviceMode,
  type DeviceMode,
} from '../config/deviceMode';

export function useDeviceMode() {
  const mode = useSyncExternalStore(subscribeDeviceMode, getDeviceMode, () => 'tablet' as DeviceMode);

  const setMode = useCallback((next: DeviceMode) => {
    setDeviceMode(next);
  }, []);

  return {
    mode,
    isSmartphone: mode === 'smartphone',
    isTablet: mode === 'tablet',
    setMode,
    setTablet: () => setMode('tablet'),
    setSmartphone: () => setMode('smartphone'),
  };
}

export { isSmartphoneMode };
