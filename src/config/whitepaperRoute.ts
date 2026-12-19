/** Ruta pública del whitepaper dentro de la app del juego. */

export const WHITEPAPER_PATH = '/game/whitepaper';

export function isWhitepaperRoute(pathname: string): boolean {
  const normalized = pathname.replace(/\/$/, '');
  return normalized === WHITEPAPER_PATH;
}

export function whitepaperUrl(): string {
  return WHITEPAPER_PATH;
}
