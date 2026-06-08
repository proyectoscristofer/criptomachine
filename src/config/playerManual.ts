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

/** Public GitBook URLs for "open in browser". */
export const MANUAL_EXTERNAL_URLS: Record<ManualLocale, string> = {
  es: 'https://criptomachine.gitbook.io/criptomachine-docs/',
  en: 'https://criptomachine.gitbook.io/criptomachine-docs/cripto-machine-manual-en',
  pl: 'https://criptomachine.gitbook.io/criptomachine-docs/',
  ru: 'https://criptomachine.gitbook.io/criptomachine-docs/',
};
