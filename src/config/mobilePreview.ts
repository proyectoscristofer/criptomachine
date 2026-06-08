export const MOBILE_PREVIEW_STORAGE_KEY = 'mcm-mobile-preview';
export const MOBILE_PREVIEW_DEVICE_KEY = 'mcm-mobile-preview-device';
export const EMBED_SESSION_KEY = 'mcm-embed-session';
export const EMBED_QUERY_PARAM = 'mcm_embed';
export const EMBED_DEVICE_PARAM = 'mcm_device';
export const PREVIEW_CHANGE_EVENT = 'mcm-preview-change';

export interface MobileLandscapeDevice {
  id: string;
  label: string;
  width: number;
  height: number;
  dpr: number;
  note?: string;
}

/** Viewport lógico en horizontal (CSS px), alineado con DevTools / dispositivos reales */
export const MOBILE_LANDSCAPE_DEVICES: MobileLandscapeDevice[] = [
  { id: 'iphone-15', label: 'iPhone 15', width: 844, height: 390, dpr: 3, note: 'Safari iOS' },
  { id: 'iphone-se', label: 'iPhone SE', width: 667, height: 375, dpr: 2, note: 'Pantalla pequeña' },
  { id: 'pixel-8', label: 'Pixel 8', width: 915, height: 412, dpr: 2.625, note: 'Chrome Android' },
  { id: 'galaxy-s24', label: 'Galaxy S24', width: 780, height: 360, dpr: 3, note: 'Samsung' },
  { id: 'compact', label: 'Android compacto', width: 732, height: 344, dpr: 2, note: 'Gama media' },
];

export const DEFAULT_MOBILE_PREVIEW_DEVICE_ID = 'iphone-15';

/** Simulador de dispositivos: desactivado por defecto; activar con VITE_DEV_MOBILE_SIMULATOR=true */
export function isMobileSimulatorEnabled(): boolean {
  if (import.meta.env.PROD && import.meta.env.VITE_SHOW_DEV_PREVIEW !== 'true') {
    return false;
  }
  return import.meta.env.VITE_DEV_MOBILE_SIMULATOR === 'true';
}

/** @deprecated Usar isMobileSimulatorEnabled */
export function isDevEnvironment(): boolean {
  return isMobileSimulatorEnabled();
}

/** Limpia estado del simulador cuando está desactivado */
export function shutdownMobileSimulator(): void {
  if (isMobileSimulatorEnabled()) return;
  setMobilePreviewEnabled(false);
  clearEmbedSession();
  stripEmbedParamsFromTopWindowUrl();
}

/** Solo dentro del iframe del simulador (no en la ventana principal) */
export function isRunningInsidePreviewIframe(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

export function isEmbedPreview(): boolean {
  if (!isMobileSimulatorEnabled() || typeof window === 'undefined') return false;
  if (!isRunningInsidePreviewIframe()) return false;
  const params = new URLSearchParams(window.location.search);
  if (params.get(EMBED_QUERY_PARAM) === '1') return true;
  try {
    return sessionStorage.getItem(EMBED_SESSION_KEY) === '1';
  } catch {
    return false;
  }
}

export function clearEmbedSession(): void {
  try {
    sessionStorage.removeItem(EMBED_SESSION_KEY);
  } catch {
    /* ignore */
  }
}

/** Quita ?mcm_embed de la barra del navegador si abriste ese enlace en la ventana principal */
export function stripEmbedParamsFromTopWindowUrl(): void {
  if (typeof window === 'undefined' || isRunningInsidePreviewIframe()) return;
  const url = new URL(window.location.href);
  if (!url.searchParams.has(EMBED_QUERY_PARAM) && !url.searchParams.has(EMBED_DEVICE_PARAM)) {
    return;
  }
  url.searchParams.delete(EMBED_QUERY_PARAM);
  url.searchParams.delete(EMBED_DEVICE_PARAM);
  window.history.replaceState(null, '', url.pathname + url.search + url.hash);
}

export function markEmbedSessionActive(): void {
  try {
    sessionStorage.setItem(EMBED_SESSION_KEY, '1');
  } catch {
    /* ignore */
  }
}

export function isMobilePreviewEnabled(): boolean {
  if (!isMobileSimulatorEnabled() || typeof localStorage === 'undefined') return false;
  return localStorage.getItem(MOBILE_PREVIEW_STORAGE_KEY) === '1';
}

export function isPreviewShellOpen(): boolean {
  if (!isMobileSimulatorEnabled()) return false;
  return isMobilePreviewEnabled();
}

export function setMobilePreviewEnabled(enabled: boolean): void {
  if (typeof localStorage === 'undefined') return;
  if (enabled) {
    localStorage.setItem(MOBILE_PREVIEW_STORAGE_KEY, '1');
  } else {
    localStorage.removeItem(MOBILE_PREVIEW_STORAGE_KEY);
  }
  window.dispatchEvent(new Event(PREVIEW_CHANGE_EVENT));
}

export function subscribePreviewShellOpen(onChange: () => void): () => void {
  const handler = () => onChange();
  window.addEventListener(PREVIEW_CHANGE_EVENT, handler);
  window.addEventListener('storage', handler);
  return () => {
    window.removeEventListener(PREVIEW_CHANGE_EVENT, handler);
    window.removeEventListener('storage', handler);
  };
}

export function getStoredPreviewDeviceId(): string {
  if (typeof localStorage === 'undefined') return DEFAULT_MOBILE_PREVIEW_DEVICE_ID;
  return localStorage.getItem(MOBILE_PREVIEW_DEVICE_KEY) || DEFAULT_MOBILE_PREVIEW_DEVICE_ID;
}

export function setStoredPreviewDeviceId(deviceId: string): void {
  if (typeof localStorage === 'undefined') return;
  localStorage.setItem(MOBILE_PREVIEW_DEVICE_KEY, deviceId);
}

export function getPreviewDevice(deviceId: string): MobileLandscapeDevice {
  return (
    MOBILE_LANDSCAPE_DEVICES.find((d) => d.id === deviceId) ??
    MOBILE_LANDSCAPE_DEVICES[0]
  );
}

export function getEmbedDeviceIdFromUrl(): string {
  if (typeof window === 'undefined') return DEFAULT_MOBILE_PREVIEW_DEVICE_ID;
  const fromUrl = new URLSearchParams(window.location.search).get(EMBED_DEVICE_PARAM);
  return fromUrl || getStoredPreviewDeviceId();
}

export function shouldStartMobilePreview(): boolean {
  return isMobileSimulatorEnabled() && import.meta.env.VITE_MOBILE_PREVIEW === 'true';
}

/** URL del iframe: mismo origen, viewport independiente */
export function buildEmbedPreviewUrl(deviceId: string): string {
  const url = new URL(window.location.href);
  url.searchParams.set(EMBED_QUERY_PARAM, '1');
  url.searchParams.set(EMBED_DEVICE_PARAM, deviceId);
  return url.pathname + url.search + url.hash;
}

export function ensureEmbedQueryOnUrl(): void {
  if (!isEmbedPreview()) return;
  const url = new URL(window.location.href);
  let changed = false;
  if (url.searchParams.get(EMBED_QUERY_PARAM) !== '1') {
    url.searchParams.set(EMBED_QUERY_PARAM, '1');
    changed = true;
  }
  const deviceId = getEmbedDeviceIdFromUrl();
  if (url.searchParams.get(EMBED_DEVICE_PARAM) !== deviceId) {
    url.searchParams.set(EMBED_DEVICE_PARAM, deviceId);
    changed = true;
  }
  if (changed) {
    window.history.replaceState(null, '', url.pathname + url.search + url.hash);
  }
}
