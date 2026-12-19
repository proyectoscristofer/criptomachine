import { useEffect, useRef, useState } from 'react';

/** Simulates GTA-style loading progress until `ready`, then completes to 100%. */
export function useLoadingProgress(ready: boolean, minDurationMs = 1200): number {
  const [progress, setProgress] = useState(0);
  const startedAtRef = useRef(performance.now());

  useEffect(() => {
    startedAtRef.current = performance.now();
    setProgress(0);
  }, [minDurationMs]);

  useEffect(() => {
    let frameId = 0;

    const tick = (now: number) => {
      const elapsed = now - startedAtRef.current;
      const timeRatio = Math.min(1, elapsed / minDurationMs);

      if (!ready) {
        const capped = Math.min(92, timeRatio * 88 + Math.sin(elapsed / 280) * 2);
        setProgress((prev) => Math.max(prev, Math.max(0, capped)));
        frameId = requestAnimationFrame(tick);
        return;
      }

      const finishElapsed = elapsed - minDurationMs;
      const finishRatio = Math.min(1, Math.max(0, finishElapsed / 450));
      const next = 92 + finishRatio * 8;
      setProgress((prev) => Math.max(prev, next));
      if (finishRatio < 1) {
        frameId = requestAnimationFrame(tick);
      }
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [ready, minDurationMs]);

  return Math.min(100, Math.round(progress));
}
