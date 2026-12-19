import type { AppLanguage } from '../i18n/language';

export type LegalLocale = AppLanguage;

export function resolveLegalLocale(i18nLang: string): LegalLocale {
  if (i18nLang.startsWith('zh')) return 'zh';
  if (i18nLang.startsWith('ru')) return 'ru';
  if (i18nLang.startsWith('pl')) return 'pl';
  return 'es';
}
