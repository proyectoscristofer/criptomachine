export type PerformanceMode = 'normal' | 'low';

export const PERFORMANCE_MODE_STORAGE_KEY = 'mcm-performance-mode';
export const PERFORMANCE_MODE_CHANGE_EVENT = 'mcm-performance-change';

export function getPerformanceMode(): PerformanceMode {
  if (typeof localStorage === 'undefined') return 'normal';
  return localStorage.getItem(PERFORMANCE_MODE_STORAGE_KEY) === 'low' ? 'low' : 'normal';
}

export function isLowPerformanceMode(): boolean {
  return getPerformanceMode() === 'low';
}

export function applyPerformanceModeToDocument(mode: PerformanceMode): void {
  if (typeof document === 'undefined') return;
  const html = document.documentElement;
  if (mode === 'low') {
    html.classList.add('mcm-low-performance');
    html.dataset.mcmPerf = 'low';
  } else {
    html.classList.remove('mcm-low-performance');
    delete html.dataset.mcmPerf;
  }
}

export function setPerformanceMode(mode: PerformanceMode): void {
  if (typeof localStorage === 'undefined') return;
  localStorage.setItem(PERFORMANCE_MODE_STORAGE_KEY, mode);
  applyPerformanceModeToDocument(mode);
  window.dispatchEvent(new Event(PERFORMANCE_MODE_CHANGE_EVENT));
}

export function subscribePerformanceMode(onChange: () => void): () => void {
  const handler = () => onChange();
  window.addEventListener(PERFORMANCE_MODE_CHANGE_EVENT, handler);
  window.addEventListener('storage', handler);
  return () => {
    window.removeEventListener(PERFORMANCE_MODE_CHANGE_EVENT, handler);
    window.removeEventListener('storage', handler);
  };
}

export function initPerformanceModeFromStorage(): void {
  applyPerformanceModeToDocument(getPerformanceMode());
}
