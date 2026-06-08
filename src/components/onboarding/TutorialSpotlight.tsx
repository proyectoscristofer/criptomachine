import React, { useCallback, useEffect, useState } from 'react';

export interface SpotlightRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

const PAD = 10;
const HIGHLIGHT_CLASS = 'mcm-tutorial-highlight';

export function findTutorialTarget(targetId: string): HTMLElement | null {
  const selectors = [
    `[data-mcm-tutorial-target="${targetId}"]`,
    `.mcm-dash-bottom-nav [data-mcm-tutorial-target="${targetId}"]`,
    `.mcm-dash-tabs-horizontal [data-mcm-tutorial-target="${targetId}"]`,
    `.mcm-dash-sidebar [data-mcm-tutorial-target="${targetId}"]`,
  ];

  for (const selector of selectors) {
    const nodes = document.querySelectorAll<HTMLElement>(selector);
    for (const node of nodes) {
      const rect = node.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) return node;
    }
  }
  return null;
}

function measureTarget(el: HTMLElement | null): SpotlightRect | null {
  if (!el) return null;
  const rect = el.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return null;
  return {
    top: Math.max(0, rect.top - PAD),
    left: Math.max(0, rect.left - PAD),
    width: rect.width + PAD * 2,
    height: rect.height + PAD * 2,
  };
}

interface TutorialSpotlightProps {
  targetId: string;
  active: boolean;
}

export const TutorialSpotlight: React.FC<TutorialSpotlightProps> = ({ targetId, active }) => {
  const [hole, setHole] = useState<SpotlightRect | null>(null);

  const update = useCallback(() => {
    if (!active) {
      setHole(null);
      return;
    }
    document.querySelectorAll(`.${HIGHLIGHT_CLASS}`).forEach((el) => {
      el.classList.remove(HIGHLIGHT_CLASS);
    });

    const target = findTutorialTarget(targetId);
    if (target) {
      target.classList.add(HIGHLIGHT_CLASS);
    }
    setHole(measureTarget(target));
  }, [active, targetId]);

  useEffect(() => {
    if (!active) return;
    update();
    const t1 = window.setTimeout(update, 80);
    const t2 = window.setTimeout(update, 280);

    window.addEventListener('resize', update);
    window.addEventListener('scroll', update, true);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.removeEventListener('resize', update);
      window.removeEventListener('scroll', update, true);
      document.querySelectorAll(`.${HIGHLIGHT_CLASS}`).forEach((el) => {
        el.classList.remove(HIGHLIGHT_CLASS);
      });
    };
  }, [active, update]);

  if (!active || !hole) return null;

  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const { top, left, width, height } = hole;
  const right = left + width;
  const bottom = top + height;

  return (
    <div className="mcm-tutorial-spotlight fixed inset-0 z-[270] pointer-events-none" aria-hidden>
      <div className="mcm-tutorial-spotlight-ring" style={{ top, left, width, height }} />

      <div className="mcm-tutorial-spotlight-shade" style={{ top: 0, left: 0, width: vw, height: top }} />
      <div
        className="mcm-tutorial-spotlight-shade"
        style={{ top: bottom, left: 0, width: vw, height: Math.max(0, vh - bottom) }}
      />
      <div
        className="mcm-tutorial-spotlight-shade"
        style={{ top, left: 0, width: left, height }}
      />
      <div
        className="mcm-tutorial-spotlight-shade"
        style={{ top, left: right, width: Math.max(0, vw - right), height }}
      />
    </div>
  );
};
