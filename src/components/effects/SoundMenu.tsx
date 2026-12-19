import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { ModalPortal } from '../ui/ModalPortal';
import { AudioSettingsPanel } from '../settings/AudioSettingsPanel';
import { useSound } from '../../context/SoundContext';

/** @deprecated Use SettingsMenu in the dashboard header */
export const SoundMenu: React.FC = () => {
  const { t } = useTranslation();
  const { muted } = useSound();
  const [open, setOpen] = useState(false);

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
        className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl mcm-glass border border-white/10 flex items-center justify-center text-lg hover:border-cyan-500/40 transition-colors shrink-0"
        aria-label={t('audio.menuAria')}
        aria-expanded={open}
      >
        {muted ? '🔇' : '🔊'}
      </button>

      <ModalPortal>
        <AnimatePresence>
          {open && (
            <div className="mcm-sound-menu-shell fixed inset-0 z-[200] flex items-center justify-center p-4 sm:p-6">
              <motion.button
                type="button"
                aria-label={t('ui.common.close')}
                className="absolute inset-0 bg-black/65 backdrop-blur-sm"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setOpen(false)}
              />
              <motion.div
                role="dialog"
                aria-label={t('audio.settingsAria')}
                initial={{ opacity: 0, scale: 0.92, y: 12 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 8 }}
                transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                className="relative w-full max-w-sm rounded-2xl border border-cyan-500/25 bg-[#0a0f1e]/98 shadow-[0_0_48px_rgba(34,211,238,0.12)] p-5 space-y-4"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center justify-between gap-3">
                  <h2 className="font-display text-base font-bold text-white">{t('audio.title')}</h2>
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    className="w-8 h-8 rounded-lg border border-white/10 text-slate-400 hover:text-white hover:border-white/25 transition-colors"
                    aria-label={t('ui.common.close')}
                  >
                    ×
                  </button>
                </div>

                <AudioSettingsPanel />
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      </ModalPortal>
    </>
  );
};
