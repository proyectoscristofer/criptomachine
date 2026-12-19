import { useTranslation } from 'react-i18next';
import {
  getSavedLanguage,
  setLanguage,
  SUPPORTED_LANGUAGES,
  type AppLanguage,
} from '../../i18n/language';

function resolveActiveLanguage(lang: string): AppLanguage {
  const saved = getSavedLanguage();
  if (saved) return saved;
  if (lang.startsWith('zh')) return 'zh';
  if (lang.startsWith('ru')) return 'ru';
  if (lang.startsWith('pl')) return 'pl';
  return 'es';
}

export function LegalLanguageSelector() {
  const { i18n, t } = useTranslation();
  const current = resolveActiveLanguage(i18n.resolvedLanguage || i18n.language);

  const select = (code: AppLanguage) => {
    if (code === current) return;
    setLanguage(code);
    void i18n.changeLanguage(code);
  };

  return (
    <div className="mcm-legal-lang" role="group" aria-label={t('legal.languageAria')}>
      {SUPPORTED_LANGUAGES.map((opt) => (
        <button
          key={opt.code}
          type="button"
          className={`mcm-legal-lang-btn${current === opt.code ? ' is-active' : ''}`}
          aria-pressed={current === opt.code}
          aria-label={opt.label}
          title={opt.label}
          onClick={() => select(opt.code)}
        >
          <img src={opt.flagSrc} alt="" draggable={false} />
        </button>
      ))}
    </div>
  );
}
