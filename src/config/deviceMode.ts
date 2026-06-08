export type DeviceMode = 'tablet' | 'smartphone';

export const DEVICE_MODE_STORAGE_KEY = 'mcm-device-mode';
export const DEVICE_MODE_READY_KEY = 'mcm-device-mode-ready';
export const DEVICE_MODE_CHANGE_EVENT = 'mcm-device-mode-change';
export const DEVICE_MODE_READY_EVENT = 'mcm-device-mode-ready-change';

/** Escala extra del panel de juego en modo smartphone */
export const SMARTPHONE_UI_SCALE = 0.72;

export function getDeviceMode(): DeviceMode {
  if (typeof localStorage === 'undefined') return 'tablet';
  return localStorage.getItem(DEVICE_MODE_STORAGE_KEY) === 'smartphone' ? 'smartphone' : 'tablet';
}

export function isSmartphoneMode(): boolean {
  return getDeviceMode() === 'smartphone';
}

export function applyDeviceModeToDocument(mode: DeviceMode): void {
  if (typeof document === 'undefined') return;
  const html = document.documentElement;
  html.classList.remove('mcm-device-tablet', 'mcm-device-smartphone');
  html.classList.add(mode === 'smartphone' ? 'mcm-device-smartphone' : 'mcm-device-tablet');
  html.dataset.mcmDevice = mode;
}

export function setDeviceMode(mode: DeviceMode): void {
  if (typeof localStorage === 'undefined') return;
  localStorage.setItem(DEVICE_MODE_STORAGE_KEY, mode);
  applyDeviceModeToDocument(mode);
  window.dispatchEvent(new Event(DEVICE_MODE_CHANGE_EVENT));
}

export function subscribeDeviceMode(onChange: () => void): () => void {
  const handler = () => onChange();
  window.addEventListener(DEVICE_MODE_CHANGE_EVENT, handler);
  window.addEventListener('storage', handler);
  return () => {
    window.removeEventListener(DEVICE_MODE_CHANGE_EVENT, handler);
    window.removeEventListener('storage', handler);
  };
}

export function initDeviceModeFromStorage(): void {
  applyDeviceModeToDocument(getDeviceMode());
  if (
    typeof localStorage !== 'undefined' &&
    !hasDeviceModeBeenChosen() &&
    localStorage.getItem(DEVICE_MODE_STORAGE_KEY) !== null
  ) {
    confirmDeviceModeChoice();
  }
}

export function hasDeviceModeBeenChosen(): boolean {
  if (typeof localStorage === 'undefined') return true;
  return localStorage.getItem(DEVICE_MODE_READY_KEY) === '1';
}

export function confirmDeviceModeChoice(): void {
  if (typeof localStorage === 'undefined') return;
  localStorage.setItem(DEVICE_MODE_READY_KEY, '1');
  window.dispatchEvent(new Event(DEVICE_MODE_READY_EVENT));
}

export function subscribeDeviceModeReady(onChange: () => void): () => void {
  const handler = () => onChange();
  window.addEventListener(DEVICE_MODE_READY_EVENT, handler);
  window.addEventListener('storage', handler);
  return () => {
    window.removeEventListener(DEVICE_MODE_READY_EVENT, handler);
    window.removeEventListener('storage', handler);
  };
}

/** Sugerencia inicial según tamaño de pantalla */
export function suggestDeviceMode(): DeviceMode {
  if (typeof window === 'undefined') return 'tablet';
  const shortSide = Math.min(window.innerWidth, window.innerHeight);
  const narrow = window.matchMedia('(max-width: 640px)').matches;
  return shortSide <= 520 || narrow ? 'smartphone' : 'tablet';
}
