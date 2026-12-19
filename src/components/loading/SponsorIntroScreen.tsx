import React, { useCallback, useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { Button } from '../Button';
import { SPONSOR_SLIDES, type SponsorSlide } from '../../config/sponsors';

const INTRO_MS = 2800;
const SLIDE_MS = 3800;
const OUTRO_MS = 2200;

export interface SponsorIntroScreenProps {
  onComplete: () => void;
}

type Phase = 'intro' | 'slide' | 'outro';

function accentClass(accent: SponsorSlide['accent']): string {
  if (accent === 'magenta') return 'mcm-sponsor-intro--magenta';
  if (accent === 'amber') return 'mcm-sponsor-intro--amber';
  return 'mcm-sponsor-intro--cyan';
}

export const SponsorIntroScreen: React.FC<SponsorIntroScreenProps> = ({ onComplete }) => {
  const { t } = useTranslation();
  const [phase, setPhase] = useState<Phase>('intro');
  const [slideIndex, setSlideIndex] = useState(0);
  const [imagesReady, setImagesReady] = useState(false);

  const finish = useCallback(() => {
    setPhase('outro');
  }, []);

  useEffect(() => {
    let cancelled = false;
    void Promise.all(
      SPONSOR_SLIDES.map(
        (s) =>
          new Promise<void>((resolve) => {
            const img = new Image();
            img.onload = () => resolve();
            img.onerror = () => resolve();
            img.src = s.image;
          })
      )
    ).then(() => {
      if (!cancelled) setImagesReady(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!imagesReady) return;

    if (phase === 'intro') {
      const id = window.setTimeout(() => {
        setPhase('slide');
        setSlideIndex(0);
      }, INTRO_MS);
      return () => window.clearTimeout(id);
    }

    if (phase === 'slide') {
      if (slideIndex >= SPONSOR_SLIDES.length) {
        finish();
        return;
      }
      const id = window.setTimeout(() => {
        setSlideIndex((i) => i + 1);
      }, SLIDE_MS);
      return () => window.clearTimeout(id);
    }

    if (phase === 'outro') {
      const id = window.setTimeout(onComplete, OUTRO_MS);
      return () => window.clearTimeout(id);
    }
  }, [phase, slideIndex, imagesReady, finish, onComplete]);

  useEffect(() => {
    if (phase === 'slide' && slideIndex >= SPONSOR_SLIDES.length) {
      finish();
    }
  }, [phase, slideIndex, finish]);

  const advance = () => {
    if (phase === 'intro') {
      setPhase('slide');
      setSlideIndex(0);
      return;
    }
    if (phase === 'slide') {
      if (slideIndex >= SPONSOR_SLIDES.length - 1) {
        finish();
      } else {
        setSlideIndex((i) => i + 1);
      }
      return;
    }
    if (phase === 'outro') {
      onComplete();
    }
  };

  const currentSlide = phase === 'slide' ? SPONSOR_SLIDES[slideIndex] : null;

  return (
    <div
      className="mcm-sponsor-intro fixed inset-0 z-[400] overflow-hidden bg-black cursor-pointer"
      role="dialog"
      aria-modal="true"
      aria-label={t('app.sponsors.aria')}
      onClick={advance}
    >
      <div className="mcm-sponsor-intro-stars" aria-hidden />
      <div className="mcm-sponsor-intro-scanlines" aria-hidden />
      <div className="mcm-sponsor-intro-letterbox mcm-sponsor-intro-letterbox--top" aria-hidden />
      <div className="mcm-sponsor-intro-letterbox mcm-sponsor-intro-letterbox--bottom" aria-hidden />
      <div className="mcm-sponsor-intro-vignette" aria-hidden />
      <div className="mcm-sponsor-intro-flare" aria-hidden />

      <button
        type="button"
        className="mcm-sponsor-intro-skip"
        onClick={(e) => {
          e.stopPropagation();
          onComplete();
        }}
      >
        {t('app.sponsors.skip')}
      </button>

      <div className="relative z-10 flex h-full min-h-0 flex-col items-center justify-center px-6 py-16">
        <AnimatePresence mode="wait">
          {phase === 'intro' && (
            <motion.div
              key="intro"
              className="mcm-sponsor-intro-copy text-center max-w-lg"
              initial={{ opacity: 0, scale: 0.92, filter: 'blur(8px)' }}
              animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
              exit={{ opacity: 0, scale: 1.04, filter: 'blur(12px)' }}
              transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
            >
              <p className="mcm-sponsor-intro-eyebrow">{t('app.brand')}</p>
              <h1 className="mcm-sponsor-intro-title">{t('app.sponsors.presents')}</h1>
              <p className="mcm-sponsor-intro-tagline">{t('app.sponsors.tagline')}</p>
              <motion.div
                className="mcm-sponsor-intro-divider mx-auto mt-8"
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ delay: 0.6, duration: 1.2, ease: 'easeOut' }}
              />
            </motion.div>
          )}

          {phase === 'slide' && currentSlide && (
            <motion.div
              key={currentSlide.id}
              className={`mcm-sponsor-intro-slide text-center ${accentClass(currentSlide.accent)}${currentSlide.minor ? ' mcm-sponsor-intro-slide--minor' : ''}`}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.55 }}
            >
              <motion.p
                className="mcm-sponsor-intro-partner-label"
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.15, duration: 0.7 }}
              >
                {t('app.sponsors.partnerLabel')}
              </motion.p>

              <motion.div
                className="mcm-sponsor-intro-logo-wrap"
                initial={{ opacity: 0, scale: 0.55, rotateX: 18 }}
                animate={{ opacity: 1, scale: 1, rotateX: 0 }}
                transition={{ delay: 0.25, duration: 1.05, ease: [0.16, 1, 0.3, 1] }}
              >
                <div className="mcm-sponsor-intro-logo-glow" aria-hidden />
                <img
                  src={currentSlide.image}
                  alt={currentSlide.name}
                  className="mcm-sponsor-intro-logo"
                  draggable={false}
                />
              </motion.div>

              <motion.h2
                className="mcm-sponsor-intro-name"
                initial={{ opacity: 0, y: 24, letterSpacing: '0.5em' }}
                animate={{ opacity: 1, y: 0, letterSpacing: '0.18em' }}
                transition={{ delay: 0.55, duration: 0.85 }}
              >
                {currentSlide.name}
              </motion.h2>

              <motion.p
                className="mcm-sponsor-intro-role"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.85, duration: 0.65 }}
              >
                {t(currentSlide.roleKey)}
              </motion.p>
            </motion.div>
          )}

          {phase === 'outro' && (
            <motion.div
              key="outro"
              className="mcm-sponsor-intro-copy text-center"
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.9 }}
            >
              <p className="mcm-sponsor-intro-eyebrow">{t('app.sponsors.entering')}</p>
              <h2 className="mcm-sponsor-intro-title mcm-sponsor-intro-title--sm">{t('app.brand')}</h2>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <footer className="mcm-sponsor-intro-footer relative z-10">
        <div className="flex items-center justify-center gap-2 mb-4">
          {SPONSOR_SLIDES.map((s, i) => (
            <span
              key={s.id}
              className={`mcm-sponsor-intro-dot${phase === 'slide' && i === slideIndex ? ' mcm-sponsor-intro-dot--active' : ''}${phase === 'slide' && i < slideIndex ? ' mcm-sponsor-intro-dot--done' : ''}`}
              aria-hidden
            />
          ))}
        </div>
        <Button
          variant="ghost"
          size="sm"
          className="mcm-sponsor-intro-continue"
          onClick={(e) => {
            e?.stopPropagation();
            advance();
          }}
        >
          {phase === 'outro' ? t('app.loading.continue') : t('app.sponsors.next')}
        </Button>
      </footer>
    </div>
  );
};
