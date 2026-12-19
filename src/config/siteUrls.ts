/** URLs públicas del juego y del sitio de medios (Polkan News / NFTS). */

export const IS_MEDIA_APP = import.meta.env.VITE_APP_TARGET === 'media';
export const IS_GAME_APP = !IS_MEDIA_APP;

/** Landing principal del dominio (criptomachine.com). */
export const LANDING_PATH = '/';
/** App del juego (PWA, login, granja). */
export const GAME_APP_PATH = '/game';
export const MEDIA_NEWS_PATH = '/news';
export const MEDIA_NFTS_PATH = '/nfts';

export function isGameAppRoute(pathname: string): boolean {
  return pathname === GAME_APP_PATH || pathname.startsWith(`${GAME_APP_PATH}/`);
}

export function isLandingRoute(pathname: string): boolean {
  return pathname === LANDING_PATH || pathname === '';
}

const DEFAULT_GAME_SITE_URL = 'https://criptomachine.com';
const DEFAULT_MEDIA_SITE_URL = 'https://polkan.news';

/** Orígenes de Firebase/preview que no deben usarse en enlaces públicos compartidos. */
const NON_PUBLIC_GAME_ORIGINS = [
  'studio-504420323-4ac72.web.app',
  'studio-504420323-4ac72.firebaseapp.com',
  'localhost',
  '127.0.0.1',
];

function trimSlash(url: string): string {
  return url.replace(/\/+$/, '');
}

function isNonPublicGameOrigin(origin: string): boolean {
  try {
    const host = new URL(origin).hostname.toLowerCase();
    return NON_PUBLIC_GAME_ORIGINS.some(
      (blocked) => host === blocked || host.endsWith(`.${blocked}`)
    );
  } catch {
    return true;
  }
}

/** URL canónica para compartir (referidos, enlaces externos). Siempre criptomachine.com salvo override explícito. */
export const CREATORS_PROGRAM_EMAIL = 'creators@criptomachine.com';

export function getPublicGameSiteUrl(): string {
  const fromEnv = import.meta.env.VITE_GAME_SITE_URL as string | undefined;
  if (fromEnv?.trim()) return trimSlash(fromEnv.trim());
  return DEFAULT_GAME_SITE_URL;
}

export function getGameSiteUrl(): string {
  const fromEnv = import.meta.env.VITE_GAME_SITE_URL as string | undefined;
  if (fromEnv?.trim()) return trimSlash(fromEnv.trim());
  if (IS_GAME_APP && typeof window !== 'undefined') {
    const origin = trimSlash(window.location.origin);
    if (!isNonPublicGameOrigin(origin)) {
      return origin;
    }
  }
  return DEFAULT_GAME_SITE_URL;
}

export function getMediaSiteUrl(): string {
  const fromEnv = import.meta.env.VITE_MEDIA_SITE_URL as string | undefined;
  if (fromEnv?.trim()) return trimSlash(fromEnv.trim());
  if (IS_MEDIA_APP && typeof window !== 'undefined') {
    return trimSlash(window.location.origin);
  }
  return DEFAULT_MEDIA_SITE_URL;
}

/** Enlace al sitio de medios (absoluto desde el juego, relativo en el build media). */
export function mediaUrl(path: string): string {
  const normalized = path.startsWith('/') ? path : `/${path}`;
  if (IS_MEDIA_APP) return normalized;
  // Noticias del juego viven en /news del mismo dominio del juego.
  if (normalized === MEDIA_NEWS_PATH || normalized.startsWith(`${MEDIA_NEWS_PATH}/`)) {
    return normalized;
  }
  return `${getMediaSiteUrl()}${normalized}`;
}

/** Enlace al juego (absoluto desde medios, relativo en el build game). */
export function gameUrl(path = GAME_APP_PATH): string {
  const normalized = path.startsWith('/') ? path : `/${path}`;
  if (IS_GAME_APP) return normalized;
  return `${getGameSiteUrl()}${normalized}`;
}

/** URL de la landing pública. */
export function landingUrl(path = LANDING_PATH): string {
  const normalized = path.startsWith('/') ? path : `/${path}`;
  if (IS_GAME_APP) return normalized;
  return `${getGameSiteUrl()}${normalized}`;
}
