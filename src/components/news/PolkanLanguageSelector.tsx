import { useTranslation } from 'react-i18next';
import {
  POLKAN_NEWS_LOCALES,
  resolvePolkanNewsLocale,
  setPolkanNewsLocale,
  type PolkanNewsLocale,
} from '../../config/polkanNewsLocale';

export function PolkanLanguageSelector() {
  const { i18n, t } = useTranslation();
  const current = resolvePolkanNewsLocale(i18n.language);

  const select = (locale: PolkanNewsLocale) => {
    if (locale === current) return;
    setPolkanNewsLocale(locale);
    void i18n.changeLanguage(locale);
  };

  return (
    <div className="mcm-polkan-lang" role="group" aria-label={t('news.languageAria')}>
      {POLKAN_NEWS_LOCALES.map((locale) => (
        <button
          key={locale}
          type="button"
          className={`mcm-polkan-lang-btn${current === locale ? ' is-active' : ''}`}
          aria-pressed={current === locale}
          onClick={() => select(locale)}
        >
          {t(`news.languages.${locale}`)}
        </button>
      ))}
    </div>
  );
}
