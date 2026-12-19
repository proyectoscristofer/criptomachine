import { GAME_BULLETIN } from './gameBulletin';

export type BulletinLocale = 'en' | 'es' | 'ru';

export const BULLETIN_LOCALES: BulletinLocale[] = ['en', 'es', 'ru'];

const STORAGE_KEY = 'mcm-bulletin-locale';

export function resolveBulletinLocale(lang: string): BulletinLocale {
  if (lang.startsWith('es')) return 'es';
  if (lang.startsWith('ru')) return 'ru';
  return 'en';
}

export function getBulletinLocale(): BulletinLocale | null {
  if (typeof localStorage === 'undefined') return null;
  const raw = localStorage.getItem(STORAGE_KEY);
  if (raw === 'en' || raw === 'es' || raw === 'ru') return raw;
  return null;
}

export function setBulletinLocale(locale: BulletinLocale): void {
  if (typeof localStorage === 'undefined') return;
  localStorage.setItem(STORAGE_KEY, locale);
}

export function getInitialBulletinLocale(fallbackLang: string): BulletinLocale {
  return getBulletinLocale() ?? resolveBulletinLocale(fallbackLang || GAME_BULLETIN.defaultLocale);
}
