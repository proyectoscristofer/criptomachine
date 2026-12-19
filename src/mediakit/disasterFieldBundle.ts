import type { NaturalDisasterType } from '../types';
import {
  createDisasterCanvasState,
  drawDisasterFrame,
  type DisasterCanvasState,
} from '../utils/disasterCanvasRenderer';

const TINT_CLASS: Record<NaturalDisasterType, string> = {
  blizzard: 'mcm-disaster-frost',
  storm: 'mcm-disaster-storm',
  sandstorm: 'mcm-disaster-sand',
  tornado: 'mcm-disaster-tornado',
};

function mountLightning(host: HTMLElement, intense: boolean): () => void {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced) return () => {};

  let flash = 0;
  let pos = { x: 55, y: 22 };
  const flashEl = document.createElement('div');
  flashEl.className = 'mcm-lightning-flash absolute inset-0 pointer-events-none';
  const sheetEl = document.createElement('div');
  sheetEl.className = 'mcm-lightning-sheet absolute inset-0 pointer-events-none';
  host.appendChild(flashEl);
  host.appendChild(sheetEl);

  let timeoutId = 0;
  let clearId = 0;
  let afterId = 0;

  const apply = () => {
    flashEl.style.opacity = String(flash);
    flashEl.style.backgroundPosition = `${pos.x}% ${pos.y}%`;
    sheetEl.style.opacity = String(flash * 0.55);
    sheetEl.style.background = `radial-gradient(circle at ${pos.x}% ${pos.y}%, rgba(255,255,255,0.75) 0%, rgba(200,220,255,0.35) 12%, transparent 45%)`;
  };

  const schedule = () => {
    timeoutId = window.setTimeout(() => {
      pos = { x: 30 + Math.random() * 40, y: 15 + Math.random() * 25 };
      flash = intense ? 0.65 + Math.random() * 0.35 : 0.45 + Math.random() * 0.45;
      apply();
      afterId = window.setTimeout(() => {
        flash *= 0.35;
        apply();
      }, 50);
      clearId = window.setTimeout(() => {
        flash = 0;
        apply();
        schedule();
      }, intense ? 120 + Math.random() * 100 : 90 + Math.random() * 120);
    }, intense ? 1200 + Math.random() * 2200 : 2200 + Math.random() * 5000);
  };

  schedule();

  return () => {
    window.clearTimeout(timeoutId);
    window.clearTimeout(clearId);
    window.clearTimeout(afterId);
    flashEl.remove();
    sheetEl.remove();
  };
}

function appendOverlayExtras(type: NaturalDisasterType, host: HTMLElement): () => void {
  const cleanups: Array<() => void> = [];

  if (type === 'storm') {
    cleanups.push(mountLightning(host, true));
  }
  if (type === 'tornado') {
    const el = document.createElement('div');
    el.className = 'absolute inset-0 mcm-tornado-vignette';
    host.appendChild(el);
    cleanups.push(() => el.remove());
  }
  if (type === 'sandstorm') {
    const haze = document.createElement('div');
    haze.className = 'absolute inset-0 mcm-sand-haze';
    const wind = document.createElement('div');
    wind.className = 'absolute inset-0 mcm-sand-wind';
    host.appendChild(haze);
    host.appendChild(wind);
    cleanups.push(() => {
      haze.remove();
      wind.remove();
    });
  }
  if (type === 'blizzard') {
    const ice = document.createElement('div');
    ice.className = 'absolute inset-0 mcm-ice-vignette';
    const crystals = document.createElement('div');
    crystals.className = 'absolute inset-0 mcm-frost-crystals';
    const wind = document.createElement('div');
    wind.className = 'absolute inset-0 mcm-blizzard-wind';
    host.appendChild(ice);
    host.appendChild(crystals);
    host.appendChild(wind);
    cleanups.push(() => {
      ice.remove();
      crystals.remove();
      wind.remove();
    });
  }

  return () => cleanups.forEach((fn) => fn());
}

function mountField(root: HTMLElement): () => void {
  const type = root.dataset.disaster as NaturalDisasterType | undefined;
  if (!type) return () => {};

  root.classList.add('mcm-shop-extra-disaster-overlay');

  const tint = document.createElement('div');
  tint.className = `absolute inset-0 mcm-shop-extra-disaster-tint ${TINT_CLASS[type]}`;
  root.appendChild(tint);

  const canvas = document.createElement('canvas');
  canvas.className = 'absolute inset-0 w-full h-full';
  root.appendChild(canvas);

  const cleanupExtras = appendOverlayExtras(type, root);

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return () => {
      cleanupExtras();
      root.replaceChildren();
    };
  }

  let state: DisasterCanvasState | null = null;
  let animId = 0;
  let w = 0;
  let h = 0;
  let visible = true;
  let lastFrame = 0;
  const interval = reduced ? Infinity : 1000 / 30;

  const resize = () => {
    const dpr = reduced ? 1 : Math.min(window.devicePixelRatio || 1, 1.5);
    const rect = root.getBoundingClientRect();
    w = Math.max(1, Math.floor(rect.width));
    h = Math.max(1, Math.floor(rect.height));
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    state = createDisasterCanvasState(type, w, h, reduced, false, true);
  };

  const observer = new ResizeObserver(resize);
  observer.observe(root);

  const intersection = new IntersectionObserver(
    ([entry]) => {
      visible = entry?.isIntersecting ?? true;
    },
    { threshold: 0.05 }
  );
  intersection.observe(root);

  resize();

  const draw = (now: number) => {
    animId = requestAnimationFrame(draw);
    if (!visible || document.hidden) return;
    if (now - lastFrame < interval) return;
    lastFrame = now;
    if (!state || w <= 0 || h <= 0) return;
    drawDisasterFrame(ctx, state, w, h, reduced, false);
  };

  if (reduced && state) {
    drawDisasterFrame(ctx, state, w, h, reduced, false);
  } else {
    animId = requestAnimationFrame(draw);
  }

  return () => {
    observer.disconnect();
    intersection.disconnect();
    cancelAnimationFrame(animId);
    cleanupExtras();
    root.replaceChildren();
  };
}

export function mountMkDisasterFields(): void {
  if (document.documentElement.dataset.mkDisasterMounted === '1') return;
  document.documentElement.dataset.mkDisasterMounted = '1';

  const fields = document.querySelectorAll<HTMLElement>('.mk-shop-disaster-field [data-disaster-canvas]');
  const cleanups: Array<() => void> = [];
  fields.forEach((el) => cleanups.push(mountField(el)));
  window.addEventListener(
    'beforeunload',
    () => {
      cleanups.forEach((fn) => fn());
    },
    { once: true }
  );
}

declare global {
  interface Window {
    MkDisasterField?: { mount: typeof mountMkDisasterFields };
  }
}

if (typeof window !== 'undefined') {
  window.MkDisasterField = { mount: mountMkDisasterFields };
}
