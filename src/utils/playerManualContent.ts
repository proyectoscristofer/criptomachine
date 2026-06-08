import { getDocsPrefix, resolveManualLocale, type ManualLocale } from '../config/playerManual';

export interface ManualSection {
  id: string;
  title: string;
  /** Path relative to locale docs root, e.g. `introduccion/bienvenida.md` */
  path: string;
}

export interface ManualChapter {
  title: string;
  sections: ManualSection[];
}

const DOC_MODULES = import.meta.glob('../../docs/**/*.md', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

const CONTENT_BY_KEY = new Map<string, string>();

for (const [globKey, raw] of Object.entries(DOC_MODULES)) {
  const rel = globKey.replace(/^\.\.\/\.\.\/docs\//, '').replace(/\.md$/, '');
  CONTENT_BY_KEY.set(rel, raw);
}

function isPlayerDocKey(key: string): boolean {
  const basename = key.split('/').pop() ?? '';
  return (
    basename !== 'GITBOOK_SETUP' &&
    basename !== 'LANGUAGES' &&
    basename !== 'README' &&
    basename !== 'SUMMARY'
  );
}

/** Strip GitBook hint blocks and other non-standard syntax. */
export function preprocessMarkdown(md: string): string {
  return md
    .replace(/\{%\s*hint[^%]*%\}[\s\S]*?\{%\s*endhint\s*%\}/gi, '')
    .replace(/\{%\s*embed[^%]*%\}/gi, '')
    .trim();
}

function summaryKey(docsPrefix: string): string {
  return docsPrefix ? `${docsPrefix.replace(/\/$/, '')}/SUMMARY` : 'SUMMARY';
}

export function getSummaryMarkdown(docsPrefix: string): string {
  return CONTENT_BY_KEY.get(summaryKey(docsPrefix)) ?? '';
}

export function parseSummary(summaryMd: string): ManualChapter[] {
  const chapters: ManualChapter[] = [];
  let current: ManualChapter | null = null;

  for (const line of summaryMd.split('\n')) {
    const chapterMatch = line.match(/^##\s+(.+)$/);
    if (chapterMatch) {
      current = { title: chapterMatch[1].trim(), sections: [] };
      chapters.push(current);
      continue;
    }
    const sectionMatch = line.match(/^\*\s+\[([^\]]+)\]\(([^)]+)\)/);
    if (sectionMatch && current) {
      const path = sectionMatch[2].trim();
      current.sections.push({
        id: path.replace(/\.md$/, '').replace(/\//g, '--'),
        title: sectionMatch[1].trim(),
        path,
      });
    }
  }

  return chapters;
}

export function getManualChapters(i18nLang: string): ManualChapter[] {
  const locale = resolveManualLocale(i18nLang);
  const docsPrefix = getDocsPrefix(locale);
  return parseSummary(getSummaryMarkdown(docsPrefix));
}

export function getManualContent(docsPrefix: string, sectionPath: string): string | null {
  const normalized = sectionPath.replace(/^\//, '');
  const key = docsPrefix + normalized.replace(/\.md$/, '');
  if (!isPlayerDocKey(key)) return null;
  const raw = CONTENT_BY_KEY.get(key);
  if (!raw) return null;
  return preprocessMarkdown(raw);
}

export function getFirstSectionPath(chapters: ManualChapter[]): string | null {
  for (const chapter of chapters) {
    if (chapter.sections.length > 0) return chapter.sections[0].path;
  }
  return null;
}

/** Resolve a relative markdown link against the current section path. */
export function resolveManualLink(fromSectionPath: string, href: string): string | null {
  if (!href || href.startsWith('#')) return null;
  if (/^https?:\/\//i.test(href)) return null;

  const hashIdx = href.indexOf('#');
  const pathPart = hashIdx >= 0 ? href.slice(0, hashIdx) : href;
  if (!pathPart.endsWith('.md')) return null;

  const fromDir = fromSectionPath.includes('/')
    ? fromSectionPath.slice(0, fromSectionPath.lastIndexOf('/'))
    : '';
  let target = pathPart;
  if (target.startsWith('./')) target = target.slice(2);

  const combined = fromDir ? `${fromDir}/${target}` : target;
  const segments = combined.split('/');
  const resolved: string[] = [];

  for (const seg of segments) {
    if (seg === '..') {
      resolved.pop();
    } else if (seg !== '.' && seg !== '') {
      resolved.push(seg);
    }
  }

  return resolved.join('/');
}

export function getManualLocale(i18nLang: string): ManualLocale {
  return resolveManualLocale(i18nLang);
}
