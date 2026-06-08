import React, { useEffect, useRef, useState } from 'react';
import {
  loadParticleMask,
  maskAllowsScreenPoint,
  randomPointInMask,
  type ParticleMaskGrid,
} from '../../utils/particleMask';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  hue: number;
  alpha: number;
}

interface MaskedParticleFieldProps {
  maskSrc: string;
  particleCount?: number;
}

const CONNECT_DIST = 100;
const MOUSE_RADIUS = 120;

export const MaskedParticleField: React.FC<MaskedParticleFieldProps> = ({
  maskSrc,
  particleCount = 64,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const particlesRef = useRef<Particle[]>([]);
  const maskRef = useRef<ParticleMaskGrid | null>(null);
  const mouseRef = useRef({ x: -9999, y: -9999 });
  const frameRef = useRef(0);
  const [maskReady, setMaskReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void loadParticleMask(maskSrc)
      .then((mask) => {
        if (!cancelled) {
          maskRef.current = mask;
          particlesRef.current = [];
          setMaskReady(true);
        }
      })
      .catch(() => {
        if (!cancelled) setMaskReady(false);
      });
    return () => {
      cancelled = true;
    };
  }, [maskSrc]);

  useEffect(() => {
    if (!maskReady) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const spawnParticle = (w: number, h: number): Particle | null => {
      const mask = maskRef.current;
      if (!mask) return null;
      const pt = randomPointInMask(mask, w, h);
      if (!pt) return null;
      return {
        x: pt.x,
        y: pt.y,
        vx: (Math.random() - 0.5) * (reducedMotion ? 0.12 : 0.35),
        vy: (Math.random() - 0.5) * (reducedMotion ? 0.12 : 0.35),
        radius: Math.random() * 1.6 + 0.7,
        hue: Math.random() > 0.45 ? 187 : 270,
        alpha: Math.random() * 0.45 + 0.3,
      };
    };

    const ensureParticles = (w: number, h: number) => {
      const target = reducedMotion ? Math.floor(particleCount * 0.35) : particleCount;
      while (particlesRef.current.length < target) {
        const p = spawnParticle(w, h);
        if (p) particlesRef.current.push(p);
        else break;
      }
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = window.innerWidth;
      const h = window.innerHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ensureParticles(w, h);
    };

    const onMove = (e: MouseEvent) => {
      mouseRef.current = { x: e.clientX, y: e.clientY };
    };
    const onLeave = () => {
      mouseRef.current = { x: -9999, y: -9999 };
    };

    resize();
    window.addEventListener('resize', resize);
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseleave', onLeave);

    const draw = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const mask = maskRef.current;
      ctx.clearRect(0, 0, w, h);

      if (!mask) {
        frameRef.current = requestAnimationFrame(draw);
        return;
      }

      const particles = particlesRef.current;
      const mx = mouseRef.current.x;
      const my = mouseRef.current.y;

      for (const p of particles) {
        if (!reducedMotion) {
          const dx = mx - p.x;
          const dy = my - p.y;
          const dist = Math.hypot(dx, dy);
          if (dist < MOUSE_RADIUS && dist > 0 && maskAllowsScreenPoint(mask, mx, my, w, h)) {
            const force = (MOUSE_RADIUS - dist) / MOUSE_RADIUS;
            p.vx -= (dx / dist) * force * 0.018;
            p.vy -= (dy / dist) * force * 0.018;
          }

          p.x += p.vx;
          p.y += p.vy;
          p.vx *= 0.998;
          p.vy *= 0.998;

          if (!maskAllowsScreenPoint(mask, p.x, p.y, w, h)) {
            const respawn = spawnParticle(w, h);
            if (respawn) Object.assign(p, respawn);
          }
        }
      }

      for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
          const a = particles[i];
          const b = particles[j];
          if (
            !maskAllowsScreenPoint(mask, a.x, a.y, w, h) ||
            !maskAllowsScreenPoint(mask, b.x, b.y, w, h)
          ) {
            continue;
          }
          const d = Math.hypot(a.x - b.x, a.y - b.y);
          if (d < CONNECT_DIST) {
            const opacity = (1 - d / CONNECT_DIST) * 0.4;
            ctx.beginPath();
            ctx.strokeStyle = `hsla(187, 90%, 65%, ${opacity})`;
            ctx.lineWidth = 0.55;
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
      }

      for (const p of particles) {
        if (!maskAllowsScreenPoint(mask, p.x, p.y, w, h)) continue;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fillStyle = `hsla(${p.hue}, 85%, 68%, ${p.alpha})`;
        ctx.shadowBlur = 10;
        ctx.shadowColor = `hsla(${p.hue}, 90%, 60%, 0.55)`;
        ctx.fill();
      }
      ctx.shadowBlur = 0;

      frameRef.current = requestAnimationFrame(draw);
    };

    draw();

    return () => {
      cancelAnimationFrame(frameRef.current);
      window.removeEventListener('resize', resize);
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseleave', onLeave);
    };
  }, [maskReady, maskSrc, particleCount]);

  if (!maskReady) return null;

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 z-[3] pointer-events-none"
      aria-hidden
    />
  );
};
