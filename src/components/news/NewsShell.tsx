import { useTranslation } from 'react-i18next';
import { McmLogo } from '../branding/McmLogo';
import { landingUrl, gameUrl } from '../../config/siteUrls';
import { BulletinLanguageSelector } from './BulletinLanguageSelector';

interface NewsShellProps {
  children: React.ReactNode;
}

export function NewsShell({ children }: NewsShellProps) {
  const { t } = useTranslation();

  return (
    <div className="mcm-news mcm-bulletin">
      <header className="mcm-news-header mcm-bulletin-header">
        <div className="mcm-news-header-top">
          <a href={landingUrl()} className="mcm-news-brand" aria-label={t('news.brand')}>
            <McmLogo size={36} className="rounded-lg" alt="" />
            <span className="mcm-news-brand-wrap">
              <span className="mcm-news-brand-text">{t('news.brand')}</span>
              <span className="mcm-bulletin-tagline">{t('news.tagline')}</span>
            </span>
          </a>
          <div className="mcm-news-header-actions">
            <BulletinLanguageSelector />
            <a href={gameUrl()} className="mcm-bulletin-play-btn">
              {t('news.playGame')}
            </a>
          </div>
        </div>
      </header>

      <main className="mcm-news-main mcm-bulletin-main">{children}</main>

      <footer className="mcm-news-footer mcm-bulletin-footer">
        <p>{t('news.footer')}</p>
        <a href={landingUrl()}>{t('news.backToGame')}</a>
      </footer>
    </div>
  );
}

export function formatNewsDate(iso: string, locale: string): string {
  const date = new Date(iso);
  return date.toLocaleDateString(locale, {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

/** @deprecated Solo lo usa NFTS; el boletín no muestra sentimiento. */
export function NewsSentimentBadge({
  sentiment,
}: {
  sentiment: 'positive' | 'negative' | 'neutral';
}) {
  const { t } = useTranslation();
  return (
    <span className={`mcm-news-sentiment mcm-news-sentiment--${sentiment}`}>
      {t(`news.sentiment.${sentiment}`)}
    </span>
  );
}
