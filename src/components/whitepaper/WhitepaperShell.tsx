import { useTranslation } from 'react-i18next';
import { McmLogo } from '../branding/McmLogo';
import { gameUrl } from '../../config/siteUrls';
import { whitepaperUrl } from '../../config/whitepaperRoute';
import { LegalLanguageSelector } from '../legal/LegalLanguageSelector';

interface WhitepaperShellProps {
  children: React.ReactNode;
}

export function WhitepaperShell({ children }: WhitepaperShellProps) {
  const { t } = useTranslation();

  return (
    <div className="mcm-legal mcm-whitepaper">
      <header className="mcm-legal-header">
        <a href={gameUrl()} className="mcm-legal-brand" aria-label={t('app.brand')}>
          <McmLogo size={32} className="rounded-lg border border-cyan-500/30" alt="" />
          <span>{t('app.brand')}</span>
        </a>
        <nav className="mcm-legal-nav" aria-label={t('whitepaper.navAria')}>
          <a href={whitepaperUrl()} className="is-active" aria-current="page">
            {t('whitepaper.navTitle')}
          </a>
        </nav>
        <LegalLanguageSelector />
      </header>

      <main className="mcm-legal-main">{children}</main>

      <footer className="mcm-legal-footer">
        <a href={gameUrl()}>{t('whitepaper.backToGame')}</a>
      </footer>
    </div>
  );
}
