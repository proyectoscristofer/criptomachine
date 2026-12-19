import { resolveLegalLocale, type LegalLocale } from '../config/legalLocale';
import { preprocessMarkdown } from './playerManualContent';

export type WhitepaperLocale = LegalLocale | 'en';

function resolveWhitepaperLocale(i18nLang: string): WhitepaperLocale {
  if (i18nLang.startsWith('en')) return 'en';
  return resolveLegalLocale(i18nLang);
}

const WHITEPAPER_MODULES = import.meta.glob('../../docs/whitepaper/**/*.md', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

const CONTENT_BY_KEY = new Map<string, string>();

for (const [globKey, raw] of Object.entries(WHITEPAPER_MODULES)) {
  const rel = globKey.replace(/^\.\.\/\.\.\/docs\//, '').replace(/\.md$/, '');
  CONTENT_BY_KEY.set(rel, raw);
}

export interface WhitepaperMarkdownResult {
  content: string;
  locale: WhitepaperLocale;
  isFallback: boolean;
}

function whitepaperKey(locale: WhitepaperLocale): string {
  return `whitepaper/${locale}/whitepaper`;
}

export function getWhitepaperMarkdown(i18nLang: string): WhitepaperMarkdownResult | null {
  const locale = resolveWhitepaperLocale(i18nLang);
  let raw = CONTENT_BY_KEY.get(whitepaperKey(locale));
  let isFallback = false;

  if (!raw && locale !== 'es') {
    raw =
      CONTENT_BY_KEY.get(whitepaperKey('en')) ??
      CONTENT_BY_KEY.get(whitepaperKey('es'));
    isFallback = Boolean(raw);
  }

  if (!raw) return null;

  return {
    content: preprocessMarkdown(raw),
    locale,
    isFallback,
  };
}
