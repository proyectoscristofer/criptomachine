import { useTranslation } from 'react-i18next';
import { McmLogo } from '../branding/McmLogo';
import { gameUrl } from '../../config/siteUrls';
import {
  LEGAL_PRIVACY_PATH,
  LEGAL_TERMS_PATH,
  type LegalDocumentId,
} from '../../config/legalRoutes';
import { LegalLanguageSelector } from './LegalLanguageSelector';

interface LegalShellProps {
  children: React.ReactNode;
  activeDocument?: LegalDocumentId;
}

export function LegalShell({ children, activeDocument }: LegalShellProps) {
  const { t } = useTranslation();

  return (
    <div className="mcm-legal">
      <header className="mcm-legal-header">
        <a href={gameUrl()} className="mcm-legal-brand" aria-label={t('app.brand')}>
          <McmLogo size={32} className="rounded-lg border border-cyan-500/30" alt="" />
          <span>{t('app.brand')}</span>
        </a>
        <nav className="mcm-legal-nav" aria-label={t('legal.navAria')}>
          <a
            href={LEGAL_TERMS_PATH}
            className={activeDocument === 'terminos' ? 'is-active' : undefined}
            aria-current={activeDocument === 'terminos' ? 'page' : undefined}
          >
            {t('legal.termsShort')}
          </a>
          <a
            href={LEGAL_PRIVACY_PATH}
            className={activeDocument === 'privacidad' ? 'is-active' : undefined}
            aria-current={activeDocument === 'privacidad' ? 'page' : undefined}
          >
            {t('legal.privacyShort')}
          </a>
        </nav>
        <LegalLanguageSelector />
      </header>

      <main className="mcm-legal-main">{children}</main>

      <footer className="mcm-legal-footer">
        <a href={gameUrl()}>{t('legal.backToGame')}</a>
      </footer>
    </div>
  );
}
