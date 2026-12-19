import { useTranslation } from 'react-i18next';
import {
  NFTS_SITE_LOCALES,
  resolveNftsSiteLocale,
  setNftsSiteLocale,
  type NftsSiteLocale,
} from '../../config/nftsSiteLocale';

export function NftsLanguageSelector() {
  const { i18n, t } = useTranslation();
  const current = resolveNftsSiteLocale(i18n.language);

  const select = (locale: NftsSiteLocale) => {
    if (locale === current) return;
    setNftsSiteLocale(locale);
    void i18n.changeLanguage(locale);
  };

  return (
    <div className="mcm-nfts-lang" role="group" aria-label={t('nfts.languageAria')}>
      {NFTS_SITE_LOCALES.map((locale) => (
        <button
          key={locale}
          type="button"
          className={`mcm-nfts-lang-btn${current === locale ? ' is-active' : ''}`}
          aria-pressed={current === locale}
          onClick={() => select(locale)}
        >
          {t(`nfts.languages.${locale}`)}
        </button>
      ))}
    </div>
  );
}
