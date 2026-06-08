import React, { useMemo } from 'react';
import mcmIcon from '../../assets/mcm-icon.png';
import { usePerformanceMode } from '../../hooks/usePerformanceMode';

const FILTER_ID = 'mcm-logo-lightning-glow';
const MAIN_BOLT_COUNT = 10;

interface Point {
  x: number;
  y: number;
}

interface LightningBolt {
  angle: number;
  main: string;
  branch?: string;
  flickerDelay: number;
  flickerDuration: number;
  lengthScale: number;
}

interface McmLogoRadiantProps {
  size?: number;
  className?: string;
  alt?: string;
}

function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

function buildLightningPoints(
  seed: number,
  length: number,
  segments: number,
  origin: Point = { x: 0, y: 0 }
): Point[] {
  const rnd = seededRandom(seed);
  const points: Point[] = [origin];
  let x = origin.x;
  let y = origin.y;
  const step = length / segments;

  for (let i = 0; i < segments; i += 1) {
    const t = (i + 1) / segments;
    const jitter = 2.2 + t * 3.8;
    x += (rnd() - 0.5) * jitter * 2.4;
    y -= step * (0.78 + rnd() * 0.38);
    points.push({ x, y });
  }

  return points;
}

function pointsToPath(points: Point[]): string {
  return points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(2)} ${p.y.toFixed(2)}`)
    .join(' ');
}

function buildBranchPath(
  seed: number,
  from: Point,
  length: number,
  tiltDeg: number
): string {
  const rad = (tiltDeg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const rotated = buildLightningPoints(seed, length, 4, { x: 0, y: 0 }).slice(1);
  const points = [
    from,
    ...rotated.map((p) => ({
      x: from.x + p.x * cos - p.y * sin,
      y: from.y + p.x * sin + p.y * cos,
    })),
  ];
  return pointsToPath(points);
}

function buildBolts(): LightningBolt[] {
  const angles = [4, 31, 58, 86, 118, 149, 191, 224, 262, 301, 334, 356];
  return Array.from({ length: MAIN_BOLT_COUNT }, (_, i) => {
    const angle = angles[i * 2 % angles.length] + (i % 3) * 2;
    const length = 34 + (i % 4) * 5 + (i % 2) * 3;
    const mainPoints = buildLightningPoints(900 + i * 131, length, 7);
    const midIdx = 3 + (i % 2);
    const branch =
      i % 3 !== 1
        ? buildBranchPath(
            2000 + i * 77,
            mainPoints[midIdx] ?? mainPoints[Math.floor(mainPoints.length / 2)],
            length * (0.28 + (i % 3) * 0.06),
            i % 2 === 0 ? 28 + i * 3 : -32 - i * 2
          )
        : undefined;

    return {
      angle,
      main: pointsToPath(mainPoints),
      branch,
      flickerDelay: -(i * 3.4 + (i % 4) * 1.8),
      flickerDuration: 14 + (i % 5) * 3.5,
      lengthScale: 0.92 + (i % 3) * 0.06,
    };
  });
}

function LightningRaysSvg() {
  const bolts = useMemo(() => buildBolts(), []);

  return (
    <svg
      className="mcm-logo-lightning-svg"
      viewBox="-52 -52 104 104"
      aria-hidden
      focusable="false"
    >
      <defs>
        <filter
          id={FILTER_ID}
          x="-80%"
          y="-80%"
          width="260%"
          height="260%"
          colorInterpolationFilters="sRGB"
        >
          <feGaussianBlur in="SourceGraphic" stdDeviation="1.35" result="blur" />
          <feColorMatrix
            in="blur"
            type="matrix"
            values="
              0 0 0 0 0.08
              0 0 0 0 0.75
              0 0 0 0 0.95
              0 0 0 0.85 0"
            result="cyanGlow"
          />
          <feGaussianBlur in="SourceGraphic" stdDeviation="0.35" result="coreBlur" />
          <feMerge>
            <feMergeNode in="cyanGlow" />
            <feMergeNode in="coreBlur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <linearGradient id="mcm-bolt-grad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#f8fafc" stopOpacity="1" />
          <stop offset="18%" stopColor="#a5f3fc" stopOpacity="0.95" />
          <stop offset="55%" stopColor="#22d3ee" stopOpacity="0.75" />
          <stop offset="100%" stopColor="#a855f7" stopOpacity="0" />
        </linearGradient>
        <radialGradient id="mcm-bolt-origin" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
          <stop offset="45%" stopColor="#22d3ee" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#a855f7" stopOpacity="0" />
        </radialGradient>
      </defs>

      <circle className="mcm-logo-lightning-core" cx="0" cy="0" r="5.5" fill="url(#mcm-bolt-origin)" />

      {bolts.map((bolt, i) => (
        <g
          key={i}
          className="mcm-logo-bolt-group"
          transform={`rotate(${bolt.angle}) scale(${bolt.lengthScale})`}
          style={
            {
              '--bolt-cycle': `${bolt.flickerDuration}s`,
              '--bolt-strike-delay': `${bolt.flickerDelay}s`,
            } as React.CSSProperties
          }
        >
          <path
            d={bolt.main}
            className="mcm-logo-bolt mcm-logo-bolt-aura"
            filter={`url(#${FILTER_ID})`}
          />
          <path d={bolt.main} className="mcm-logo-bolt mcm-logo-bolt-body" />
          <path d={bolt.main} className="mcm-logo-bolt mcm-logo-bolt-core" />
          {bolt.branch && (
            <>
              <path
                d={bolt.branch}
                className="mcm-logo-bolt mcm-logo-bolt-aura mcm-logo-bolt-branch"
                filter={`url(#${FILTER_ID})`}
              />
              <path d={bolt.branch} className="mcm-logo-bolt mcm-logo-bolt-body mcm-logo-bolt-branch" />
              <path d={bolt.branch} className="mcm-logo-bolt mcm-logo-bolt-core mcm-logo-bolt-branch" />
            </>
          )}
        </g>
      ))}
    </svg>
  );
}

export function McmLogoRadiant({
  size = 64,
  className = '',
  alt = 'Cripto Machine',
}: McmLogoRadiantProps) {
  const { isLow } = usePerformanceMode();
  const animated = !isLow;

  return (
    <div
      className={`mcm-logo-radiant relative inline-flex items-center justify-center ${className}`}
      style={
        {
          width: size,
          height: size,
          '--logo-radiant-size': `${size}px`,
        } as React.CSSProperties
      }
    >
      {animated && <div className="mcm-logo-radiant-halo" aria-hidden />}

      <div className={`mcm-logo-radiant-assembly${animated ? ' mcm-logo-radiant-glow' : ''}`}>
        {animated && (
          <div className="mcm-logo-radiant-lightning" aria-hidden>
            <LightningRaysSvg />
          </div>
        )}

        <img
          src={mcmIcon}
          alt={alt}
          width={size}
          height={size}
          draggable={false}
          className="rounded-2xl object-cover shrink-0 relative z-10"
        />
      </div>
    </div>
  );
}
