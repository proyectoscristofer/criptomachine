import React, { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  HASH_DECIMALS,
  HASH_MAX,
  HASH_TICK_MS,
  computeHashAccumulator,
  splitHashCounter,
} from '../../utils/hashAccumulator';

interface HashDayCounterProps {
  lastClaim: number;
  dailyProduction: number;
  active?: boolean;
  particleColors: [string, string, string];
  size?: 'xs' | 'sm' | 'md';
}

const sizeStyles = {
  xs: {
    wrap: 'mt-1',
    headerMb: 'mb-0.5',
    label: 'text-[8px]',
    status: 'text-[8px]',
    gap: 'gap-2',
    colMin: 'min-w-[4.25rem]',
    int: 'text-lg',
    frac: 'text-xs',
    max: 'text-[7px] mt-0.5',
    tick: 'text-[8px]',
    tickMb: 'mb-0.5',
    bar: 'h-1.5',
    footerMt: 'mt-0.5',
    mcm: 'text-[8px]',
    rate: 'text-[7px]',
  },
  sm: {
    wrap: 'mt-3',
    headerMb: 'mb-2',
    label: 'text-[9px]',
    status: 'text-[10px]',
    gap: 'gap-3',
    colMin: 'min-w-[5.5rem] sm:min-w-[6.5rem]',
    int: 'text-2xl',
    frac: 'text-sm',
    max: 'text-[8px] mt-1',
    tick: 'text-[11px]',
    tickMb: 'mb-1.5',
    bar: 'h-2.5',
    footerMt: 'mt-1.5',
    mcm: 'text-[9px]',
    rate: 'text-[8px]',
  },
  md: {
    wrap: 'mt-2',
    headerMb: 'mb-2',
    label: 'text-[9px]',
    status: 'text-[10px]',
    gap: 'gap-3',
    colMin: 'min-w-[5.5rem] sm:min-w-[6.5rem]',
    int: 'text-4xl',
    frac: 'text-xl',
    max: 'text-[8px] mt-1',
    tick: 'text-[11px]',
    tickMb: 'mb-1.5',
    bar: 'h-2.5',
    footerMt: 'mt-1.5',
    mcm: 'text-[9px]',
    rate: 'text-[8px]',
  },
} as const;

const DecimalDigits: React.FC<{
  digits: string;
  highlight?: boolean;
  className?: string;
}> = ({ digits, highlight, className = '' }) => (
  <span className={`inline-flex tabular-nums ${className}`} aria-hidden>
    {digits.split('').map((digit, i) => (
      <span
        key={i}
        className={`inline-block min-w-[0.55em] text-center transition-colors duration-150 ${
          highlight ? 'text-cyan-400' : 'text-slate-400'
        }`}
      >
        {digit}
      </span>
    ))}
  </span>
);

export const HashDayCounter: React.FC<HashDayCounterProps> = ({
  lastClaim,
  dailyProduction,
  active = true,
  particleColors,
  size = 'sm',
}) => {
  const { t } = useTranslation();
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    if (!active) return;
    const id = window.setInterval(() => setNow(Date.now()), HASH_TICK_MS);
    return () => clearInterval(id);
  }, [active]);

  const snap = useMemo(
    () => computeHashAccumulator(lastClaim, dailyProduction, now, active),
    [lastClaim, dailyProduction, now, active]
  );

  const hashParts = useMemo(() => splitHashCounter(snap.hashCount), [snap.hashCount]);
  const mcmParts = useMemo(() => splitHashCounter(snap.mcmPending), [snap.mcmPending]);
  const ticks = useMemo(() => Array.from({ length: HASH_MAX + 1 }, (_, i) => i), []);
  const s = sizeStyles[size];

  return (
    <div className={s.wrap}>
      <div className={`flex items-center justify-between gap-2 ${s.headerMb}`}>
        <span className={`${s.label} font-mono uppercase tracking-widest text-slate-500 shrink-0`}>
          {t('machine.card.hashAccumulating')}
        </span>
        <span
          className={`${s.status} font-mono text-right shrink-0 ${snap.isComplete ? 'text-emerald-400' : 'text-slate-500'}`}
        >
          {snap.isComplete
            ? t('machine.card.hashReady')
            : t('machine.card.hashRemaining', { pct: (100 - snap.fillPct).toFixed(1) })}
        </span>
      </div>

      <div className={`flex items-stretch ${s.gap}`}>
        <div className={`flex flex-col justify-center shrink-0 ${s.colMin}`}>
          <div className={`font-display font-bold leading-none tabular-nums flex items-baseline ${s.int}`}>
            <span className={snap.isComplete ? 'text-emerald-400' : 'text-cyan-400'}>
              {hashParts.intPart}
            </span>
            <span className={`text-slate-500 font-mono ${s.frac}`}>.</span>
            <DecimalDigits digits={hashParts.fracPart} highlight={!snap.isComplete} className={s.frac} />
          </div>
          <span className={`${s.max} text-slate-600 font-mono`}>/ {HASH_MAX}.000000</span>
        </div>

        <div className="flex-1 min-w-0">
          <div className={`flex justify-between items-end ${s.tickMb} px-0.5`}>
            {ticks.map((n) => {
              const reached = snap.hashCount >= n;
              const isCurrent = !snap.isComplete && snap.hashCount >= n && snap.hashCount < n + 1;
              return (
                <span
                  key={n}
                  className={`${s.tick} font-mono font-semibold tabular-nums transition-colors duration-300 ${
                    reached
                      ? snap.isComplete
                        ? 'text-emerald-400 scale-110 inline-block'
                        : isCurrent
                          ? 'text-cyan-300 scale-110 inline-block'
                          : 'text-cyan-400/80'
                      : 'text-slate-600 opacity-50'
                  }`}
                >
                  {n}
                </span>
              );
            })}
          </div>

          <div className={`relative ${s.bar} rounded-full bg-slate-800/90 border border-slate-700/50 overflow-hidden`}>
            <div
              className="absolute inset-y-0 left-0 rounded-full transition-[width] duration-100 ease-linear"
              style={{
                width: `${snap.fillPct}%`,
                background: snap.isComplete
                  ? 'linear-gradient(90deg, rgb(52,211,153), rgb(34,211,238))'
                  : `linear-gradient(90deg, rgb(${particleColors[0]}), rgb(${particleColors[1]}))`,
                boxShadow: snap.isComplete
                  ? '0 0 12px rgba(52,211,153,0.5)'
                  : `0 0 10px rgba(${particleColors[0]}, 0.35)`,
              }}
            />
            {ticks.map((n) => (
              <div
                key={n}
                className="absolute top-0 bottom-0 w-px bg-black/25"
                style={{ left: `${(n / HASH_MAX) * 100}%` }}
                aria-hidden
              />
            ))}
          </div>

          <div className={`${s.footerMt} flex flex-wrap items-baseline justify-between gap-x-1.5 gap-y-0`}>
            <p className={`${s.mcm} font-mono text-slate-500 tabular-nums flex items-baseline gap-0.5`}>
              <span className="text-cyan-400/90">{mcmParts.intPart}</span>
              <span>.</span>
              <DecimalDigits digits={mcmParts.fracPart} highlight={!snap.isComplete} className={s.mcm} />
              <span className="text-slate-600 ml-0.5">MCM</span>
            </p>
            {active && !snap.isComplete && (
              <p className={`${s.rate} font-mono text-emerald-500/80 tabular-nums`}>
                +{snap.mcmPerSecond.toFixed(HASH_DECIMALS)} MCM/s
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
