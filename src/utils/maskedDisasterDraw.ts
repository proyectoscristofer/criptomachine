import type { NaturalDisasterType } from '../types';
import {
  getCoverTransform,
  getGreenCells,
  maskAllowsScreenPoint,
  randomPointInMask,
  type ParticleMaskGrid,
} from './particleMask';

export type DisasterVisualType = NaturalDisasterType | 'calm';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  rot?: number;
  len?: number;
  layer?: number;
  phase?: number;
}

export interface MaskedDisasterState {
  type: DisasterVisualType;
  particles: Particle[];
  frameCount: number;
  tornadoAngle: number;
  tornadoX: number;
  tornadoY: number;
  lightningFlash: number;
  lightningTimer: number;
  calmStars: { x: number; y: number; size: number; twinkle: number }[];
}

function spawnInMask(
  mask: ParticleMaskGrid,
  w: number,
  h: number,
  maxAttempts = 40
): { x: number; y: number } | null {
  for (let i = 0; i < maxAttempts; i++) {
    const pt = randomPointInMask(mask, w, h);
    if (pt) return pt;
  }
  return null;
}

function maskCenter(mask: ParticleMaskGrid, w: number, h: number): { x: number; y: number } {
  const greenCells = getGreenCells(mask);
  if (greenCells.length === 0) return { x: w * 0.5, y: h * 0.5 };

  const { ox, oy, dw, dh } = getCoverTransform(mask.imgW, mask.imgH, w, h);

  let sx = 0;
  let sy = 0;
  for (const cell of greenCells) {
    const mx = cell % mask.cols;
    const my = Math.floor(cell / mask.cols);
    sx += ox + ((mx + 0.5) / mask.cols) * dw;
    sy += oy + ((my + 0.5) / mask.rows) * dh;
  }
  return { x: sx / greenCells.length, y: sy / greenCells.length };
}

export function createMaskedDisasterState(
  type: DisasterVisualType,
  mask: ParticleMaskGrid,
  w: number,
  h: number,
  lite: boolean
): MaskedDisasterState {
  const particles: Particle[] = [];
  const center = maskCenter(mask, w, h);

  const counts: Record<DisasterVisualType, number> = {
    calm: lite ? 8 : 16,
    blizzard: lite ? 18 : 40,
    storm: lite ? 24 : 55,
    sandstorm: lite ? 20 : 50,
    tornado: lite ? 14 : 35,
  };

  const count = counts[type];
  for (let i = 0; i < count; i++) {
    const pt = spawnInMask(mask, w, h);
    if (!pt) continue;

    if (type === 'calm') {
      particles.push({
        x: pt.x,
        y: pt.y,
        vx: 0,
        vy: 0,
        size: Math.random() * 1.2 + 0.4,
        alpha: Math.random() * 0.5 + 0.3,
        phase: Math.random() * Math.PI * 2,
      });
    } else if (type === 'blizzard') {
      particles.push({
        x: pt.x,
        y: pt.y,
        vx: (Math.random() - 0.3) * (lite ? 0.5 : 1.1),
        vy: Math.random() * (lite ? 0.8 : 1.6) + 0.3,
        size: Math.random() * (lite ? 2 : 3.5) + 0.8,
        alpha: Math.random() * 0.65 + 0.25,
        layer: Math.random() < 0.3 ? 0 : 1,
      });
    } else if (type === 'storm') {
      const layer = Math.random() < 0.25 ? 0 : Math.random() < 0.5 ? 1 : 2;
      particles.push({
        x: pt.x,
        y: pt.y,
        vx: -1.5 - Math.random() * (layer === 0 ? 2 : 4),
        vy: (layer === 2 ? 14 : layer === 1 ? 10 : 6) + Math.random() * 8,
        size: layer === 0 ? Math.random() * 1.2 + 0.8 : Math.random() * 0.8 + 0.3,
        alpha: layer === 0 ? Math.random() * 0.55 + 0.35 : Math.random() * 0.35 + 0.12,
        len: (layer === 0 ? 18 : layer === 1 ? 12 : 6) + Math.random() * 14,
        layer,
      });
    } else if (type === 'sandstorm') {
      particles.push({
        x: pt.x,
        y: pt.y,
        vx: 3 + Math.random() * (lite ? 5 : 9),
        vy: (Math.random() - 0.5) * (lite ? 1.2 : 2.4),
        size: Math.random() * (lite ? 2 : 3) + 0.6,
        alpha: Math.random() * 0.45 + 0.15,
        layer: Math.random() < 0.4 ? 0 : 1,
      });
    } else {
      particles.push({
        x: pt.x,
        y: pt.y,
        vx: 0,
        vy: 0,
        size: Math.random() * (lite ? 2 : 3.5) + 1,
        alpha: Math.random() * 0.55 + 0.2,
        rot: Math.random() * Math.PI * 2,
      });
    }
  }

  const calmStars: MaskedDisasterState['calmStars'] = [];
  if (type === 'calm') {
    const starCount = lite ? 8 : 18;
    for (let i = 0; i < starCount; i++) {
      const pt = spawnInMask(mask, w, h);
      if (!pt) continue;
      calmStars.push({
        x: pt.x,
        y: pt.y,
        size: Math.random() * 1.4 + 0.5,
        twinkle: Math.random() * Math.PI * 2,
      });
    }
  }

  return {
    type,
    particles,
    frameCount: 0,
    tornadoAngle: 0,
    tornadoX: center.x,
    tornadoY: center.y,
    lightningFlash: 0,
    lightningTimer: 60 + Math.random() * 120,
    calmStars,
  };
}

function respawnIfNeeded(
  p: Particle,
  mask: ParticleMaskGrid,
  w: number,
  h: number,
  type: DisasterVisualType,
  center: { x: number; y: number }
): void {
  if (maskAllowsScreenPoint(mask, p.x, p.y, w, h)) return;

  const pt = spawnInMask(mask, w, h);
  if (pt) {
    p.x = pt.x;
    p.y = type === 'storm' ? -10 - Math.random() * 20 : pt.y;
    return;
  }

  if (type === 'tornado') {
    p.x = center.x + (Math.random() - 0.5) * 80;
    p.y = center.y + (Math.random() - 0.5) * 60;
  }
}

/** Sustituye el chroma verde por un cielo base acorde al desastre (llamar con clip activo) */
export function fillWindowSky(
  ctx: CanvasRenderingContext2D,
  mask: ParticleMaskGrid,
  w: number,
  h: number,
  type: DisasterVisualType
): void {
  const { ox, oy, dw, dh } = getCoverTransform(mask.imgW, mask.imgH, w, h);

  const palettes: Record<
    DisasterVisualType,
    { top: string; mid: string; bottom: string }
  > = {
    calm: { top: '#060d1a', mid: '#0f1e38', bottom: '#162a4a' },
    storm: { top: '#0a0f18', mid: '#1a2438', bottom: '#2a3548' },
    blizzard: { top: '#5a6d82', mid: '#8a9eb5', bottom: '#b8c8d8' },
    sandstorm: { top: '#2a1810', mid: '#4a3020', bottom: '#6a4830' },
    tornado: { top: '#121418', mid: '#222428', bottom: '#323438' },
  };

  const sky = palettes[type];
  const grad = ctx.createLinearGradient(ox, oy, ox, oy + dh);
  grad.addColorStop(0, sky.top);
  grad.addColorStop(0.45, sky.mid);
  grad.addColorStop(1, sky.bottom);
  ctx.fillStyle = grad;
  ctx.fillRect(ox, oy, dw, dh);

  if (type === 'storm') {
    const haze = ctx.createLinearGradient(ox, oy, ox, oy + dh * 0.5);
    haze.addColorStop(0, 'rgba(25, 35, 55, 0.45)');
    haze.addColorStop(1, 'rgba(25, 35, 55, 0)');
    ctx.fillStyle = haze;
    ctx.fillRect(ox, oy, dw, dh * 0.5);
  }
  if (type === 'sandstorm') {
    const dust = ctx.createLinearGradient(ox, oy + dh * 0.3, ox, oy + dh);
    dust.addColorStop(0, 'rgba(180, 120, 60, 0.08)');
    dust.addColorStop(1, 'rgba(180, 120, 60, 0.2)');
    ctx.fillStyle = dust;
    ctx.fillRect(ox, oy + dh * 0.3, dw, dh * 0.7);
  }
}

export function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  w: number,
  h: number
): void {
  const { ox, oy, dw, dh } = getCoverTransform(img.naturalWidth, img.naturalHeight, w, h);
  ctx.drawImage(img, ox, oy, dw, dh);
}

export function drawMaskedDisaster(
  ctx: CanvasRenderingContext2D,
  state: MaskedDisasterState,
  mask: ParticleMaskGrid,
  w: number,
  h: number,
  lite: boolean,
  clipped = false
): void {
  const { type } = state;
  const center = { x: state.tornadoX, y: state.tornadoY };
  const gust = Math.sin(state.frameCount * 0.008) * (lite ? 1 : 2.5);

  const inMask = (x: number, y: number) =>
    clipped || maskAllowsScreenPoint(mask, x, y, w, h);

  if (type === 'calm') {
    for (const star of state.calmStars) {
      const twinkle = 0.35 + Math.sin(state.frameCount * 0.04 + star.twinkle) * 0.25;
      if (!inMask(star.x, star.y)) continue;
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(200, 220, 255, ${twinkle})`;
      ctx.fill();
    }
    for (const p of state.particles) {
      if (!inMask(p.x, p.y)) continue;
      const glow = 0.15 + Math.sin(state.frameCount * 0.02 + (p.phase ?? 0)) * 0.08;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * 3, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(60, 100, 160, ${glow})`;
      ctx.fill();
    }
  }

  if (type === 'blizzard') {
    for (const p of state.particles) {
      p.x += p.vx + gust * 0.15;
      p.y += p.vy;
      respawnIfNeeded(p, mask, w, h, type, center);
      if (!inMask(p.x, p.y)) continue;

      const isNear = p.layer === 0;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${isNear ? '255,255,255' : '220,240,255'}, ${p.alpha})`;
      ctx.fill();
      if (!lite && isNear) {
        ctx.beginPath();
        ctx.arc(p.x - p.size * 0.35, p.y - p.size * 0.35, p.size * 0.35, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 255, 255, ${p.alpha * 0.7})`;
        ctx.fill();
      }
      if (p.y > h + 8) {
        p.y = -6;
        const pt = spawnInMask(mask, w, h);
        if (pt) {
          p.x = pt.x;
          p.y = -4;
        }
      }
    }
  }

  if (type === 'storm') {
    state.lightningTimer--;
    if (state.lightningTimer <= 0) {
      state.lightningFlash = lite ? 0.5 : 0.75 + Math.random() * 0.25;
      state.lightningTimer = lite ? 90 + Math.random() * 120 : 45 + Math.random() * 70;
    }
    if (state.lightningFlash > 0) {
      state.lightningFlash *= 0.82;
      if (state.lightningFlash < 0.02) state.lightningFlash = 0;

      const flashAlpha = state.lightningFlash * 0.55;
      ctx.fillStyle = `rgba(180, 210, 255, ${flashAlpha})`;
      const { ox, oy, dw, dh } = getCoverTransform(mask.imgW, mask.imgH, w, h);
      ctx.fillRect(ox, oy, dw, dh);
    }

    if (!lite) {
      ctx.strokeStyle = 'rgba(40, 60, 100, 0.18)';
      ctx.lineWidth = 1.2;
      const { ox, oy, dw, dh } = getCoverTransform(mask.imgW, mask.imgH, w, h);
      for (let i = 0; i < 2; i++) {
        const cy = oy + dh * (0.25 + i * 0.3) + Math.sin(state.frameCount * 0.01 + i) * 3;
        ctx.beginPath();
        for (let px = ox; px <= ox + dw; px += 10) {
          const py = cy + Math.sin(px * 0.04 + state.frameCount * 0.015) * 2;
          if (px === ox) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }
    }

    for (const p of state.particles) {
      p.x += p.vx;
      p.y += p.vy;
      respawnIfNeeded(p, mask, w, h, type, center);
      if (!inMask(p.x, p.y)) continue;

      const len = p.len ?? 14;
      ctx.strokeStyle =
        p.layer === 0
          ? `rgba(200, 220, 255, ${p.alpha})`
          : `rgba(140, 170, 220, ${p.alpha})`;
      ctx.lineWidth = p.size;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x + p.vx * 1.5, p.y + len);
      ctx.stroke();

      if (p.y > h + 20) {
        p.y = -15 - Math.random() * 25;
        const pt = spawnInMask(mask, w, h);
        if (pt) p.x = pt.x;
      }
    }
  }

  if (type === 'sandstorm') {
    for (const p of state.particles) {
      p.x += p.vx + gust;
      p.y += p.vy + Math.sin(p.x * 0.012 + state.frameCount * 0.018) * 0.6;
      respawnIfNeeded(p, mask, w, h, type, center);
      if (!inMask(p.x, p.y)) continue;

      const depth = p.layer === 0 ? 1 : 0.65;
      ctx.fillStyle = `rgba(${p.layer === 0 ? '210, 160, 90' : '180, 130, 70'}, ${p.alpha * depth})`;
      ctx.fillRect(p.x, p.y, p.size * 2.2, p.size * 0.55);

      if (p.x > w + 12) {
        p.x = -8;
        const pt = spawnInMask(mask, w, h);
        if (pt) p.y = pt.y;
      }
    }
  }

  if (type === 'tornado') {
    state.tornadoAngle += lite ? 0.025 : 0.05;
    state.tornadoX = center.x + Math.sin(state.frameCount * 0.004) * w * 0.06;

    const layers = lite ? 5 : 9;
    for (let layer = 0; layer < layers; layer++) {
      const t = layer / layers;
      const radius = 12 + t * (lite ? 50 : 75);
      const yBase = state.tornadoY - (lite ? 40 : 60) + t * (lite ? 100 : 140);

      ctx.beginPath();
      let started = false;
      for (let a = 0; a <= Math.PI * 2; a += 0.2) {
        const swirl = a + state.tornadoAngle * (2 + t * 3);
        const px = state.tornadoX + Math.cos(swirl) * radius * (0.35 + t * 0.65);
        const py = yBase + Math.sin(swirl * 0.5) * (lite ? 4 : 7);
        if (!inMask(px, py)) continue;
        if (!started) {
          ctx.moveTo(px, py);
          started = true;
        } else {
          ctx.lineTo(px, py);
        }
      }
      if (started) {
        ctx.strokeStyle = `rgba(70, 65, 80, ${0.12 + t * 0.18})`;
        ctx.lineWidth = 1.5 + t * (lite ? 2 : 3.5);
        ctx.stroke();
      }
    }

    for (const p of state.particles) {
      const dist = Math.hypot(p.x - state.tornadoX, p.y - state.tornadoY);
      const pull = dist < (lite ? 90 : 130) ? (lite ? 0.05 : 0.1) : 0;
      p.x += (state.tornadoX - p.x) * pull + Math.cos((p.rot ?? 0) + state.tornadoAngle) * (lite ? 1.2 : 2.2);
      p.y += Math.sin((p.rot ?? 0) + state.tornadoAngle) * (lite ? 1 : 1.8) - 0.4;
      p.rot = (p.rot ?? 0) + (lite ? 0.04 : 0.07);
      respawnIfNeeded(p, mask, w, h, type, center);
      if (!inMask(p.x, p.y)) continue;

      ctx.fillStyle = `rgba(100, 90, 80, ${p.alpha})`;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillRect(-p.size, -p.size * 0.4, p.size * 2, p.size * 0.8);
      ctx.restore();
    }
  }

  state.frameCount++;
}
