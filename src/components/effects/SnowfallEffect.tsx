import React, { useEffect, useRef } from 'react';
import { isLowPerformanceMode } from '../../config/performanceMode';

interface Snowflake {
  x: number;
  y: number;
  radius: number;
  speed: number;
  drift: number;
  phase: number;
  alpha: number;
  /** Velocidad de rotación del copo (rad/frame) */
  rotSpeed: number;
  /** Ángulo de rotación actual */
  rotation: number;
}

const SNOW_COUNT = 140;
const SNOW_COUNT_LOW = 45;

/**
 * Dibuja un copo de nieve de 6 puntas (dendrita) en el canvas.
 * Se distingue del desastre natural de nevada (blizzard), que usa puntos
 * blancos cayendo: aquí cada partícula es una estrella de 6 brazos con ramas.
 */
function drawSnowflake(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  rotation: number,
  alpha: number
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.strokeStyle = `rgba(255, 255, 255, ${alpha})`;
  ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
  ctx.lineWidth = Math.max(0.6, radius * 0.28);
  ctx.lineCap = 'round';

  const arms = 6;
  const armLen = radius;
  const branchLen = radius * 0.45;

  for (let i = 0; i < arms; i++) {
    const angle = (i / arms) * Math.PI * 2;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);

    // Brazo principal
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(cos * armLen, sin * armLen);
    ctx.stroke();

    // Ramas laterales del brazo (a 2/3 del centro)
    const bx = cos * armLen * 0.66;
    const by = sin * armLen * 0.66;
    const perp = angle + Math.PI / 2;
    const pcos = Math.cos(perp);
    const psin = Math.sin(perp);
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.lineTo(bx + pcos * branchLen, by + psin * branchLen);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.lineTo(bx - pcos * branchLen, by - psin * branchLen);
    ctx.stroke();

    // Punta del brazo (pequeña rama en V)
    const tx = cos * armLen;
    const ty = sin * armLen;
    ctx.beginPath();
    ctx.moveTo(tx, ty);
    ctx.lineTo(tx - cos * branchLen * 0.7 + pcos * branchLen * 0.5, ty - sin * branchLen * 0.7 + psin * branchLen * 0.5);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(tx, ty);
    ctx.lineTo(tx - cos * branchLen * 0.7 - pcos * branchLen * 0.5, ty - sin * branchLen * 0.7 - psin * branchLen * 0.5);
    ctx.stroke();
  }

  // Núcleo central
  ctx.beginPath();
  ctx.arc(0, 0, Math.max(0.8, radius * 0.18), 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

export const SnowfallEffect: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const flakesRef = useRef<Snowflake[]>([]);
  const frameRef = useRef<number>(0);

  useEffect(() => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const lowPerf = isLowPerformanceMode();
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const initFlakes = (w: number, h: number) => {
      const count = reducedMotion || lowPerf ? SNOW_COUNT_LOW : SNOW_COUNT;
      flakesRef.current = Array.from({ length: count }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        radius: Math.random() * 2.6 + 1.2,
        speed: Math.random() * 0.9 + 0.35,
        drift: Math.random() * 0.6 + 0.2,
        phase: Math.random() * Math.PI * 2,
        alpha: Math.random() * 0.6 + 0.3,
        rotSpeed: (Math.random() - 0.5) * 0.02,
        rotation: Math.random() * Math.PI * 2,
      }));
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
      if (flakesRef.current.length === 0) initFlakes(w, h);
    };

    resize();
    window.addEventListener('resize', resize);

    const draw = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      ctx.clearRect(0, 0, w, h);

      for (const f of flakesRef.current) {
        f.phase += 0.012;
        f.rotation += f.rotSpeed;
        f.y += f.speed;
        f.x += Math.sin(f.phase) * f.drift;

        if (f.y > h + 6) {
          f.y = -6;
          f.x = Math.random() * w;
        }
        if (f.x > w + 6) f.x = -6;
        if (f.x < -6) f.x = w + 6;

        drawSnowflake(ctx, f.x, f.y, f.radius, f.rotation, f.alpha);
      }

      frameRef.current = requestAnimationFrame(draw);
    };

    draw();

    return () => {
      cancelAnimationFrame(frameRef.current);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 z-[60] pointer-events-none"
      aria-hidden
    />
  );
};
