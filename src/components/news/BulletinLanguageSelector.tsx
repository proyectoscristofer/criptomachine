import { useTranslation } from 'react-i18next';
import {
  BULLETIN_LOCALES,
  resolveBulletinLocale,
  setBulletinLocale,
  type BulletinLocale,
} from '../../config/gameBulletinLocale';

export function BulletinLanguageSelector() {
  const { i18n, t } = useTranslation();
  const current = resolveBulletinLocale(i18n.language);

  const select = (locale: BulletinLocale) => {
    if (locale === current) return;
    setBulletinLocale(locale);
    void i18n.changeLanguage(locale);
  };

  return (
    <div className="mcm-polkan-lang" role="group" aria-label={t('news.languageAria')}>
      {BULLETIN_LOCALES.map((locale) => (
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
