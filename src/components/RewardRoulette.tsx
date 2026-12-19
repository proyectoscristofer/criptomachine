import React, { useLayoutEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import { Badge } from './ui/Badge';
import { useSound } from '../context/SoundContext';
import {
  ROULETTE_ITEM_STRIDE,
  ROULETTE_ITEM_WIDTH_PX,
  ROULETTE_WIN_INDEX,
  calcRouletteTranslateX,
  type LootRouletteStripItem,
} from '../utils/lootRouletteStrip';

const FRAGMENT_RARITY: Record<number, 'cyan' | 'purple' | 'amber'> = {
  1: 'cyan',
  2: 'cyan',
  3: 'purple',
  4: 'purple',
  5: 'amber',
};

const SPIN_DURATION_MS = 6200;
const SPIN_EASING = 'cubic-bezier(0.04, 0.78, 0.08, 1)';
const LAND_CELEBRATION_MS = 1100;
const EPIC_LAND_CELEBRATION_MS = 1600;

function kindBadge(kind: LootRouletteStripItem['kind'], tier: number): { text: string; variant: 'cyan' | 'purple' | 'amber' } {
  if (kind === 'box') return { text: 'BOX', variant: 'purple' };
  if (kind === 'machine') return { text: 'ASIC', variant: 'amber' };
  return { text: `EVO ${tier}`, variant: FRAGMENT_RARITY[tier] ?? 'cyan' };
}

function isEpicWin(tier: number, kind: LootRouletteStripItem['kind']): boolean {
  return kind === 'machine' || kind === 'box' || tier >= 4;
}

function readTranslateX(el: HTMLElement): number {
  const t = getComputedStyle(el).transform;
  if (!t || t === 'none') return 0;
  return new DOMMatrix(t).m41;
}

export interface RewardRouletteProps {
  items: LootRouletteStripItem[];
  winnerId: string;
  glowRgb: string;
  winnerTier?: number;
  winnerKind?: LootRouletteStripItem['kind'];
  onComplete: () => void;
}

export const RewardRoulette: React.FC<RewardRouletteProps> = ({
  items,
  winnerId,
  glowRgb,
  winnerTier = 1,
  winnerKind = 'fragment',
  onComplete,
}) => {
  const viewportRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLUListElement>(null);
  const pointerRef = useRef<HTMLDivElement>(null);
  const celebrationTimer = useRef<number | null>(null);
  const spinAnimRef = useRef<Animation | null>(null);
  const tickFrameRef = useRef<number | null>(null);
  const lastTickIndex = useRef(-1);
  const landedRef = useRef(false);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;
  const { play } = useSound();
  const reduceMotion = useReducedMotion();
  const [phase, setPhase] = useState<'idle' | 'spinning' | 'landed'>('idle');
  const epic = isEpicWin(winnerTier, winnerKind);

  const pulsePointer = () => {
    const el = pointerRef.current;
    if (!el) return;
    el.classList.remove('mcm-box-roulette__pointer--tick');
    void el.offsetWidth;
    el.classList.add('mcm-box-roulette__pointer--tick');
  };

  const handleLand = () => {
    if (landedRef.current) return;
    landedRef.current = true;
    setPhase('landed');
    if (epic) {
      void play('evolution');
    } else {
      void play('purchase');
    }
    const delay = epic ? EPIC_LAND_CELEBRATION_MS : LAND_CELEBRATION_MS;
    celebrationTimer.current = window.setTimeout(() => onCompleteRef.current(), delay);
  };

  useLayoutEffect(() => {
    landedRef.current = false;
    lastTickIndex.current = -1;
    setPhase('idle');

    if (celebrationTimer.current != null) {
      window.clearTimeout(celebrationTimer.current);
      celebrationTimer.current = null;
    }
    if (tickFrameRef.current != null) {
      cancelAnimationFrame(tickFrameRef.current);
      tickFrameRef.current = null;
    }
    spinAnimRef.current?.cancel();

    const runSpin = () => {
      const viewport = viewportRef.current;
      const track = trackRef.current;
      if (!viewport || !track) return;

      const width = viewport.clientWidth;
      if (width < 16) return false;

      const finalX = calcRouletteTranslateX(width, ROULETTE_WIN_INDEX);
      const startX = finalX + ROULETTE_ITEM_STRIDE * 12;

      track.style.transform = `translate3d(${startX}px, 0, 0)`;

      if (reduceMotion) {
        track.style.transform = `translate3d(${finalX}px, 0, 0)`;
        setPhase('landed');
        celebrationTimer.current = window.setTimeout(() => onCompleteRef.current(), 350);
        return true;
      }

      setPhase('spinning');

      const anim = track.animate(
        [
          { transform: `translate3d(${startX}px, 0, 0)` },
          { transform: `translate3d(${finalX}px, 0, 0)` },
        ],
        {
          duration: SPIN_DURATION_MS,
          easing: SPIN_EASING,
          fill: 'forwards',
        }
      );
      spinAnimRef.current = anim;

      const tick = () => {
        if (anim.playState !== 'running') return;
        const x = readTranslateX(track);
        const center = width / 2;
        const index = Math.round((center - x - ROULETTE_ITEM_WIDTH_PX / 2) / ROULETTE_ITEM_STRIDE);
        if (index !== lastTickIndex.current && index >= 0 && index < items.length) {
          lastTickIndex.current = index;
          pulsePointer();
          void play('hover');
        }
        tickFrameRef.current = requestAnimationFrame(tick);
      };
      tickFrameRef.current = requestAnimationFrame(tick);

      anim.onfinish = () => {
        if (tickFrameRef.current != null) {
          cancelAnimationFrame(tickFrameRef.current);
          tickFrameRef.current = null;
        }
        track.style.transform = `translate3d(${finalX}px, 0, 0)`;
        handleLand();
      };

      return true;
    };

    let resizeObserver: ResizeObserver | null = null;
    let rafBoot = 0;

    const boot = () => {
      if (runSpin()) return;
      resizeObserver = new ResizeObserver(() => {
        if (runSpin()) {
          resizeObserver?.disconnect();
          resizeObserver = null;
        }
      });
      if (viewportRef.current) resizeObserver.observe(viewportRef.current);
    };

    rafBoot = requestAnimationFrame(boot);

    return () => {
      cancelAnimationFrame(rafBoot);
      resizeObserver?.disconnect();
      spinAnimRef.current?.cancel();
      if (tickFrameRef.current != null) cancelAnimationFrame(tickFrameRef.current);
      if (celebrationTimer.current != null) window.clearTimeout(celebrationTimer.current);
    };
  }, [reduceMotion, winnerId, items.length, epic]);

  const rouletteClass = [
    'mcm-box-roulette relative z-10 px-2 sm:px-4 pb-2',
    phase === 'spinning' ? 'mcm-box-roulette--spinning' : '',
    phase === 'landed' ? 'mcm-box-roulette--landed' : '',
    phase === 'landed' && epic ? 'mcm-box-roulette--epic-win' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div
      className={rouletteClass}
      style={{ ['--flash-rgb' as string]: glowRgb } as React.CSSProperties}
    >
      <div className="mcm-box-roulette__ambient" aria-hidden />
      <div className="mcm-box-roulette__speed-lines" aria-hidden />

      <div
        ref={pointerRef}
        className={`mcm-box-roulette__pointer ${phase === 'spinning' ? 'mcm-box-roulette__pointer--active' : ''}`}
        aria-hidden
      >
        <span className="mcm-box-roulette__pointer-line mcm-box-roulette__pointer-line--top" />
        <span className="mcm-box-roulette__pointer-line mcm-box-roulette__pointer-line--bottom" />
        <span className="mcm-box-roulette__pointer-glow" />
        <span className="mcm-box-roulette__pointer-diamond" />
      </div>

      <div
        ref={viewportRef}
        className="mcm-box-roulette__viewport overflow-hidden rounded-xl border border-white/10 bg-black/50"
      >
        <div className="mcm-box-roulette__scanline" aria-hidden />
        <div className="mcm-box-roulette__fade mcm-box-roulette__fade--left" aria-hidden />
        <div className="mcm-box-roulette__fade mcm-box-roulette__fade--right" aria-hidden />
        <div className="mcm-box-roulette__land-flash" aria-hidden />

        <ul
          ref={trackRef}
          className={`mcm-box-roulette__track flex items-stretch py-3 ${phase === 'spinning' ? 'mcm-box-roulette__track--spinning' : ''}`}
          style={{ gap: 8, willChange: 'transform' }}
        >
          {items.map((item, i) => {
            const isWinner = i === ROULETTE_WIN_INDEX;
            const badge = kindBadge(item.kind, item.tier);
            const itemEpic = isWinner && phase === 'landed' && epic;
            return (
              <li
                key={`${item.id}-${i}`}
                className={[
                  'mcm-box-roulette__item shrink-0 rounded-lg overflow-hidden border bg-black/60',
                  isWinner ? 'mcm-box-roulette__item--winner border-amber-400/50' : 'border-white/10',
                  isWinner && phase === 'landed' ? 'mcm-box-roulette__item--landed' : '',
                  itemEpic ? 'mcm-box-roulette__item--epic' : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
                style={{ width: ROULETTE_ITEM_WIDTH_PX }}
              >
                <div className="relative">
                  <img
                    src={item.imageSrc}
                    alt=""
                    className={`w-full object-cover ${item.kind === 'box' ? 'aspect-square p-2' : 'aspect-[3/4]'}`}
                    draggable={false}
                  />
                  {isWinner && phase === 'landed' && (
                    <>
                      <span className="mcm-box-roulette__winner-shine" aria-hidden />
                      <span className="mcm-box-roulette__winner-burst" aria-hidden />
                    </>
                  )}
                </div>
                <div className="px-1 py-1 border-t border-white/10 bg-black/80">
                  <Badge variant={badge.variant} className="text-[6px] px-1 py-0">
                    {badge.text}
                  </Badge>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
};
