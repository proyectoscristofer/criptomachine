/** Polkan News — медиа о криптовалютах (российское происхождение). */
import { mediaUrl, MEDIA_NEWS_PATH } from './siteUrls';

export const POLKAN_TODAY = {
  brand: 'Polkan News',
  tagline: 'Криптовалюты · Россия и мир',
  logoPath: '/news/polkan-logo.png',
  homePath: MEDIA_NEWS_PATH,
  rssUrl: 'https://www.bits.media/rss2/',
  sourceName: 'Bits.media',
  sourceSiteUrl: 'https://bits.media',
  defaultLocale: 'en',
} as const;

export function polkanHomeUrl(): string {
  return mediaUrl(POLKAN_TODAY.homePath);
}

export const NEWS_CATEGORIES = [
  'markets',
  'finance',
  'policy',
  'tech',
] as const;
