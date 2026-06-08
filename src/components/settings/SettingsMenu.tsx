import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { ModalPortal } from '../ui/ModalPortal';
import { FarmCardSizeToggle } from '../ui/FarmCardSizeToggle';
import { PerformanceModeToggle } from '../ui/PerformanceModeToggle';
import { AudioSettingsPanel } from './AudioSettingsPanel';
import { LanguageSettingsPanel } from './LanguageSettingsPanel';

import { ServerSettingsPanel } from './ServerSettingsPanel';

type SettingsTab = 'audio' | 'language' | 'graphics' | 'server';

const TABS: { id: SettingsTab; labelKey: string; icon: string }[] = [
  { id: 'audio', labelKey: 'settings.tabs.audio', icon: '🔊' },
  { id: 'language', labelKey: 'settings.tabs.language', icon: '🌐' },
  { id: 'server', labelKey: 'settings.tabs.server', icon: '🛰️' },
  { id: 'graphics', labelKey: 'settings.tabs.graphics', icon: '✨' },
];

function GearIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="w-5 h-5 sm:w-[1.35rem] sm:h-[1.35rem]"
      aria-hidden
    >
      <path d="M12 15.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Z" />
      <path d="M19.4 15a1.7 1.7 0 0 0 .34 1.87l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.7 1.7 0 0 0-1.87-.34 1.7 1.7 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.7 1.7 0 0 0-1-1.51 1.7 1.7 0 0 0-1.87.34l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.7 1.7 0 0 0 4.6 15a1.7 1.7 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.7 1.7 0 0 0 4.6 9a1.7 1.7 0 0 0-.34-1.87l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.7 1.7 0 0 0 9 4.6a1.7 1.7 0 0 0 1.51-1H10.5a2 2 0 1 1 4 0v.09A1.7 1.7 0 0 0 16 4.6a1.7 1.7 0 0 0 1.87-.34l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.7 1.7 0 0 0 19.4 9c.36.47.57 1.04.6 1.63V11a2 2 0 1 1 0 4h-.09c-.48.03-.95.24-1.31.6Z" />
    </svg>
  );
}

export const SettingsMenu: React.FC = () => {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<SettingsTab>('audio');

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl mcm-glass border border-white/10 flex items-center justify-center text-slate-300 hover:text-cyan-300 hover:border-cyan-500/40 transition-colors shrink-0"
        aria-label={t('settings.menuAria')}
        aria-expanded={open}
      >
        <GearIcon />
      </button>

      <ModalPortal>
        <AnimatePresence>
          {open && (
            <div className="mcm-modal-shell mcm-settings-modal-shell items-center justify-center p-3 sm:p-4">
              <motion.button
                type="button"
                aria-label={t('ui.common.close')}
                className="mcm-modal-overlay"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setOpen(false)}
              />
              <motion.div
                role="dialog"
                aria-modal="true"
                aria-label={t('settings.title')}
                initial={{ opacity: 0, scale: 0.96, y: 10 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.98, y: 6 }}
                transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                className="mcm-modal-panel mcm-settings-modal-panel relative w-full sm:max-w-md flex flex-col rounded-2xl border border-cyan-500/25 bg-[#0a0f1e]/98 shadow-[0_0_48px_rgba(34,211,238,0.12)]"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="shrink-0 flex items-center justify-between gap-3 px-4 sm:px-5 pt-4 pb-2">
                  <h2 className="font-display text-base font-bold text-white flex items-center gap-2 min-w-0">
                    <GearIcon />
                    <span className="truncate">{t('settings.title')}</span>
                  </h2>
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    className="w-8 h-8 shrink-0 rounded-lg border border-white/10 text-slate-400 hover:text-white hover:border-white/25 transition-colors"
                    aria-label={t('ui.common.close')}
                  >
                    ×
                  </button>
                </div>

                <div
                  className="shrink-0 flex rounded-xl bg-black/40 border border-white/10 p-1 gap-1 mx-4 sm:mx-5 mb-3"
                  role="tablist"
                >
                  {TABS.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      role="tab"
                      aria-selected={tab === item.id}
                      onClick={() => setTab(item.id)}
                      className={`flex-1 min-w-0 rounded-lg py-1.5 sm:py-2 px-1 text-center transition-colors ${
                        tab === item.id
                          ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30'
                          : 'text-slate-500 hover:text-slate-300 border border-transparent'
                      }`}
                    >
                      <span className="block text-sm leading-none mb-0.5" aria-hidden>
                        {item.icon}
                      </span>
                      <span className="block text-[9px] sm:text-[10px] font-semibold leading-tight truncate px-0.5">
                        {t(item.labelKey)}
                      </span>
                    </button>
                  ))}
                </div>

                <div className="mcm-modal-panel-scroll flex-1 min-h-0 px-4 sm:px-5 pb-4" role="tabpanel">
                  {tab === 'audio' && <AudioSettingsPanel />}
                  {tab === 'language' && <LanguageSettingsPanel compact />}
                  {tab === 'server' && (
                    <ServerSettingsPanel onChangeRequested={() => setOpen(false)} />
                  )}
                  {tab === 'graphics' && (
                    <div className="space-y-3">
                      <p className="text-[11px] text-slate-500">{t('settings.graphics.hint')}</p>
                      <PerformanceModeToggle />
                      <FarmCardSizeToggle />
                    </div>
                  )}
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      </ModalPortal>
    </>
  );
};
