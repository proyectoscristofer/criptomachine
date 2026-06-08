import React, { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { MachineStatus } from '../../types';

interface MachineWorkingAnimationProps {
  status: MachineStatus;
  machineId: string;
}

const ACTIVE_LINES = [
  '> init ASIC_CORE v2.4... OK',
  '> connecting pool.mcm://mainnet',
  '> hash_rate: calibrating...',
  '> block_candidate: 0x7f3a9c2e...',
  '> nonce_search [████████░░] 82%',
  '> thermal: 58°C | fan: 3420 RPM',
  '> yield_stream +MCM/block verified',
  '> mempool_sync: 12ms latency',
  '> worker_thread #3: ACTIVE',
];

const MAINTENANCE_LINES = [
  '! ALERT: durability critical',
  '> pausing hash pipeline...',
  '> fan: reduced 1200 RPM',
  '> awaiting repair module',
];

const BROKEN_LINES = [
  'X KERNEL_PANIC: ASIC_HALT',
  'X fan_controller: OFFLINE',
  'X last_block: timeout',
];

function linesForStatus(status: MachineStatus): string[] {
  if (status === 'broken') return BROKEN_LINES;
  if (status === 'maintenance') return MAINTENANCE_LINES;
  return ACTIVE_LINES;
}

export const MachineWorkingAnimation: React.FC<MachineWorkingAnimationProps> = ({
  status,
  machineId,
}) => {
  const { t } = useTranslation();
  const pool = useMemo(() => linesForStatus(status), [status]);
  const [lineIndex, setLineIndex] = useState(0);
  const [visibleChars, setVisibleChars] = useState(0);

  const currentLine = pool[lineIndex % pool.length];
  const isActive = status === 'active';
  const isMaintenance = status === 'maintenance';
  const fanSpeed = isActive ? '0.55s' : isMaintenance ? '1.8s' : '0s';
  const fanOpacity = status === 'broken' ? 0.35 : 1;

  useEffect(() => {
    setLineIndex(0);
    setVisibleChars(0);
  }, [status, machineId]);

  useEffect(() => {
    if (visibleChars < currentLine.length) {
      const t = window.setTimeout(() => setVisibleChars((c) => c + 1), 22);
      return () => clearTimeout(t);
    }
    const t = window.setTimeout(() => {
      setLineIndex((i) => (i + 1) % pool.length);
      setVisibleChars(0);
    }, 1400);
    return () => clearTimeout(t);
  }, [visibleChars, currentLine, pool.length]);

  const accent = status === 'broken' ? '#f87171' : status === 'maintenance' ? '#fbbf24' : '#22d3ee';
  const cursorClass = isActive ? 'mcm-terminal-cursor' : '';

  return (
    <div
      className="relative mb-4 rounded-xl overflow-hidden border border-white/10 bg-black/50"
      aria-hidden
    >
      <div
        className="absolute inset-0 opacity-40 pointer-events-none mcm-work-scan"
        style={{
          background: `linear-gradient(180deg, ${accent}12 0%, transparent 40%)`,
        }}
      />

      <div className="relative flex gap-3 p-3">
        {/* Ventilador / cooler */}
        <div
          className="relative shrink-0 w-16 h-16 flex items-center justify-center rounded-lg border border-white/10 bg-slate-900/80"
          style={{ opacity: fanOpacity }}
        >
          <svg viewBox="0 0 64 64" className="w-14 h-14" aria-hidden>
            <circle cx="32" cy="32" r="28" fill="none" stroke={accent} strokeWidth="1" opacity="0.35" />
            <circle cx="32" cy="32" r="4" fill={accent} opacity="0.9" />
            <g
              className="mcm-fan-blades"
              style={{
                transformOrigin: '32px 32px',
                animationDuration: fanSpeed,
                animationPlayState: status === 'broken' ? 'paused' : 'running',
              }}
            >
              {[0, 120, 240].map((deg) => (
                <ellipse
                  key={deg}
                  cx="32"
                  cy="32"
                  rx="6"
                  ry="22"
                  fill={accent}
                  opacity="0.75"
                  transform={`rotate(${deg} 32 32)`}
                />
              ))}
            </g>
          </svg>
          {isActive && (
            <span
              className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-emerald-400 mcm-pulse-dot"
              title={t('dev.online')}
            />
          )}
        </div>

        {/* Terminal simulada */}
        <div className="flex-1 min-w-0 font-mono text-[10px] leading-relaxed">
          <div className="flex items-center gap-1.5 mb-1.5 text-slate-500">
            <span className="w-2 h-2 rounded-full bg-red-500/80" />
            <span className="w-2 h-2 rounded-full bg-amber-500/80" />
            <span className="w-2 h-2 rounded-full bg-emerald-500/80" />
            <span className="ml-1 truncate">mcm-worker@{machineId.slice(-6)}</span>
          </div>
          <div
            className="text-left min-h-[2.75rem]"
            style={{ color: accent }}
          >
            <span className="opacity-90">{currentLine.slice(0, visibleChars)}</span>
            <span className={`inline-block w-[6px] h-[11px] ml-0.5 align-middle bg-current ${cursorClass}`} />
          </div>
          {(lineIndex > 0 || visibleChars > 0) && (
            <div className="mt-1 truncate opacity-30 text-slate-500">
              {pool[(lineIndex + pool.length - 1) % pool.length]}
            </div>
          )}
        </div>
      </div>

      {isActive && (
        <div className="flex items-center gap-2 px-3 pb-2">
          <span className="text-[9px] uppercase tracking-widest text-cyan-500/80">{t('dev.hashing')}</span>
          <div className="flex-1 h-1 rounded-full bg-slate-800 overflow-hidden">
            <div className="h-full w-1/3 rounded-full bg-gradient-to-r from-cyan-500 to-purple-500 mcm-hash-bar" />
          </div>
        </div>
      )}
    </div>
  );
};
