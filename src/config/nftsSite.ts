/** NFTS — GameFi & Web3 gaming media. */
import { mediaUrl, MEDIA_NEWS_PATH, MEDIA_NFTS_PATH } from './siteUrls';

export const NFTS_SITE = {
  brand: 'NFTS',
  tagline: 'GameFi · Web3 Gaming',
  homePath: MEDIA_NFTS_PATH,
  rssUrl: 'https://cryptogames.gg/category/crypto-games/news/feed/',
  sourceName: 'CryptoGames.gg',
  sourceSiteUrl: 'https://cryptogames.gg/category/crypto-games/news/',
  defaultLocale: 'en',
  polkanNewsPath: MEDIA_NEWS_PATH,
} as const;

export function nftsHomeUrl(): string {
  return mediaUrl(NFTS_SITE.homePath);
}

export function nftsPolkanNewsUrl(): string {
  return mediaUrl(NFTS_SITE.polkanNewsPath);
}

export const NFTS_NAV_SECTIONS = ['gamefi', 'p2e', 'collectibles'] as const;

export type NftsNavSection = (typeof NFTS_NAV_SECTIONS)[number];
