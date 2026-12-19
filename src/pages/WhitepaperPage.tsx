import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { LegalMarkdown } from '../components/legal/LegalMarkdown';
import { WhitepaperShell } from '../components/whitepaper/WhitepaperShell';
import { gameUrl } from '../config/siteUrls';
import { getWhitepaperMarkdown } from '../utils/whitepaperContent';

export function WhitepaperPage() {
  const { t, i18n } = useTranslation();
  const lang = i18n.resolvedLanguage || i18n.language;
  const doc = useMemo(() => getWhitepaperMarkdown(lang), [lang]);

  if (!doc) {
    return (
      <WhitepaperShell>
        <div className="mcm-legal-state">
          <h1>{t('whitepaper.notFound')}</h1>
          <a href={gameUrl()}>{t('whitepaper.backToGame')}</a>
        </div>
      </WhitepaperShell>
    );
  }

  return (
    <WhitepaperShell>
      {doc.isFallback && (
        <div className="mcm-legal-fallback" role="status">
          {t('whitepaper.fallbackNotice')}
        </div>
      )}
      <article className="mcm-legal-article mcm-manual-prose mcm-whitepaper-article">
        <LegalMarkdown content={doc.content} />
      </article>
    </WhitepaperShell>
  );
}
