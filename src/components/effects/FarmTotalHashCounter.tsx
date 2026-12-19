import React, { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { ASIC } from '../../types';
import { HudFrame } from '../ui/HudFrame';
import {
  HASH_DECIMALS,
  HASH_MAX,
  HASH_TICK_MS,
  computeHashAccumulator,
  splitHashCounter,
} from '../../utils/hashAccumulator';

const HASH_FRAC_DIGITS = 5;

const PARTICLE_COLORS: [string, string, string] = ['34, 211, 238', '52, 211, 153', '129, 140, 248'];

interface FarmTotalHashCounterProps {
  asics: ASIC[];
  className?: string;
}

export const FarmTotalHashCounter: React.FC<FarmTotalHashCounterProps> = ({
  asics,
  className = '',
}) => {
  const { t } = useTranslation();
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), HASH_TICK_MS);
    return () => clearInterval(id);
  }, []);

  const totals = useMemo(() => {
    const active = asics.filter((m) => m.status === 'active');
    if (active.length === 0) {
      return {
        totalMcmPending: 0,
        totalDaily: 0,
        totalHash: 0,
        fillPct: 0,
        isComplete: false,
        totalMcmPerSecond: 0,
        activeCount: 0,
      };
    }

    let totalMcmPending = 0;
    let totalDaily = 0;
    let totalHash = 0;
    let totalMcmPerSecond = 0;
    let claimableCount = 0;

    for (const m of active) {
      const snap = computeHashAccumulator(m.lastClaim, m.production, now, true);
      totalMcmPending += snap.mcmPending;
      totalDaily += m.production;
      totalHash += snap.hashCount;
      totalMcmPerSecond += snap.mcmPerSecond;
      if (snap.isComplete) claimableCount += 1;
    }

    const fillPct = totalDaily > 0 ? Math.min(100, (totalMcmPending / totalDaily) * 100) : 0;
    const isComplete = claimableCount === active.length;

    return {
      totalMcmPending,
      totalDaily,
      totalHash,
      fillPct,
      isComplete,
      totalMcmPerSecond,
      activeCount: active.length,
    };
  }, [asics, now]);

  const hashParts = splitHashCounter(totals.totalHash);
  const mcmParts = splitHashCounter(totals.totalMcmPending);
  const ticks = Array.from({ length: HASH_MAX + 1 }, (_, i) => i);

  return (
    <HudFrame
      variant="inline"
      accent="cyan"
      decor={false}
      className={`min-w-0 flex-1 ${className}`}
      surfaceClassName="px-2 py-1 sm:px-3 sm:py-1.5"
    >
      <div className="flex flex-col min-w-0" aria-label={t('farm.totalHashAria')}>
      <div className="flex items-center justify-between gap-1 mb-0.5 sm:mb-1 min-w-0">
        <span className="text-[7px] sm:text-[8px] font-mono uppercase tracking-wider text-slate-500 truncate">
          <span className="sm:hidden">{t('farm.totalHashRewardShort')}</span>
          <span className="hidden sm:inline">{t('farm.totalHashRewardLabel')}</span>
        </span>
        <span
          className={`text-[7px] sm:text-[8px] font-mono shrink-0 ${
            totals.isComplete ? 'text-emerald-400' : 'text-slate-500'
          }`}
        >
          {totals.isComplete
            ? t('farm.totalHashReady')
            : totals.activeCount === 0
              ? '0%'
              : `${(100 - totals.fillPct).toFixed(0)}%`}
        </span>
      </div>

      <div className="flex items-center gap-1.5 sm:gap-2 min-w-0 w-full">
        <div className="font-display font-bold text-xs sm:text-sm leading-none tabular-nums flex items-baseline shrink-0">
          <span className={totals.isComplete ? 'text-emerald-400' : 'text-cyan-400'}>
            {hashParts.intPart}
          </span>
          <span className="text-slate-500 font-mono text-[9px] sm:text-[10px]">.</span>
          <span className="text-[9px] sm:text-[10px] font-mono text-cyan-400/80 tabular-nums">
            {hashParts.fracPart.slice(0, HASH_FRAC_DIGITS)}
          </span>
        </div>

        <div className="flex-1 min-w-0">
          <div className="relative h-1.5 sm:h-2 rounded-full bg-slate-800/90 border border-slate-700/50 overflow-hidden">
            <div
              className="absolute inset-y-0 left-0 rounded-full transition-[width] duration-100 ease-linear"
              style={{
                width: `${totals.fillPct}%`,
                background: totals.isComplete
                  ? 'linear-gradient(90deg, rgb(52,211,153), rgb(34,211,238))'
                  : `linear-gradient(90deg, rgb(${PARTICLE_COLORS[0]}), rgb(${PARTICLE_COLORS[1]}))`,
              }}
            />
            {ticks.map((n) => (
              <div
                key={n}
                className="absolute top-0 bottom-0 w-px bg-black/20"
                style={{ left: `${(n / HASH_MAX) * 100}%` }}
                aria-hidden
              />
            ))}
          </div>
          <p className="text-[7px] sm:text-[8px] font-mono text-slate-500 tabular-nums mt-0.5 truncate">
            <span className="text-cyan-400/90">{mcmParts.intPart}</span>.
            <span className="text-cyan-400/70">{mcmParts.fracPart.slice(0, 2)}</span>
            <span className="text-slate-600"> MCM</span>
            {!totals.isComplete && totals.totalMcmPerSecond > 0 && (
              <span className="text-emerald-500/80 ml-1 whitespace-nowrap">
                +{totals.totalMcmPerSecond.toFixed(HASH_DECIMALS)} MCM/s
              </span>
            )}
          </p>
        </div>
      </div>
      </div>
    </HudFrame>
  );
};
