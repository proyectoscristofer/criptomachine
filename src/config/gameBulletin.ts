import { mediaUrl, MEDIA_NEWS_PATH } from './siteUrls';

/** Boletín informativo de Cripto Machine — actualizaciones y avances del juego. */
export const GAME_BULLETIN = {
  homePath: MEDIA_NEWS_PATH,
  defaultLocale: 'es',
} as const;

export function bulletinHomeUrl(): string {
  return mediaUrl(GAME_BULLETIN.homePath);
}
