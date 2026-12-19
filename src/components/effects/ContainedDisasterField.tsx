import React, { useEffect, useRef, useState } from 'react';
import type { NaturalDisasterType } from '../../types';
import {
  createDisasterCanvasState,
  drawDisasterFrame,
  type DisasterCanvasState,
} from '../../utils/disasterCanvasRenderer';

const DISASTER_TINT_CLASS: Record<NaturalDisasterType, string> = {
  blizzard: 'mcm-disaster-frost',
  storm: 'mcm-disaster-storm',
  sandstorm: 'mcm-disaster-sand',
  tornado: 'mcm-disaster-tornado',
};

function CardLightningFlashes({ intense = false }: { intense?: boolean }) {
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
        const intensity = intense ? 0.65 + Math.random() * 0.35 : 0.45 + Math.random() * 0.45;
        setFlash(intensity);
        afterId = setTimeout(() => setFlash(intensity * 0.35), 50);
        clearId = setTimeout(() => {
          setFlash(0);
          schedule();
        }, intense ? 120 + Math.random() * 100 : 90 + Math.random() * 120);
      }, intense ? 1200 + Math.random() * 2200 : 2200 + Math.random() * 5000);
    };

    schedule();
    return () => {
      clearTimeout(timeoutId);
      clearTimeout(clearId);
      clearTimeout(afterId);
    };
  }, [intense]);

  if (flash <= 0) return null;

  return (
    <>
      <div
        className="absolute inset-0 pointer-events-none mcm-lightning-flash"
        style={{ opacity: flash, backgroundPosition: `${pos.x}% ${pos.y}%` }}
        aria-hidden
      />
      <div
        className="absolute inset-0 pointer-events-none mcm-lightning-sheet"
        style={{
          opacity: flash * 0.55,
          background: `radial-gradient(circle at ${pos.x}% ${pos.y}%, rgba(255,255,255,0.75) 0%, rgba(200,220,255,0.35) 12%, transparent 45%)`,
        }}
        aria-hidden
      />
    </>
  );
}

interface ContainedDisasterFieldProps {
  type: NaturalDisasterType;
  lite?: boolean;
  /** overlay = partículas sobre la carta; background = tinte + canvas detrás */
  mode?: 'background' | 'overlay';
  className?: string;
}

export const ContainedDisasterField: React.FC<ContainedDisasterFieldProps> = ({
  type,
  lite = true,
  mode = 'background',
  className = '',
}) => {
  const shopCard = mode === 'overlay';
  const drawLite = shopCard ? false : lite;
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stateRef = useRef<DisasterCanvasState | null>(null);
  const animRef = useRef(0);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let w = 0;
    let h = 0;
    let visible = true;
    const measureTarget = shopCard ? container.parentElement ?? container : container;

    const readSize = () => {
      const cw = measureTarget.clientWidth;
      const ch = measureTarget.clientHeight;
      if (cw > 0 && ch > 0) {
        return { width: Math.floor(cw), height: Math.floor(ch) };
      }
      const rect = measureTarget.getBoundingClientRect();
      return {
        width: Math.max(1, Math.floor(rect.width)),
        height: Math.max(1, Math.floor(rect.height)),
      };
    };

    const resize = () => {
      const dpr =
        shopCard || lite || reduced ? 1 : Math.min(window.devicePixelRatio || 1, 1.5);
      const next = readSize();
      w = Math.max(1, next.width);
      h = Math.max(1, next.height);
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      stateRef.current = createDisasterCanvasState(type, w, h, reduced, drawLite, shopCard);
    };

    const observer = new ResizeObserver(resize);
    observer.observe(measureTarget);

    const intersection = new IntersectionObserver(
      ([entry]) => {
        visible = entry?.isIntersecting ?? true;
        if (entry?.isIntersecting) {
          resize();
        }
      },
      { threshold: 0.05 }
    );
    intersection.observe(container);

    resize();
    const rafId = requestAnimationFrame(resize);
    const settleTimers = shopCard
      ? [120, 450, 950].map((ms) => window.setTimeout(resize, ms))
      : [];

    let lastFrame = 0;
    const interval = reduced ? Infinity : drawLite ? 1000 / 24 : 1000 / 30;

    const draw = (now: number) => {
      animRef.current = requestAnimationFrame(draw);
      if (!visible || document.hidden) return;
      if (now - lastFrame < interval) return;
      lastFrame = now;

      const state = stateRef.current;
      if (!state || w <= 0 || h <= 0) return;
      drawDisasterFrame(ctx, state, w, h, reduced, drawLite);
    };

    if (reduced) {
      const state = stateRef.current;
      if (state) drawDisasterFrame(ctx, state, w, h, reduced, drawLite);
    } else {
      animRef.current = requestAnimationFrame(draw);
    }

    return () => {
      observer.disconnect();
      intersection.disconnect();
      cancelAnimationFrame(animRef.current);
      cancelAnimationFrame(rafId);
      settleTimers.forEach((id) => window.clearTimeout(id));
    };
  }, [type, lite, shopCard, drawLite]);

  return (
    <div
      ref={containerRef}
      className={`absolute inset-0 overflow-hidden pointer-events-none ${
        mode === 'overlay' ? 'mcm-shop-extra-disaster-overlay' : ''
      } ${className}`.trim()}
      aria-hidden
    >
      <div
        className={`absolute inset-0 ${DISASTER_TINT_CLASS[type]} ${
          mode === 'overlay' ? 'mcm-shop-extra-disaster-tint' : ''
        }`.trim()}
      />
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" />
      {type === 'storm' && <CardLightningFlashes intense={shopCard} />}
      {type === 'tornado' && <div className="absolute inset-0 mcm-tornado-vignette" />}
      {type === 'sandstorm' && (
        <>
          <div className="absolute inset-0 mcm-sand-haze" />
          <div className="absolute inset-0 mcm-sand-wind" />
        </>
      )}
      {type === 'blizzard' && (
        <>
          <div className="absolute inset-0 mcm-ice-vignette" />
          <div className="absolute inset-0 mcm-frost-crystals" />
          <div className="absolute inset-0 mcm-blizzard-wind" />
        </>
      )}
    </div>
  );
};
