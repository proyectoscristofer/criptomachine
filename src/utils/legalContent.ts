import { LEGAL_DOCUMENTS, type LegalDocumentId } from '../config/legalRoutes';
import { type LegalLocale, resolveLegalLocale } from '../config/legalLocale';
import { preprocessMarkdown } from './playerManualContent';

const DOC_MODULES = import.meta.glob('../../docs/legal/**/*.md', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

const CONTENT_BY_KEY = new Map<string, string>();

for (const [globKey, raw] of Object.entries(DOC_MODULES)) {
  const rel = globKey.replace(/^\.\.\/\.\.\/docs\//, '').replace(/\.md$/, '');
  CONTENT_BY_KEY.set(rel, raw);
}

export interface LegalMarkdownResult {
  content: string;
  locale: LegalLocale;
  isFallback: boolean;
}

function legalMarkdownKey(documentId: LegalDocumentId, locale: LegalLocale): string {
  return `legal/${locale}/${LEGAL_DOCUMENTS[documentId].markdownBasename}`;
}

/** Convierte enlaces relativos del markdown fuente a rutas públicas. */
function preprocessLegalLinks(md: string): string {
  return md
    .replace(/\]\(\.\/politica-de-privacidad\.md\)/g, '](/legal/privacidad)')
    .replace(/\]\(\.\/terminos-y-condiciones\.md\)/g, '](/legal/terminos)')
    .replace(/\]\(politica-de-privacidad\.md\)/g, '](/legal/privacidad)')
    .replace(/\]\(terminos-y-condiciones\.md\)/g, '](/legal/terminos)');
}

export function getLegalMarkdown(
  documentId: LegalDocumentId,
  i18nLang: string
): LegalMarkdownResult | null {
  const locale = resolveLegalLocale(i18nLang);
  let raw = CONTENT_BY_KEY.get(legalMarkdownKey(documentId, locale));
  let isFallback = false;

  if (!raw && locale === 'es') {
    raw = CONTENT_BY_KEY.get(`legal/${LEGAL_DOCUMENTS[documentId].markdownBasename}`);
  }

  if (!raw && locale !== 'es') {
    raw =
      CONTENT_BY_KEY.get(legalMarkdownKey(documentId, 'es')) ??
      CONTENT_BY_KEY.get(`legal/${LEGAL_DOCUMENTS[documentId].markdownBasename}`);
    isFallback = Boolean(raw);
  }

  if (!raw) return null;

  return {
    content: preprocessLegalLinks(preprocessMarkdown(raw)),
    locale,
    isFallback,
  };
}
