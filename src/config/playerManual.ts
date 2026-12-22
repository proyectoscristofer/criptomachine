export type ManualLocale = 'es' | 'en' | 'pl' | 'ru';

/** Maps i18n language code to player-manual docs folder. */
export function resolveManualLocale(i18nLang: string): ManualLocale {
  if (i18nLang === 'es' || i18nLang === 'en' || i18nLang === 'pl' || i18nLang === 'ru') {
    return i18nLang;
  }
  return 'en';
}

/** Docs folder prefix relative to `docs/` (es uses root). */
export function getDocsPrefix(locale: ManualLocale): string {
  switch (locale) {
    case 'es':
      return '';
    case 'en':
      return 'en/';
    case 'pl':
      return 'pl/';
    case 'ru':
      return 'ru/';
  }
}

/** Rutas "open in browser": apuntan a la página del manual dentro del juego. */
export const MANUAL_EXTERNAL_URLS: Record<ManualLocale, string> = {
  es: '/game/manual',
  en: '/game/manual',
  pl: '/game/manual',
  ru: '/game/manual',
};
