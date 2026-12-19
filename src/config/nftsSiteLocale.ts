import { NFTS_SITE } from './nftsSite';

export type NftsSiteLocale = 'en' | 'ru';

export const NFTS_SITE_LOCALES: NftsSiteLocale[] = ['en', 'ru'];

const STORAGE_KEY = 'nfts-site-locale';

export function getNftsSiteLocale(): NftsSiteLocale {
  if (typeof localStorage === 'undefined') return NFTS_SITE.defaultLocale;
  const raw = localStorage.getItem(STORAGE_KEY);
  return raw === 'ru' ? 'ru' : 'en';
}

export function setNftsSiteLocale(locale: NftsSiteLocale): void {
  if (typeof localStorage === 'undefined') return;
  localStorage.setItem(STORAGE_KEY, locale);
}

export function resolveNftsSiteLocale(lang: string): NftsSiteLocale {
  return lang.startsWith('ru') ? 'ru' : 'en';
}
