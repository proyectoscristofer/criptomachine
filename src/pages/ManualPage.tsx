import { useMemo, useState, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { McmLogo } from '../components/branding/McmLogo';
import { gameUrl } from '../config/siteUrls';
import { manualUrl } from '../config/manualRoute';
import { LegalLanguageSelector } from '../components/legal/LegalLanguageSelector';
import {
  getDocsPrefix,
  resolveManualLocale,
} from '../config/playerManual';
import {
  getFirstSectionPath,
  getManualChapters,
  getManualContent,
  resolveManualLink,
} from '../utils/playerManualContent';

/** Página del manual del jugador, accesible desde el juego en /game/manual. */
export function ManualPage() {
  const { t, i18n } = useTranslation();
  const locale = resolveManualLocale(i18n.language);
  const docsPrefix = getDocsPrefix(locale);
  const chapters = useMemo(() => getManualChapters(i18n.language), [i18n.language]);
  const [selectedPath, setSelectedPath] = useState<string>(() => {
    return getFirstSectionPath(chapters) ?? '';
  });

  const content = useMemo(
    () => (selectedPath ? getManualContent(docsPrefix, selectedPath) : null),
    [docsPrefix, selectedPath]
  );

  const flatSections = useMemo(
    () => chapters.flatMap((ch) => ch.sections.map((s) => ({ ...s, chapter: ch.title }))),
    [chapters]
  );

  const handleLinkClick = useCallback(
    (href: string): boolean => {
      const resolved = resolveManualLink(selectedPath, href);
      if (resolved) {
        setSelectedPath(resolved);
        return true;
      }
      return false;
    },
    [selectedPath]
  );

  return (
    <div className="mcm-legal mcm-manual">
      <header className="mcm-legal-header">
        <a href={gameUrl()} className="mcm-legal-brand" aria-label={t('app.brand')}>
          <McmLogo size={32} className="rounded-lg border border-cyan-500/30" alt="" />
          <span>{t('app.brand')}</span>
        </a>
        <nav className="mcm-legal-nav" aria-label={t('manual.navAria')}>
          <a href={manualUrl()} className="is-active" aria-current="page">
            {t('manual.title')}
          </a>
        </nav>
        <LegalLanguageSelector />
      </header>

      <div className="mcm-manual-page-layout">
        <aside className="mcm-manual-page-sidebar">
          {chapters.map((chapter) => (
            <div key={chapter.title} className="mb-3">
              <p className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wide text-cyan-400/80">
                {chapter.title}
              </p>
              <ul className="space-y-0.5">
                {chapter.sections.map((section) => (
                  <li key={section.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedPath(section.path)}
                      className={`mcm-manual-nav-item w-full text-left rounded-lg px-2 py-1.5 text-xs transition-colors ${
                        selectedPath === section.path
                          ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-500/30'
                          : 'text-slate-400 hover:text-slate-200 hover:bg-white/5 border border-transparent'
                      }`}
                    >
                      {section.title}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </aside>

        <main className="mcm-manual-page-main">
          <div className="mcm-legal-article mcm-manual-prose">
            {content ? (
              <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                components={{
                  a: ({ href, children }) => {
                    if (!href) return <span>{children}</span>;
                    const isExternal = /^https?:\/\//i.test(href);
                    if (isExternal) {
                      return (
                        <a href={href} target="_blank" rel="noopener noreferrer">
                          {children}
                        </a>
                      );
                    }
                    return (
                      <a
                        href={href}
                        onClick={(e) => {
                          e.preventDefault();
                          if (!handleLinkClick(href)) {
                            window.open(href, '_blank', 'noopener,noreferrer');
                          }
                        }}
                      >
                        {children}
                      </a>
                    );
                  },
                  img: ({ src, alt }) => (
                    <img src={src} alt={alt ?? ''} loading="lazy" className="mcm-manual-img" />
                  ),
                }}
              >
                {content}
              </ReactMarkdown>
            ) : (
              <p className="text-sm text-slate-500">{t('manual.notFound')}</p>
            )}
          </div>

          {/* Selector móvil de secciones */}
          <div className="mcm-manual-page-select mcm-legal-article">
            <label className="sr-only" htmlFor="mcm-manual-page-section">
              {t('manual.selectChapter')}
            </label>
            <select
              id="mcm-manual-page-section"
              value={selectedPath}
              onChange={(e) => setSelectedPath(e.target.value)}
              className="mcm-manual-select w-full rounded-lg border border-white/10 bg-black/40 px-2 py-1.5 text-xs text-slate-200"
            >
              {flatSections.map((section) => (
                <option key={section.id} value={section.path}>
                  {section.chapter} — {section.title}
                </option>
              ))}
            </select>
          </div>
        </main>
      </div>

      <footer className="mcm-legal-footer">
        <a href={gameUrl()}>{t('manual.backToGame')}</a>
      </footer>
    </div>
  );
}