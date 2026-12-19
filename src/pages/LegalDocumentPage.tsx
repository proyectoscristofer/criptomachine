import { useEffect, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { LegalMarkdown } from '../components/legal/LegalMarkdown';
import { LegalShell } from '../components/legal/LegalShell';
import { type LegalDocumentId } from '../config/legalRoutes';
import { gameUrl } from '../config/siteUrls';
import { getLegalMarkdown } from '../utils/legalContent';
import { scrollToLegalHash } from '../utils/legalScroll';

interface LegalDocumentPageProps {
  documentId: LegalDocumentId;
}

export function LegalDocumentPage({ documentId }: LegalDocumentPageProps) {
  const { t, i18n } = useTranslation();
  const lang = i18n.resolvedLanguage || i18n.language;
  const legalDoc = useMemo(() => getLegalMarkdown(documentId, lang), [documentId, lang]);

  useEffect(() => {
    if (!legalDoc || !window.location.hash) return;
    requestAnimationFrame(() => {
      scrollToLegalHash(window.location.hash, 'auto');
    });
  }, [legalDoc, documentId, lang]);

  if (!legalDoc) {
    return (
      <LegalShell activeDocument={documentId}>
        <div className="mcm-legal-state">
          <h1>{t('legal.notFound')}</h1>
          <a href={gameUrl()}>{t('legal.backToGame')}</a>
        </div>
      </LegalShell>
    );
  }

  return (
    <LegalShell activeDocument={documentId}>
      {legalDoc.isFallback && (
        <div className="mcm-legal-fallback" role="status">
          {t('legal.fallbackNotice')}
        </div>
      )}
      <article className="mcm-legal-article mcm-manual-prose">
        <LegalMarkdown content={legalDoc.content} />
      </article>
    </LegalShell>
  );
}
