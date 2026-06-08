import React, { useEffect, useRef, useState } from 'react';
import type { NaturalDisasterType } from '../../types';
import { useActiveDisaster } from '../../hooks/useActiveDisaster';
import {
  buildMaskPath2D,
  buildSkyLayerCanvas,
  farmSceneCacheKey,
} from '../../utils/farmSceneRenderCache';
import {
  createMaskedDisasterState,
  drawMaskedDisaster,
  type DisasterVisualType,
  type MaskedDisasterState,
} from '../../utils/maskedDisasterDraw';
import { loadParticleMask, type ParticleMaskGrid } from '../../utils/particleMask';

interface MaskedDisasterFieldProps {
  maskSrc: string;
  lite?: boolean;
  disasterType?: NaturalDisasterType | null;
}

const TARGET_FPS = 30;

export const MaskedDisasterField: React.FC<MaskedDisasterFieldProps> = ({
  maskSrc,
  lite = false,
  disasterType,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const maskRef = useRef<ParticleMaskGrid | null>(null);
  const stateRef = useRef<MaskedDisasterState | null>(null);
  const clipPathRef = useRef<Path2D | null>(null);
  const skyCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const skyCacheKeyRef = useRef('');
  const frameRef = useRef(0);
  const visibleRef = useRef(true);
  const activeDisaster = useActiveDisaster();
  const [ready, setReady] = useState(false);

  const visualType: DisasterVisualType =
    disasterType !== undefined
      ? disasterType ?? 'calm'
      : activeDisaster?.type ?? 'calm';

  useEffect(() => {
    let cancelled = false;
    void loadParticleMask(maskSrc)
      .then((mask) => {
        if (!cancelled) {
          maskRef.current = mask;
          stateRef.current = null;
          clipPathRef.current = null;
          skyCanvasRef.current = null;
          skyCacheKeyRef.current = '';
          setReady(true);
        }
      })
      .catch(() => {
        if (!cancelled) setReady(false);
      });
    return () => {
      cancelled = true;
    };
  }, [maskSrc]);

  useEffect(() => {
    if (!ready) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    let w = 0;
    let h = 0;
    let dpr = 1;
    let lastFrame = 0;
    const frameInterval = reducedMotion ? Infinity : 1000 / (lite ? 24 : TARGET_FPS);

    const rebuildCaches = () => {
      const mask = maskRef.current;
      if (!mask || w <= 0 || h <= 0) return;

      clipPathRef.current = buildMaskPath2D(mask, w, h);
      const key = farmSceneCacheKey(w, h, visualType, dpr);
      if (skyCacheKeyRef.current !== key) {
        skyCanvasRef.current = buildSkyLayerCanvas(mask, w, h, visualType, dpr);
        skyCacheKeyRef.current = key;
      }
      stateRef.current = createMaskedDisasterState(visualType, mask, w, h, lite);
    };

    const resize = () => {
      const rect = container.getBoundingClientRect();
      dpr = 1;
      w = Math.max(1, Math.floor(rect.width));
      h = Math.max(1, Math.floor(rect.height));
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      skyCacheKeyRef.current = '';
      rebuildCaches();
    };

    const observer = new ResizeObserver(resize);
    observer.observe(container);

    const intersection = new IntersectionObserver(
      ([entry]) => {
        visibleRef.current = entry?.isIntersecting ?? true;
      },
      { threshold: 0.05 }
    );
    intersection.observe(container);

    const onVisibility = () => {
      if (document.hidden) visibleRef.current = false;
      else visibleRef.current = true;
    };
    document.addEventListener('visibilitychange', onVisibility);

    resize();

    const draw = (now: number) => {
      frameRef.current = requestAnimationFrame(draw);

      if (!visibleRef.current || document.hidden) return;
      if (now - lastFrame < frameInterval) return;
      lastFrame = now;

      const mask = maskRef.current;
      const clipPath = clipPathRef.current;
      const skyCanvas = skyCanvasRef.current;
      if (!mask || !clipPath || !skyCanvas || w <= 0 || h <= 0) return;

      if (!stateRef.current || stateRef.current.type !== visualType) {
        stateRef.current = createMaskedDisasterState(visualType, mask, w, h, lite);
        const key = farmSceneCacheKey(w, h, visualType, dpr);
        if (skyCacheKeyRef.current !== key) {
          skyCanvasRef.current = buildSkyLayerCanvas(mask, w, h, visualType, dpr);
          skyCacheKeyRef.current = key;
        }
      }

      ctx.clearRect(0, 0, w, h);
      ctx.drawImage(skyCanvas, 0, 0, w, h);

      ctx.save();
      ctx.clip(clipPath);
      drawMaskedDisaster(ctx, stateRef.current, mask, w, h, lite, true);
      ctx.restore();
    };

    if (reducedMotion) {
      draw(performance.now());
    } else {
      frameRef.current = requestAnimationFrame(draw);
    }

    return () => {
      cancelAnimationFrame(frameRef.current);
      observer.disconnect();
      intersection.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [ready, maskSrc, visualType, lite]);

  return (
    <div ref={containerRef} className="mcm-masked-disaster-field" aria-hidden>
      {ready && <canvas ref={canvasRef} className="mcm-masked-disaster-canvas" />}
    </div>
  );
};
