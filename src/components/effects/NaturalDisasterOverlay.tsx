import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { NaturalDisasterType } from '../../types';
import { useActiveDisaster } from '../../hooks/useActiveDisaster';
import { isLocalSession } from '../../config/devMode';
import { cloudFunctionsService } from '../../services/cloudFunctionsService';
import { useToast } from '../../context/ToastContext';
import {
  DISASTER_ICONS,
  getDisasterBannerEffect,
  getDisasterLabel,
  hoursUntilDisasterEnds,
  isDisasterProtocolActive,
  isShopShieldActiveForDisaster,
  type DisasterBannerUser,
} from '../../config/naturalDisasters';
import { DisasterCountermeasuresPanel } from '../disasters/DisasterCountermeasuresPanel';
import {
  createDisasterCanvasState,
  drawDisasterFrame,
  type DisasterCanvasState,
} from '../../utils/disasterCanvasRenderer';

function useDisasterCanvas(type: NaturalDisasterType | null, lite: boolean) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stateRef = useRef<DisasterCanvasState | null>(null);
  const animRef = useRef(0);

  useEffect(() => {
    if (!type) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let w = 0;
    let h = 0;

    const resize = () => {
      const dpr = lite || reduced ? 1 : Math.min(window.devicePixelRatio || 1, 1.5);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      stateRef.current = createDisasterCanvasState(type, w, h, reduced, lite);
    };

    resize();
    window.addEventListener('resize', resize);

    let lastFrame = 0;
    const interval = reduced ? Infinity : lite ? 1000 / 24 : 1000 / 30;

    const draw = (now: number) => {
      animRef.current = requestAnimationFrame(draw);
      if (document.hidden) return;
      if (now - lastFrame < interval) return;
      lastFrame = now;

      const state = stateRef.current;
      if (!state || w <= 0 || h <= 0) return;
      drawDisasterFrame(ctx, state, w, h, reduced, lite);
    };

    if (reduced) {
      const state = stateRef.current;
      if (state) drawDisasterFrame(ctx, state, w, h, reduced, lite);
    } else {
      animRef.current = requestAnimationFrame(draw);
    }

    return () => {
      window.removeEventListener('resize', resize);
      cancelAnimationFrame(animRef.current);
    };
  }, [type, lite]);

  return canvasRef;
}

const LightningFlashes: React.FC = () => {
  const [flash, setFlash] = useState(0);
  const [pos, setPos] = useState({ x: 55, y: 22 });

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;

    let timeoutId: ReturnType<typeof setTimeout>;
    let clearId: ReturnType<typeof setTimeout>;
    let afterId: ReturnType<typeof setTimeout>;

    const schedule = () => {
      timeoutId = setTimeout(() => {
        setPos({ x: 30 + Math.random() * 40, y: 15 + Math.random() * 25 });
        const intensity = 0.45 + Math.random() * 0.45;
        setFlash(intensity);
        afterId = setTimeout(() => setFlash(intensity * 0.35), 50);
        clearId = setTimeout(() => {
          setFlash(0);
          schedule();
        }, 90 + Math.random() * 120);
      }, 2200 + Math.random() * 5000);
    };

    schedule();
    return () => {
      clearTimeout(timeoutId);
      clearTimeout(clearId);
      clearTimeout(afterId);
    };
  }, []);

  if (flash <= 0) return null;

  return (
    <>
      <div
        className="fixed inset-0 z-[6] pointer-events-none mcm-lightning-flash"
        style={{ opacity: flash, backgroundPosition: `${pos.x}% ${pos.y}%` }}
        aria-hidden
      />
      <div
        className="fixed inset-0 z-[6] pointer-events-none mcm-lightning-sheet"
        style={{
          opacity: flash * 0.55,
          background: `radial-gradient(circle at ${pos.x}% ${pos.y}%, rgba(255,255,255,0.75) 0%, rgba(200,220,255,0.35) 12%, transparent 45%)`,
        }}
        aria-hidden
      />
    </>
  );
};

const TINT_CLASS: Record<NaturalDisasterType, string> = {
  blizzard: 'mcm-disaster-frost',
  storm: 'mcm-disaster-storm',
  sandstorm: 'mcm-disaster-sand',
  tornado: 'mcm-disaster-tornado',
};

const DisasterCanvas: React.FC<{ type: NaturalDisasterType; lite: boolean }> = ({ type, lite }) => {
  const canvasRef = useDisasterCanvas(type, lite);
  return (
    <canvas
      ref={canvasRef}
      className="mcm-natural-disaster-canvas fixed inset-0 z-[5] pointer-events-none"
      aria-hidden
    />
  );
};

const DISASTER_BANNER_FADE_MS = 450;

export const DisasterAlertBanner: React.FC<{ userData?: DisasterBannerUser | null }> = ({
  userData = null,
}) => {
  const { t } = useTranslation();
  const disaster = useActiveDisaster();
  const [clearing, setClearing] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const { showToast } = useToast();

  const now = Date.now();
  const protocolActive = disaster
    ? isDisasterProtocolActive(disaster, userData, now)
    : false;

  useEffect(() => {
    if (!disaster) {
      setDismissed(false);
      return;
    }
    if (!protocolActive) {
      setDismissed(false);
      return;
    }
    const timer = window.setTimeout(() => setDismissed(true), DISASTER_BANNER_FADE_MS);
    return () => window.clearTimeout(timer);
  }, [disaster, protocolActive, disaster?.startedAt]);

  if (!disaster || dismissed) return null;

  const hours = hoursUntilDisasterEnds(disaster.endsAt, now);
  const effectText = getDisasterBannerEffect(disaster, userData, now);

  const handleDeactivate = async () => {
    setClearing(true);
    try {
      const result = await cloudFunctionsService.clearDevDisaster();
      showToast(
        result.success ? result.message : result.error || result.message,
        result.success ? 'success' : 'error'
      );
    } finally {
      setClearing(false);
    }
  };

  return (
    <div
      className={`mcm-disaster-banner mcm-disaster-banner--${disaster.type}${
        protocolActive ? ' mcm-disaster-banner--dismiss' : ''
      }`}
      role="status"
    >
      <div className="flex flex-wrap items-center justify-center gap-2 text-sm py-2 px-4">
        <span className="text-lg" aria-hidden>
          {DISASTER_ICONS[disaster.type]}
        </span>
        <span className="font-display font-bold text-white tracking-wide">
          {getDisasterLabel(disaster.type)}
        </span>
        <span className="text-white/60 hidden sm:inline">·</span>
        <span
          className={`text-xs sm:text-sm ${
            isShopShieldActiveForDisaster(disaster.type, userData, now)
              ? 'text-emerald-300/95 font-display font-semibold'
              : 'text-white/70'
          }`}
        >
          {effectText}
        </span>
        <span className="text-white/50 text-xs font-mono ml-1">
          {t('disasters.hoursRemaining', { hours })}
        </span>
        {isLocalSession() && (
          <button
            type="button"
            disabled={clearing}
            onClick={handleDeactivate}
            className="ml-1 rounded-md px-2 py-0.5 text-[10px] font-display font-bold uppercase tracking-wide bg-white/15 hover:bg-white/25 text-white transition-colors disabled:opacity-50"
          >
            {clearing ? '…' : t('disasters.deactivate')}
          </button>
        )}
      </div>
      <DisasterCountermeasuresPanel />
    </div>
  );
};

export const NaturalDisasterOverlay: React.FC<{ lite?: boolean }> = ({ lite = false }) => {
  const disaster = useActiveDisaster();
  if (!disaster) return null;

  return (
    <div className="mcm-natural-disaster-overlay fixed inset-0 z-[4] pointer-events-none overflow-hidden" aria-hidden>
      <div className={`mcm-natural-disaster-tint fixed inset-0 ${TINT_CLASS[disaster.type]}`} />
      {!lite && (
        <>
          <DisasterCanvas type={disaster.type} lite={lite} />
          {disaster.type === 'storm' && <LightningFlashes />}
          {disaster.type === 'blizzard' && (
            <>
              <div className="fixed inset-0 mcm-ice-vignette z-[5]" />
              <div className="fixed inset-0 mcm-frost-crystals z-[5]" />
              <div className="fixed inset-0 mcm-blizzard-wind z-[5]" />
            </>
          )}
          {disaster.type === 'tornado' && <div className="fixed inset-0 mcm-tornado-vignette z-[5]" />}
        </>
      )}
    </div>
  );
};
