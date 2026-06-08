import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { useTranslation } from 'react-i18next';
import { ModalPortal } from '../ui/ModalPortal';
import {
  getDocsPrefix,
  MANUAL_EXTERNAL_URLS,
  resolveManualLocale,
} from '../../config/playerManual';
import {
  getFirstSectionPath,
  getManualChapters,
  getManualContent,
  resolveManualLink,
} from '../../utils/playerManualContent';

interface PlayerManualModalProps {
  open: boolean;
  onClose: () => void;
}

function BookIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="w-5 h-5"
      aria-hidden
    >
      <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
      <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2Z" />
    </svg>
  );
}

export const PlayerManualTrigger: React.FC<{ onClick: () => void }> = ({ onClick }) => {
  const { t } = useTranslation();

  return (
    <button
      type="button"
      onClick={onClick}
      className="mcm-manual-trigger flex flex-col items-center justify-center gap-0.5 shrink-0 self-center min-w-[2.25rem] text-slate-300 hover:text-cyan-300 transition-colors"
      aria-label={t('manual.openAria')}
    >
      <span className="mcm-manual-trigger-icon w-9 h-9 rounded-lg mcm-glass border border-white/10 flex items-center justify-center transition-[color,border-color] group-hover:border-cyan-500/40 [.mcm-manual-trigger:hover_&]:border-cyan-500/40 [.mcm-manual-trigger:hover_&]:text-cyan-300">
        <BookIcon />
      </span>
      <span className="text-[8px] leading-none uppercase tracking-wide text-slate-500">
        {t('manual.shortLabel')}
      </span>
    </button>
  );
};

export const PlayerManualModal: React.FC<PlayerManualModalProps> = ({ open, onClose }) => {
  const { t, i18n } = useTranslation();
  const locale = resolveManualLocale(i18n.language);
  const docsPrefix = getDocsPrefix(locale);
  const chapters = useMemo(() => getManualChapters(i18n.language), [i18n.language]);
  const [selectedPath, setSelectedPath] = useState<string>('');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const first = getFirstSectionPath(chapters);
    if (first) setSelectedPath(first);
    setSidebarOpen(false);
  }, [open, i18n.language, chapters]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  const content = useMemo(
    () => (selectedPath ? getManualContent(docsPrefix, selectedPath) : null),
    [docsPrefix, selectedPath]
  );

  const externalUrl = MANUAL_EXTERNAL_URLS[locale];

  const selectSection = useCallback((path: string) => {
    setSelectedPath(path);
    setSidebarOpen(false);
  }, []);

  const handleLinkClick = useCallback(
    (href: string) => {
      const resolved = resolveManualLink(selectedPath, href);
      if (resolved) {
        selectSection(resolved);
        return true;
      }
      return false;
    },
    [selectedPath, selectSection]
  );

  const flatSections = useMemo(
    () => chapters.flatMap((ch) => ch.sections.map((s) => ({ ...s, chapter: ch.title }))),
    [chapters]
  );

  return (
    <ModalPortal>
      <AnimatePresence>
        {open && (
          <div className="mcm-modal-shell mcm-manual-modal-shell">
            <motion.button
              type="button"
              aria-label={t('ui.common.close')}
              className="mcm-modal-overlay"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={onClose}
            />
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label={t('manual.title')}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
              transition={{ type: 'spring', stiffness: 380, damping: 32 }}
              className="mcm-modal-panel mcm-manual-modal-panel relative flex flex-col rounded-none sm:rounded-2xl border border-cyan-500/25 bg-[#0a0f1e]/98 shadow-[0_0_48px_rgba(34,211,238,0.12)]"
              onClick={(e) => e.stopPropagation()}
            >
              <header className="mcm-manual-header shrink-0 flex items-center gap-2 px-3 sm:px-4 py-3 border-b border-white/10">
                <button
                  type="button"
                  className="mcm-manual-sidebar-toggle lg:hidden w-8 h-8 shrink-0 rounded-lg border border-white/10 text-slate-400 hover:text-white hover:border-white/25 transition-colors"
                  aria-label={t('manual.contents')}
                  aria-expanded={sidebarOpen}
                  onClick={() => setSidebarOpen((v) => !v)}
                >
                  ☰
                </button>
                <h2 className="font-display text-sm sm:text-base font-bold text-white flex items-center gap-2 min-w-0 flex-1">
                  <BookIcon />
                  <span className="truncate">{t('manual.title')}</span>
                </h2>
                <a
                  href={externalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hidden sm:inline-flex shrink-0 items-center gap-1 rounded-lg border border-cyan-500/30 bg-cyan-500/10 px-2.5 py-1 text-[10px] font-semibold text-cyan-300 hover:bg-cyan-500/20 transition-colors"
                >
                  {t('manual.openInBrowser')}
                </a>
                <button
                  type="button"
                  onClick={onClose}
                  className="w-8 h-8 shrink-0 rounded-lg border border-white/10 text-slate-400 hover:text-white hover:border-white/25 transition-colors"
                  aria-label={t('ui.common.close')}
                >
                  ×
                </button>
              </header>

              <div className="mcm-manual-body flex flex-1 min-h-0">
                <aside
                  className={`mcm-manual-sidebar shrink-0 flex flex-col border-r border-white/10 bg-black/30 ${
                    sidebarOpen ? 'mcm-manual-sidebar--open' : ''
                  }`}
                >
                  <p className="mcm-manual-sidebar-label px-3 pt-3 pb-1 text-[10px] font-mono uppercase tracking-widest text-slate-500">
                    {t('manual.contents')}
                  </p>
                  <nav className="mcm-manual-sidebar-scroll flex-1 min-h-0 overflow-y-auto px-2 pb-3">
                    {chapters.map((chapter) => (
                      <div key={chapter.title} className="mb-2">
                        <p className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wide text-cyan-400/80">
                          {chapter.title}
                        </p>
                        <ul className="space-y-0.5">
                          {chapter.sections.map((section) => (
                            <li key={section.id}>
                              <button
                                type="button"
                                onClick={() => selectSection(section.path)}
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
                  </nav>
                </aside>

                <div className="mcm-manual-main flex flex-col flex-1 min-w-0 min-h-0">
                  <div className="mcm-manual-mobile-nav lg:hidden shrink-0 px-3 py-2 border-b border-white/10">
                    <label className="sr-only" htmlFor="mcm-manual-section-select">
                      {t('manual.selectChapter')}
                    </label>
                    <select
                      id="mcm-manual-section-select"
                      value={selectedPath}
                      onChange={(e) => selectSection(e.target.value)}
                      className="mcm-manual-select w-full rounded-lg border border-white/10 bg-black/40 px-2 py-1.5 text-xs text-slate-200"
                    >
                      {flatSections.map((section) => (
                        <option key={section.id} value={section.path}>
                          {section.chapter} — {section.title}
                        </option>
                      ))}
                    </select>
                    <a
                      href={externalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-2 inline-flex sm:hidden items-center text-[10px] font-semibold text-cyan-400 hover:text-cyan-300"
                    >
                      {t('manual.openInBrowser')} ↗
                    </a>
                  </div>

                  <div className="mcm-modal-panel-scroll mcm-manual-content-scroll flex-1 min-h-0 px-3 sm:px-5 py-4">
                    {content ? (
                      <article className="mcm-manual-prose">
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
                              <img
                                src={src}
                                alt={alt ?? ''}
                                loading="lazy"
                                className="mcm-manual-img"
                              />
                            ),
                          }}
                        >
                          {content}
                        </ReactMarkdown>
                      </article>
                    ) : (
                      <p className="text-sm text-slate-500">{t('manual.notFound')}</p>
                    )}
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </ModalPortal>
  );
};
