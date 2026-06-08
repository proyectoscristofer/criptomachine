import { useSyncExternalStore } from 'react';
import { useDeviceMode } from './useDeviceMode';

function subscribeViewport(cb: () => void): () => void {
  const mq = window.matchMedia('(max-width: 640px)');
  mq.addEventListener('change', cb);
  return () => mq.removeEventListener('change', cb);
}

function getNarrowViewport(): boolean {
  return window.matchMedia('(max-width: 640px)').matches;
}

/** Vista estrecha o modo smartphone — modales sin transform ni blur pesado. */
export function useMobileModal(): boolean {
  const narrow = useSyncExternalStore(subscribeViewport, getNarrowViewport, () => false);
  const { isSmartphone } = useDeviceMode();
  return narrow || isSmartphone;
}
