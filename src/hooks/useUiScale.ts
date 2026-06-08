import { useCallback, useSyncExternalStore } from 'react';

const STORAGE_KEY = 'mcm-ui-scale';
const MIN = 0.8;
const MAX = 1.3;
const STEP = 0.05;
const DEFAULT = 1;

function readScale(): number {
  if (typeof localStorage === 'undefined') return DEFAULT;
  const raw = localStorage.getItem(STORAGE_KEY);
  const n = raw ? Number.parseFloat(raw) : DEFAULT;
  if (!Number.isFinite(n)) return DEFAULT;
  return Math.min(MAX, Math.max(MIN, Math.round(n / STEP) * STEP));
}

function writeScale(value: number): void {
  localStorage.setItem(STORAGE_KEY, String(value));
  window.dispatchEvent(new Event('mcm-ui-scale-change'));
}

function subscribe(onChange: () => void): () => void {
  const handler = () => onChange();
  window.addEventListener('mcm-ui-scale-change', handler);
  window.addEventListener('storage', handler);
  return () => {
    window.removeEventListener('mcm-ui-scale-change', handler);
    window.removeEventListener('storage', handler);
  };
}

export function useUiScale() {
  const scale = useSyncExternalStore(subscribe, readScale, () => DEFAULT);

  const setScale = useCallback((next: number) => {
    const clamped = Math.min(MAX, Math.max(MIN, Math.round(next / STEP) * STEP));
    writeScale(clamped);
  }, []);

  const increase = useCallback(() => setScale(scale + STEP), [scale, setScale]);
  const decrease = useCallback(() => setScale(scale - STEP), [scale, setScale]);
  const reset = useCallback(() => setScale(DEFAULT), [setScale]);

  return {
    scale,
    min: MIN,
    max: MAX,
    canIncrease: scale < MAX,
    canDecrease: scale > MIN,
    increase,
    decrease,
    reset,
  };
}
