import React, { useEffect, useRef } from 'react';
import spritesheetWebp from '../assets/meta-bot/spritesheet.webp';
import { META_BOT_SPRITE } from '../config/metaBotSprite';

interface MetaBotSpriteProps {
  className?: string;
  /** Play sprite loop; when false, holds first frame */
  playing?: boolean;
  /** Container height (width follows aspect ratio unless fillContainer) */
  maxHeight?: string;
  /** Scale sprite to fill the container box */
  fillContainer?: boolean;
  /** Fill width and anchor to one edge (may crop the other) */
  alignBottom?: boolean;
  /** With alignBottom, anchor to top edge instead (crops bottom) */
  anchor?: 'top' | 'bottom';
  /** Visual zoom from bottom anchor (layout stays stable) */
  visualScale?: number;
}

const SPRITE_COLS = 6;
const SHEET_SCALE = 0.5;

export const MetaBotSprite: React.FC<MetaBotSpriteProps> = ({
  className = '',
  playing = true,
  maxHeight = '100%',
  fillContainer = false,
  alignBottom = false,
  anchor = 'bottom',
  visualScale = 1,
}) => {
  const wrapRef = useRef<HTMLDivElement>(null);
  const spriteRef = useRef<HTMLDivElement>(null);
  const layoutRef = useRef({ fw: 0, fh: 0, sheetW: 0, sheetH: 0 });

  const firstFrame = META_BOT_SPRITE.frames[0];
  const aspect = firstFrame ? firstFrame.w / firstFrame.h : 1.35;

  useEffect(() => {
    const wrap = wrapRef.current;
    const el = spriteRef.current;
    if (!wrap || !el || META_BOT_SPRITE.frames.length === 0 || !firstFrame) return;

    let frameIndex = 0;
    let elapsed = 0;
    let raf = 0;
    let last = performance.now();

    const srcW = firstFrame.w * SHEET_SCALE;
    const srcH = firstFrame.h * SHEET_SCALE;

    const setFrame = (index: number) => {
      const { fw, fh } = layoutRef.current;
      if (fw <= 0 || fh <= 0) return;

      const col = index % SPRITE_COLS;
      const row = Math.floor(index / SPRITE_COLS);
      el.style.backgroundPosition = `${-col * fw}px ${-row * fh}px`;
    };

    const updateLayout = () => {
      const rect = wrap.getBoundingClientRect();
      if (srcW <= 0 || srcH <= 0 || rect.height < 2) return;

      let displayScale: number;
      if (alignBottom && rect.width >= 2) {
        displayScale = (rect.width / srcW) * visualScale;
      } else if (fillContainer && rect.width >= 2) {
        displayScale = Math.min(rect.height / srcH, rect.width / srcW) * visualScale;
      } else {
        displayScale = (rect.height / srcH) * visualScale;
      }

      const fw = srcW * displayScale;
      const fh = srcH * displayScale;
      layoutRef.current = {
        fw,
        fh,
        sheetW: META_BOT_SPRITE.sheetWidth * SHEET_SCALE * displayScale,
        sheetH: META_BOT_SPRITE.sheetHeight * SHEET_SCALE * displayScale,
      };

      el.style.width = `${fw}px`;
      el.style.height = `${fh}px`;
      el.style.backgroundSize = `${layoutRef.current.sheetW}px ${layoutRef.current.sheetH}px`;
      el.style.transformOrigin = 'bottom center';
      el.style.transform = '';
      setFrame(frameIndex);
    };

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);

      if (!playing) {
        if (frameIndex !== 0) {
          frameIndex = 0;
          elapsed = 0;
          setFrame(0);
        }
        return;
      }

      const delta = now - last;
      last = now;
      if (delta <= 0) return;

      elapsed += delta;
      const duration = META_BOT_SPRITE.frames[frameIndex]?.durationMs ?? 79;
      if (elapsed < duration) return;

      elapsed -= duration;
      frameIndex = (frameIndex + 1) % META_BOT_SPRITE.frames.length;
      setFrame(frameIndex);
    };

    updateLayout();
    setFrame(0);
    raf = requestAnimationFrame(tick);

    const resizeObserver = new ResizeObserver(updateLayout);
    resizeObserver.observe(wrap);

    return () => {
      cancelAnimationFrame(raf);
      resizeObserver.disconnect();
    };
  }, [playing, fillContainer, alignBottom, anchor, visualScale, firstFrame]);

  return (
    <div
      ref={wrapRef}
      className={`flex ${anchor === 'top' ? 'items-start' : 'items-end'} justify-center overflow-hidden ${className}`.trim()}
      style={{
        maxHeight,
        height: maxHeight === '100%' ? '100%' : maxHeight,
        width: fillContainer ? '100%' : 'auto',
        aspectRatio: fillContainer ? undefined : String(aspect),
      }}
    >
      <div
        ref={spriteRef}
        aria-hidden
        data-mcm-metabot-sprite=""
        className="block shrink-0 bg-no-repeat"
        style={{
          backgroundImage: `url(${spritesheetWebp})`,
          willChange: 'background-position',
        }}
      />
    </div>
  );
};
