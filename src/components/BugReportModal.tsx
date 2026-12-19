import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { Button } from './Button';
import { ModalPortal } from './ui/ModalPortal';
import { cloudFunctionsService } from '../services/cloudFunctionsService';

interface BugReportModalProps {
  open: boolean;
  onClose: () => void;
}

const MIN_LENGTH = 10;
const MAX_LENGTH = 2000;

export const BugReportModal: React.FC<BugReportModalProps> = ({ open, onClose }) => {
  const { t, i18n } = useTranslation();
  const [description, setDescription] = useState('');
  const [telegram, setTelegram] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    if (!open) return;
    setDescription('');
    setTelegram('');
    setError(null);
    setSuccess(false);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
    };
  }, [open]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmed = description.trim();
    if (trimmed.length < MIN_LENGTH) {
      setError(t('auth.bugReport.errors.tooShort', { min: MIN_LENGTH }));
      return;
    }
    if (trimmed.length > MAX_LENGTH) {
      setError(t('auth.bugReport.errors.tooLong', { max: MAX_LENGTH }));
      return;
    }

    setLoading(true);
    try {
      const result = await cloudFunctionsService.submitBugReport({
        description: trimmed,
        telegram: telegram.trim() || undefined,
        locale: i18n.language,
        page: 'login',
        userAgent: typeof navigator !== 'undefined' ? navigator.userAgent.slice(0, 512) : '',
      });

      if (!result.success) {
        setError(result.error ?? result.message ?? t('auth.bugReport.errors.submitFailed'));
        return;
      }

      setSuccess(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : t('auth.bugReport.errors.submitFailed'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <ModalPortal>
      <div className="mcm-modal-shell items-center justify-center p-4 z-[300]">
        <button
          type="button"
          className="mcm-modal-overlay bg-[#030712]/85"
          aria-label={t('auth.bugReport.close')}
          onClick={onClose}
        />
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="bug-report-title"
          initial={{ opacity: 0, scale: 0.96, y: 8 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          className="relative w-full max-w-lg mcm-glass rounded-2xl border border-amber-500/25 shadow-[0_0_32px_rgba(245,158,11,0.12)]"
        >
          <div className="px-5 sm:px-6 pt-5 pb-4 border-b border-white/5">
            <p className="text-[10px] uppercase tracking-[0.2em] text-amber-400/90 font-semibold mb-1">
              {t('auth.bugReport.badge')}
            </p>
            <h2 id="bug-report-title" className="font-display text-lg font-bold text-white">
              {t('auth.bugReport.title')}
            </h2>
            <p className="text-slate-400 text-sm mt-1 leading-relaxed">{t('auth.bugReport.subtitle')}</p>
          </div>

          {success ? (
            <div className="px-5 sm:px-6 py-6 space-y-4">
              <p className="text-emerald-300 text-sm leading-relaxed">{t('auth.bugReport.success')}</p>
              <Button fullWidth variant="primary" onClick={onClose}>
                {t('auth.bugReport.close')}
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="px-5 sm:px-6 py-5 space-y-4">
              <label className="block">
                <span className="text-xs text-slate-500 uppercase tracking-wider">
                  {t('auth.bugReport.description')}
                </span>
                <textarea
                  required
                  rows={5}
                  maxLength={MAX_LENGTH}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder={t('auth.bugReport.descriptionPlaceholder')}
                  className="mt-1.5 w-full rounded-xl bg-slate-900/80 border border-white/10 px-4 py-3 text-white text-sm focus:border-amber-500/40 focus:outline-none resize-y min-h-[120px]"
                  disabled={loading}
                />
                <span className="text-[10px] text-slate-600 mt-1 block">
                  {t('auth.bugReport.charCount', {
                    current: description.trim().length,
                    min: MIN_LENGTH,
                    max: MAX_LENGTH,
                  })}
                </span>
              </label>

              <label className="block">
                <span className="text-xs text-slate-500 uppercase tracking-wider">
                  {t('auth.bugReport.telegram')}
                </span>
                <input
                  type="text"
                  autoComplete="off"
                  value={telegram}
                  onChange={(e) => setTelegram(e.target.value)}
                  placeholder={t('auth.bugReport.telegramPlaceholder')}
                  className="mt-1.5 w-full rounded-xl bg-slate-900/80 border border-white/10 px-4 py-2.5 text-white text-sm focus:border-amber-500/40 focus:outline-none"
                  disabled={loading}
                  maxLength={64}
                />
              </label>

              {error && (
                <p
                  role="alert"
                  className="text-red-300 text-xs rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2"
                >
                  {error}
                </p>
              )}

              <div className="flex flex-col-reverse sm:flex-row gap-2 pt-1">
                <Button type="button" variant="ghost" fullWidth disabled={loading} onClick={onClose}>
                  {t('auth.bugReport.cancel')}
                </Button>
                <Button type="submit" variant="primary" fullWidth loading={loading}>
                  {t('auth.bugReport.submit')}
                </Button>
              </div>
            </form>
          )}
        </motion.div>
      </div>
    </ModalPortal>
  );
};
