import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { Button } from '../Button';
import { ModalPortal } from '../ui/ModalPortal';
import { useAuth } from '../../context/AuthContext';
import { markTutorialCompleted } from '../../services/userProfileService';
import { TutorialSpotlight } from './TutorialSpotlight';
import { farmTutorialIcon } from '../icons/FanCoolerIcon';

const TUTORIAL_STEPS = [
  { id: 'bank', icon: '💰', target: 'tab-bank' },
  { id: 'shop', icon: '🛒', target: 'tab-shop' },
  { id: 'farm', icon: farmTutorialIcon, target: 'tab-farm' },
  { id: 'fusion', icon: '⚡', target: 'tab-fusion' },
  { id: 'marketplace', icon: '🏪', target: 'tab-marketplace' },
] as const;

interface GameTutorialModalProps {
  open: boolean;
  nickname?: string;
  onTabHint?: (tab: string) => void;
}

export const GameTutorialModal: React.FC<GameTutorialModalProps> = ({
  open,
  nickname,
  onTabHint,
}) => {
  const { t } = useTranslation();
  const { currentUser } = useAuth();
  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(false);

  const current = TUTORIAL_STEPS[step];
  const isLast = step === TUTORIAL_STEPS.length - 1;

  useEffect(() => {
    if (!open) return;
    onTabHint?.(t(`onboarding.tutorial.steps.${current.id}.tab`));
  }, [open, step, current.id, onTabHint, t]);

  if (!open) return null;

  const finish = async () => {
    setLoading(true);
    try {
      await markTutorialCompleted(currentUser?.uid);
    } finally {
      setLoading(false);
    }
  };

  const handleNext = () => {
    if (isLast) {
      void finish();
    } else {
      setStep((s) => s + 1);
    }
  };

  const handleSkip = () => {
    void finish();
  };

  const stepKey = (field: 'title' | 'body') =>
    `onboarding.tutorial.steps.${current.id}.${field}` as const;

  return (
    <ModalPortal>
      <TutorialSpotlight targetId={current.target} active={open} />

      <div className="mcm-tutorial-shell fixed inset-0 z-[280] flex flex-col justify-end p-4 sm:p-6 pointer-events-none">
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="tutorial-title"
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          className="mcm-tutorial-panel mcm-modal-panel relative w-full max-w-lg mx-auto mcm-glass rounded-2xl border border-purple-500/30 p-5 sm:p-6 shadow-[0_0_40px_rgba(168,85,247,0.2)] pointer-events-auto"
        >
          <div className="flex items-center justify-between gap-2 mb-4">
            <p className="text-[10px] uppercase tracking-wider text-purple-400/90 font-semibold">
              {t('onboarding.tutorial.progress', {
                current: step + 1,
                total: TUTORIAL_STEPS.length,
              })}
            </p>
            <button
              type="button"
              onClick={handleSkip}
              disabled={loading}
              className="text-[10px] text-slate-500 hover:text-slate-300 uppercase tracking-wider"
            >
              {t('onboarding.tutorial.skip')}
            </button>
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={step}
              initial={{ opacity: 0, x: 12 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -12 }}
              transition={{ duration: 0.2 }}
            >
              <div className="text-5xl mb-3" aria-hidden>
                {current.icon}
              </div>
              <h2 id="tutorial-title" className="font-display text-xl font-bold text-white mb-2">
                {nickname ? t('onboarding.tutorial.greeting', { name: nickname }) : ''}
                {t(stepKey('title'))}
              </h2>
              <p className="text-slate-400 text-sm leading-relaxed mb-5">{t(stepKey('body'))}</p>
            </motion.div>
          </AnimatePresence>

          <div className="flex justify-center gap-1.5 mb-5">
            {TUTORIAL_STEPS.map((_, i) => (
              <span
                key={i}
                className={`h-1.5 rounded-full transition-all ${
                  i === step ? 'w-6 bg-purple-400' : 'w-1.5 bg-slate-600'
                }`}
                aria-hidden
              />
            ))}
          </div>

          <div className="flex gap-2">
            {step > 0 && (
              <Button
                variant="ghost"
                fullWidth
                disabled={loading}
                onClick={() => setStep((s) => s - 1)}
              >
                {t('onboarding.tutorial.back')}
              </Button>
            )}
            <Button fullWidth variant="primary" loading={loading} onClick={handleNext}>
              {isLast ? t('onboarding.tutorial.startPlaying') : t('onboarding.tutorial.next')}
            </Button>
          </div>
        </motion.div>
      </div>
    </ModalPortal>
  );
};
