import { useTranslation } from 'react-i18next';
import { NFTS_SITE, NFTS_NAV_SECTIONS, nftsHomeUrl, nftsPolkanNewsUrl } from '../../config/nftsSite';
import { NftsLanguageSelector } from './NftsLanguageSelector';

interface NftsShellProps {
  children: React.ReactNode;
  updatedAt?: string | null;
  onRefresh?: () => void;
  refreshing?: boolean;
}

export function NftsShell({ children, updatedAt, onRefresh, refreshing }: NftsShellProps) {
  const { t, i18n } = useTranslation();

  return (
    <div className="mcm-news mcm-nfts">
      <div className="mcm-nfts-mesh" aria-hidden />
      <header className="mcm-nfts-header">
        <div className="mcm-nfts-header-top">
          <a href={nftsHomeUrl()} className="mcm-nfts-brand" aria-label={t('nfts.brand')}>
            <span className="mcm-nfts-logo" aria-hidden>
              NF
            </span>
            <span className="mcm-nfts-brand-wrap">
              <span className="mcm-nfts-brand-text">{t('nfts.brand')}</span>
              <span className="mcm-nfts-tagline">{t('nfts.tagline')}</span>
            </span>
          </a>
          <div className="mcm-nfts-header-actions">
            <NftsLanguageSelector />
            <a href={nftsPolkanNewsUrl()} className="mcm-nfts-cross-link">
              {t('nfts.polkanNews')}
            </a>
            {onRefresh && (
              <button
                type="button"
                className="mcm-nfts-refresh"
                onClick={onRefresh}
                disabled={refreshing}
              >
                {refreshing ? t('nfts.refreshing') : t('nfts.refresh')}
              </button>
            )}
          </div>
        </div>
        <nav className="mcm-nfts-nav" aria-label={t('nfts.navAria')}>
          <a href={nftsHomeUrl()} className="mcm-nfts-nav-link is-active">
            {t('nfts.sections.all')}
          </a>
          {NFTS_NAV_SECTIONS.map((section) => (
            <a key={section} href={`${nftsHomeUrl()}#${section}`} className="mcm-nfts-nav-link">
              {t(`nfts.sections.${section}`)}
            </a>
          ))}
          <a href={nftsPolkanNewsUrl()} className="mcm-nfts-nav-link mcm-nfts-nav-link--news">
            {t('nfts.polkanNews')}
          </a>
        </nav>
      </header>

      {updatedAt && (
        <p className="mcm-nfts-sync-meta">
          {t('nfts.sourceLine')}{' '}
          <a href={NFTS_SITE.sourceSiteUrl} target="_blank" rel="noopener noreferrer">
            {NFTS_SITE.sourceName}
          </a>
          {' · '}
          {t('nfts.syncedAt', {
            time: new Date(updatedAt).toLocaleString(i18n.language, {
              hour: '2-digit',
              minute: '2-digit',
              day: 'numeric',
              month: 'short',
            }),
          })}
        </p>
      )}

      <main className="mcm-nfts-main">{children}</main>

      <footer className="mcm-nfts-footer">
        <p>{t('nfts.footer')}</p>
        <div className="mcm-nfts-footer-links">
          <a href={nftsPolkanNewsUrl()}>{t('nfts.polkanNews')}</a>
          <a href={NFTS_SITE.sourceSiteUrl} target="_blank" rel="noopener noreferrer">
            {NFTS_SITE.sourceName}
          </a>
        </div>
      </footer>
    </div>
  );
}
