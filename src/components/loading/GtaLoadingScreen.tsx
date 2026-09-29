import React, { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { Button } from '../Button';
import {
  LOADING_TIP_KEYS,
  getLoadingImagesForLanguage,
  pickLoadingTipIndex,
} from '../../config/loadingScreens';
import { useLoadingProgress } from '../../hooks/useLoadingProgress';
import { isLoadingArtReady, waitForLoadingArt } from '../../utils/preloadLoadingArt';

export interface GtaLoadingScreenProps {
  /** External signal that loading work finished. */
  ready?: boolean;
  /** Status line under the brand (e.g. "Loading session…"). */
  statusMessage?: string;
  /** Called when the player taps Continue. */
  onContinue?: () => void;
  /** Minimum time before progress can reach 100%. */
  minDurationMs?: number;
  /** Stable seed for art + tip selection. */
  seed?: number;
}

export const GtaLoadingScreen: React.FC<GtaLoadingScreenProps> = ({
  ready = false,
  statusMessage,
  onContinue,
  minDurationMs = 1400,
  seed = 0,
}) => {
  const { t, i18n } = useTranslation();
  const progress = useLoadingProgress(ready, minDurationMs);

  const images = useMemo(
    () => getLoadingImagesForLanguage(i18n.language),
    [i18n.language]
  );
  const activeImage = useMemo(
    () => images[Math.abs(seed) % Math.max(1, images.length)],
    [images, seed]
  );
  const tipKey = useMemo(
    () => LOADING_TIP_KEYS[pickLoadingTipIndex(seed)],
    [seed]
  );

  const [artReady, setArtReady] = useState(() => isLoadingArtReady(activeImage));

  const canContinue = ready && progress >= 100;

  useEffect(() => {
    if (isLoadingArtReady(activeImage)) {
      setArtReady(true);
      return;
    }

    let cancelled = false;
    void waitForLoadingArt(activeImage)
      .catch(() => undefined)
      .then(() => {
        if (!cancelled) setArtReady(true);
      });

    return () => {
      cancelled = true;
    };
  }, [activeImage]);

  return (
    <div className="mcm-gta-load fixed inset-0 z-[300] overflow-hidden bg-black" role="dialog" aria-modal="true">
      <div className={`mcm-gta-load-bg-stage${artReady ? ' mcm-gta-load-bg-stage--ready' : ''}`} aria-hidden>
        <img src={activeImage} alt="" className="mcm-gta-load-bg" draggable={false} />
      </div>
      <div className="mcm-gta-load-vignette" aria-hidden />
      <div className="mcm-gta-load-grain" aria-hidden />
      <div className="mcm-gta-load-letterbox mcm-gta-load-letterbox--top" aria-hidden />
      <div className="mcm-gta-load-letterbox mcm-gta-load-letterbox--bottom" aria-hidden />

      <div className="mcm-gta-load-ui relative z-10 h-full min-h-0">
        <header className="mcm-gta-load-header">
          <div>
            <p className="text-[10px] uppercase tracking-[0.35em] text-white/55 font-semibold">
              {t('app.brand')}
            </p>
            <p className="mt-1 text-sm sm:text-base text-white/90 font-display tracking-wide">
              {statusMessage ?? t('app.loading.default')}
            </p>
          </div>
          <div className="mcm-gta-load-spinner-wrap" aria-hidden>
            <div className="mcm-gta-load-spinner" />
            <span className="mcm-gta-load-spinner-pct">{progress}%</span>
          </div>
        </header>

        <div className="mcm-gta-load-announcement" role="status">
          <p className="mcm-gta-load-announcement-label">
            {t('app.loading.announcement.label')}
          </p>
          <p className="mcm-gta-load-announcement-body">
            {t('app.loading.announcement.body')}
          </p>
        </div>

        <div className="mcm-gta-load-bottom">
          <div className="mcm-gta-load-tip">
            <p className="text-[10px] uppercase tracking-[0.22em] text-amber-300/90 font-semibold mb-1.5">
              {t('app.loading.tipLabel')}
            </p>
            <p className="text-xs sm:text-sm text-white/92 leading-snug">{t(tipKey)}</p>
          </div>

          <div className="mcm-gta-load-progress">
            <div className="flex items-center justify-between text-[10px] text-white/55 mb-1.5">
              <span>{t('app.loading.progressLabel')}</span>
              <span className="font-mono tabular-nums text-white/80">{progress}%</span>
            </div>
            <div
              className="mcm-gta-load-bar-track"
              role="progressbar"
              aria-valuenow={progress}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <motion.div
                className="mcm-gta-load-bar-fill"
                animate={{ width: `${progress}%` }}
                transition={{ ease: 'linear', duration: 0.12 }}
              />
            </div>
          </div>

          <div className="mcm-gta-load-continue-wrap">
            <AnimatePresence>
              {canContinue ? (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 6 }}
                >
                  <Button
                    variant="primary"
                    size="sm"
                    className="mcm-gta-load-continue"
                    onClick={() => onContinue?.()}
                  >
                    {t('app.loading.continue')}
                  </Button>
                </motion.div>
              ) : (
                <div className="mcm-gta-load-continue-placeholder" aria-hidden />
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </div>
  );
};
