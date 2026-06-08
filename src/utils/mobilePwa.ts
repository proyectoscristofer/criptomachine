import { isEmbedPreview, isPreviewShellOpen } from '../config/mobilePreview';

/** Omite la puerta PWA en desarrollo o con VITE_PWA_GATE_BYPASS=true */
export function isPwaGateBypassed(): boolean {
  if (import.meta.env.VITE_PWA_GATE_BYPASS === 'true') return true;
  if (import.meta.env.DEV) return true;
  if (isEmbedPreview()) return true;
  if (isPreviewShellOpen()) return true;
  return false;
}

/** PC y navegador de escritorio (false si VITE_MOBILE_ONLY=true) */
export function allowsDesktopPlay(): boolean {
  return import.meta.env.VITE_MOBILE_ONLY !== 'true';
}

export function isDesktopPlaySession(): boolean {
  return allowsDesktopPlay() && !isMobileDevice();
}

export function isMobileDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent;
  const mobileUa =
    /Android|iPhone|iPad|iPod|webOS|BlackBerry|IEMobile|Opera Mini|Mobile/i.test(ua);
  const coarse = window.matchMedia('(pointer: coarse)').matches;
  const narrow = window.matchMedia('(max-width: 1024px)').matches;
  return mobileUa || (coarse && narrow);
}

/** App abierta desde icono instalado (no pestaña del navegador) */
export function isInstalledPwa(): boolean {
  const iosStandalone =
    (navigator as Navigator & { standalone?: boolean }).standalone === true;
  return (
    iosStandalone ||
    window.matchMedia('(display-mode: standalone)').matches ||
    window.matchMedia('(display-mode: fullscreen)').matches
  );
}

export function canPlayGame(): boolean {
  if (isPwaGateBypassed()) return true;
  if (isDesktopPlaySession()) return true;
  return isMobileDevice() && isInstalledPwa();
}

export function isPortraitOrientation(): boolean {
  if (window.screen?.orientation?.type) {
    return window.screen.orientation.type.startsWith('portrait');
  }
  return window.matchMedia('(orientation: portrait)').matches;
}

export async function lockLandscapeOrientation(): Promise<void> {
  try {
    await window.screen.orientation?.lock?.('landscape');
  } catch {
    /* No disponible en todos los navegadores */
  }
}

export async function enterFullscreen(): Promise<void> {
  const el = document.documentElement;
  if (document.fullscreenElement) return;
  try {
    await el.requestFullscreen?.();
  } catch {
    /* Safari iOS usa display fullscreen del manifest */
  }
}
