import { POLKAN_TODAY } from './polkanToday';

export type PolkanNewsLocale = 'en' | 'ru';

export const POLKAN_NEWS_LOCALES: PolkanNewsLocale[] = ['en', 'ru'];

const STORAGE_KEY = 'polkan-news-locale';

export function getPolkanNewsLocale(): PolkanNewsLocale {
  if (typeof localStorage === 'undefined') return POLKAN_TODAY.defaultLocale;
  const raw = localStorage.getItem(STORAGE_KEY);
  return raw === 'en' ? 'en' : 'ru';
}

export function setPolkanNewsLocale(locale: PolkanNewsLocale): void {
  if (typeof localStorage === 'undefined') return;
  localStorage.setItem(STORAGE_KEY, locale);
}

export function resolvePolkanNewsLocale(lang: string): PolkanNewsLocale {
  return lang.startsWith('en') ? 'en' : 'ru';
}
