import { useTranslation } from 'react-i18next';
import { McmLogo } from '../branding/McmLogo';
import { landingUrl, MEDIA_NEWS_PATH } from '../../config/siteUrls';
import { BulletinLanguageSelector } from '../news/BulletinLanguageSelector';
import { LandingPlayButton } from './LandingPlayButton';
import GradualBlur from '../effects/GradualBlur';

interface LandingShellProps {
  children: React.ReactNode;
}

export function LandingShell({ children }: LandingShellProps) {
  const { t } = useTranslation();

  return (
    <div className="mcm-landing">
      <header className="mcm-landing-header">
        <div className="mcm-landing-header-inner">
          <div className="mcm-landing-header-left">
            <LandingPlayButton />
          </div>

          <a href={landingUrl()} className="mcm-landing-brand" aria-label={t('landing.brand')}>
            <McmLogo size={36} className="rounded-lg mcm-landing-brand-logo" alt="" />
            <span className="mcm-landing-brand-text">{t('landing.brand')}</span>
          </a>

          <nav className="mcm-landing-nav" aria-label={t('landing.navAria')}>
            <a href="#creadores" className="mcm-landing-nav-link">
              {t('landing.navCreators')}
            </a>
            <a href="#noticias" className="mcm-landing-nav-link">
              {t('landing.navNews')}
            </a>
            <a href="#actualizaciones" className="mcm-landing-nav-link">
              {t('landing.navUpdates')}
            </a>
            <a href={MEDIA_NEWS_PATH} className="mcm-landing-nav-link mcm-landing-nav-link--muted">
              {t('landing.navBulletin')}
            </a>
            <BulletinLanguageSelector />
          </nav>
        </div>
      </header>

      {children}

      <footer className="mcm-landing-footer">
        <p>{t('landing.footer')}</p>
        <div className="mcm-landing-footer-links">
          <a href="#creadores">{t('landing.footerCreators')}</a>
          <a href={MEDIA_NEWS_PATH}>{t('landing.footerBulletin')}</a>
          <a href={landingUrl()}>{t('landing.footerHome')}</a>
        </div>
      </footer>

      <GradualBlur
        target="page"
        position="bottom"
        height="6rem"
        strength={2}
        divCount={5}
        curve="bezier"
        exponential
        opacity={1}
        zIndex={40}
        className="mcm-landing-page-blur"
      />
    </div>
  );
}
