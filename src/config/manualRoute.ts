/** Ruta pública del manual dentro de la app del juego. */

export const MANUAL_PATH = '/game/manual';

export function isManualRoute(pathname: string): boolean {
  const normalized = pathname.replace(/\/$/, '');
  return normalized === MANUAL_PATH;
}

export function manualUrl(): string {
  return MANUAL_PATH;
}