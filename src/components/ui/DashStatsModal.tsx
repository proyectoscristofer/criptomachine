import React, { useEffect, useId, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { AnimatePresence, motion } from 'framer-motion';
import { ModalPortal } from './ModalPortal';
import { useMobileModal } from '../../hooks/useMobileModal';
import type { ASIC } from '../../types';

export type DashStatId = 'production' | 'energy' | 'machines';

interface DashStatsModalProps {
  open: boolean;
  stat: DashStatId | null;
  production: number;
  energyCost: number;
  activeMachines: number;
  asics?: ASIC[];
  productionHint?: string;
  onClose: () => void;
}

export const DashStatsModal: React.FC<DashStatsModalProps> = ({
  open,
  stat,
  production,
  energyCost,
  activeMachines,
  asics = [],
  productionHint,
  onClose,
}) => {
  const { t } = useTranslation();

  const ACCENT: Record<
    DashStatId,
    { color: string; rgb: string; label: string; icon: string }
  > = {
    production: { color: 'cyan', rgb: '34, 211, 238', label: t('dashboard.totalProduction'), icon: '📈' },
    energy: { color: 'purple', rgb: '168, 85, 247', label: t('dashboard.energyCost'), icon: '⚡' },
    machines: { color: 'green', rgb: '52, 211, 153', label: t('dashboard.activeMachines'), icon: '🖥️' },
  };

  useEffect(() => {
    if (!open) return;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  const accent = stat ? ACCENT[stat] : ACCENT.production;
  const isMobileModal = useMobileModal();

  return (
    <ModalPortal>
      <AnimatePresence>
        {open && stat && (
          <div className="mcm-stats-modal-shell fixed inset-0 z-[240] flex items-end sm:items-center justify-center p-0 sm:p-4">
            <div className="mcm-stats-modal-overlay-stack absolute inset-0 z-0">
              <div className="mcm-stats-modal-blur absolute inset-0 pointer-events-none" aria-hidden />
              <motion.button
                type="button"
                aria-label={t('ui.aria.closeModal')}
                className="mcm-stats-modal-dim absolute inset-0"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                onClick={onClose}
              />
            </div>
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="dash-stats-modal-title"
              initial={
                isMobileModal
                  ? { y: 48, opacity: 1 }
                  : { opacity: 0, y: 40, scale: 0.96 }
              }
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={
                isMobileModal
                  ? { y: 32, opacity: 1 }
                  : { opacity: 0, y: 24, scale: 0.98 }
              }
              transition={
                isMobileModal
                  ? { type: 'spring', stiffness: 420, damping: 36 }
                  : { type: 'spring', stiffness: 380, damping: 32 }
              }
              className="mcm-stats-modal-panel relative z-[1] w-full sm:max-w-md max-h-[92dvh] overflow-hidden rounded-t-3xl sm:rounded-2xl border border-white/10 bg-[#060b18]/98 shadow-[0_0_60px_rgba(var(--stats-accent-rgb),0.18)]"
              style={{ '--stats-accent-rgb': accent.rgb } as React.CSSProperties}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="mcm-stats-modal-grid absolute inset-0 opacity-40 pointer-events-none" />
              <div className="mcm-stats-modal-scan absolute inset-0 pointer-events-none" />

              <div className="relative z-10 flex flex-col max-h-[92dvh]">
                <header
                  className="shrink-0 flex items-center justify-between gap-3 px-5 pt-5 pb-3 border-b border-white/5"
                  style={{ boxShadow: `0 1px 0 rgba(${accent.rgb}, 0.12)` }}
                >
                  <div className="min-w-0">
                    <p className="text-[10px] uppercase tracking-[0.25em] text-slate-500 font-semibold">
                      {t('dashboard.totalProduction')}
                    </p>
                    <h2
                      id="dash-stats-modal-title"
                      className="font-display text-lg font-bold text-white flex items-center gap-2"
                    >
                      <span aria-hidden>{accent.icon}</span>
                      {accent.label}
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={onClose}
                    className="w-9 h-9 rounded-xl border border-white/10 text-slate-400 hover:text-white hover:border-white/25 transition-colors shrink-0"
                    aria-label={t('ui.common.close')}
                  >
                    ×
                  </button>
                </header>

                <div className="mcm-modal-panel-scroll flex-1 min-h-0 px-5 py-4 space-y-4">
                  {stat === 'production' && (
                    <ProductionPanel
                      production={production}
                      energyCost={energyCost}
                      asics={asics}
                      hint={productionHint}
                    />
                  )}
                  {stat === 'energy' && (
                    <EnergyPanel
                      energyCost={energyCost}
                      production={production}
                      activeMachines={activeMachines}
                      asics={asics}
                    />
                  )}
                  {stat === 'machines' && (
                    <MachinesPanel asics={asics} activeMachines={activeMachines} />
                  )}
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </ModalPortal>
  );
};

function ProductionPanel({
  production,
  energyCost,
  asics,
  hint,
}: {
  production: number;
  energyCost: number;
  asics: ASIC[];
  hint?: string;
}) {
  const { t } = useTranslation();
  const net = production - energyCost;
  const active = asics.filter((a) => a.status === 'active');
  const series = useMemo(
    () => buildTrendSeries(production, active.length),
    [production, active.length]
  );
  const maxY = Math.max(...series.map((p) => p.v), production, 1);

  return (
    <>
      <KpiHero value={production} unit={t('dashboard.unitPerDay')} sub={`${t('shop.detail.net')} ${net.toFixed(2)}`} rgb="34, 211, 238" />
      <ChartCard title={t('dashboard.totalProduction')} rgb="34, 211, 238">
        <NeonAreaChart data={series} maxY={maxY} rgb="34, 211, 238" />
      </ChartCard>
      <ChartCard title={t('dashboard.activeMachines')} rgb="34, 211, 238">
        <NeonBars
          items={
            active.length > 0
              ? active.map((a) => ({
                  label: a.type.replace(/-/g, ' ').slice(0, 12),
                  value: a.production,
                }))
              : [{ label: t('dashboard.buyFirstAsic'), value: 0 }]
          }
          maxValue={Math.max(...active.map((a) => a.production), 1)}
          rgb="34, 211, 238"
        />
      </ChartCard>
      <div className="grid grid-cols-2 gap-2">
        <MiniStat label={t('machine.card.production')} value={`${production.toFixed(2)}`} />
        <MiniStat label={t('machine.card.energy')} value={`−${energyCost.toFixed(2)}`} />
      </div>
      {hint && <AlertNote text={hint} />}
    </>
  );
}

function EnergyPanel({
  energyCost,
  production,
  activeMachines,
  asics,
}: {
  energyCost: number;
  production: number;
  activeMachines: number;
  asics: ASIC[];
}) {
  const { t } = useTranslation();
  const active = asics.filter((a) => a.status === 'active');
  const efficiency = production > 0 ? Math.min(100, (netRatio(production, energyCost)) * 100) : 0;
  const offline = asics.filter((a) => a.status === 'offline').length;

  return (
    <>
      <KpiHero
        value={energyCost}
        unit={t('dashboard.unitPerDay')}
        sub={activeMachines > 0 ? `${(energyCost / activeMachines).toFixed(2)} / ASIC` : '—'}
        rgb="168, 85, 247"
      />
      <ChartCard title={t('dashboard.energyCost')} rgb="168, 85, 247">
        <NeonGauge value={efficiency} rgb="168, 85, 247" label={t('shop.detail.net')} />
      </ChartCard>
      <ChartCard title={t('machine.card.energy')} rgb="168, 85, 247">
        <NeonBars
          items={
            active.length > 0
              ? active.map((a) => ({
                  label: a.type.replace(/-/g, ' ').slice(0, 12),
                  value: a.energyCost,
                }))
              : [{ label: '—', value: 0 }]
          }
          maxValue={Math.max(...active.map((a) => a.energyCost), energyCost, 1)}
          rgb="168, 85, 247"
        />
      </ChartCard>
      <div className="grid grid-cols-2 gap-2">
        <MiniStat label={t('machine.status.active')} value={String(activeMachines)} />
        <MiniStat label={t('machine.status.offline')} value={String(offline)} />
      </div>
      <p className="text-[10px] text-slate-500 leading-relaxed">
        {t('farm.subtitle')}
      </p>
    </>
  );
}

function MachinesPanel({ asics, activeMachines }: { asics: ASIC[]; activeMachines: number }) {
  const { t } = useTranslation();
  const offline = asics.filter((a) => a.status === 'offline').length;
  const broken = asics.filter((a) => a.status === 'broken').length;
  const maintenance = asics.filter((a) => a.status === 'maintenance').length;
  const segments = [
    { label: t('machine.status.active'), value: activeMachines, rgb: '52, 211, 153' },
    { label: t('machine.status.offline'), value: offline, rgb: '148, 163, 184' },
    { label: t('machine.status.broken'), value: broken, rgb: '248, 113, 113' },
    { label: t('machine.status.maintenance'), value: maintenance, rgb: '251, 191, 36' },
  ].filter((s) => s.value > 0);

  const avgDurability =
    asics.length > 0
      ? asics.reduce((s, a) => s + a.durability / (a.maxDurability ?? 100), 0) / asics.length
      : 0;

  return (
    <>
      <KpiHero
        value={activeMachines}
        unit={t('machine.status.active').toLowerCase()}
        sub={`${asics.length} · ${(avgDurability * 100).toFixed(0)}% ${t('machine.card.durability').toLowerCase()}`}
        rgb="52, 211, 153"
        integer
      />
      <ChartCard title={t('dashboard.activeMachines')} rgb="52, 211, 153">
        <NeonDonut
          segments={segments.length > 0 ? segments : [{ label: t('farm.emptyTitle'), value: 1, rgb: '51, 65, 85' }]}
        />
      </ChartCard>
      <ChartCard title={t('machine.card.durability')} rgb="52, 211, 153">
        <NeonBars
          items={
            asics.length > 0
              ? asics.map((a) => ({
                  label: a.type.replace(/-/g, ' ').slice(0, 10),
                  value: a.durability,
                }))
              : [{ label: '—', value: 0 }]
          }
          maxValue={100}
          rgb="52, 211, 153"
          suffix="%"
        />
      </ChartCard>
    </>
  );
}

function KpiHero({
  value,
  unit,
  sub,
  rgb,
  integer,
}: {
  value: number;
  unit: string;
  sub: string;
  rgb: string;
  integer?: boolean;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-xl border border-white/5 bg-black/30 px-4 py-3 relative overflow-hidden"
    >
      <div
        className="absolute inset-0 opacity-20"
        style={{
          background: `radial-gradient(ellipse at 20% 50%, rgba(${rgb}, 0.35), transparent 70%)`,
        }}
      />
      <p className="relative font-mono text-3xl font-bold text-white tabular-nums">
        <AnimatedNumber value={value} integer={integer} />
        <span className="text-sm font-normal text-slate-500 ml-2">{unit}</span>
      </p>
      <p className="relative text-[11px] text-slate-400 mt-1">{sub}</p>
    </motion.div>
  );
}

function ChartCard({
  title,
  rgb,
  children,
}: {
  title: string;
  rgb: string;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-xl border border-white/5 bg-black/25 p-3 relative overflow-hidden">
      <div
        className="absolute top-0 left-0 right-0 h-px"
        style={{ background: `linear-gradient(90deg, transparent, rgba(${rgb}, 0.5), transparent)` }}
      />
      <p className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold mb-3">{title}</p>
      {children}
    </div>
  );
}

function NeonAreaChart({
  data,
  maxY,
  rgb,
}: {
  data: { label: string; v: number }[];
  maxY: number;
  rgb: string;
}) {
  const gradId = useId();
  const w = 280;
  const h = 100;
  const pad = 8;
  const points = data.map((d, i) => {
    const x = pad + (i / (data.length - 1)) * (w - pad * 2);
    const y = h - pad - (d.v / maxY) * (h - pad * 2);
    return { x, y };
  });
  const line = points.map((p) => `${p.x},${p.y}`).join(' ');
  const area = `${points[0].x},${h - pad} ${line} ${points[points.length - 1].x},${h - pad}`;

  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-28" aria-hidden>
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={`rgba(${rgb}, 0.45)`} />
          <stop offset="100%" stopColor={`rgba(${rgb}, 0)`} />
        </linearGradient>
      </defs>
      {[0.25, 0.5, 0.75].map((t) => (
        <line
          key={t}
          x1={pad}
          x2={w - pad}
          y1={h - pad - t * (h - pad * 2)}
          y2={h - pad - t * (h - pad * 2)}
          stroke="rgba(255,255,255,0.04)"
          strokeWidth="1"
        />
      ))}
      <motion.polygon
        points={area}
        fill={`url(#${gradId})`}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.8 }}
      />
      <motion.polyline
        points={line}
        fill="none"
        stroke={`rgba(${rgb}, 0.9)`}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={{ pathLength: 0, opacity: 0 }}
        animate={{ pathLength: 1, opacity: 1 }}
        transition={{ duration: 1.2, ease: 'easeOut' }}
        style={{ filter: `drop-shadow(0 0 6px rgba(${rgb}, 0.6))` }}
      />
      {points.map((p, i) => (
        <motion.circle
          key={i}
          cx={p.x}
          cy={p.y}
          r="3"
          fill={`rgba(${rgb}, 1)`}
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ delay: 0.1 * i, type: 'spring', stiffness: 400 }}
        />
      ))}
    </svg>
  );
}

function NeonBars({
  items,
  maxValue,
  rgb,
  suffix = '',
}: {
  items: { label: string; value: number }[];
  maxValue: number;
  rgb: string;
  suffix?: string;
}) {
  return (
    <div className="space-y-2">
      {items.slice(0, 6).map((item, i) => {
        const pct = maxValue > 0 ? (item.value / maxValue) * 100 : 0;
        return (
          <div key={`${item.label}-${i}`}>
            <div className="flex justify-between text-[10px] mb-0.5">
              <span className="text-slate-500 truncate max-w-[55%]">{item.label}</span>
              <span className="font-mono text-slate-300 tabular-nums">
                {item.value.toFixed(1)}
                {suffix}
              </span>
            </div>
            <div className="h-2 rounded-full bg-white/5 overflow-hidden">
              <motion.div
                className="h-full rounded-full mcm-stats-bar-glow"
                style={{
                  background: `linear-gradient(90deg, rgba(${rgb}, 0.35), rgba(${rgb}, 0.95))`,
                  boxShadow: `0 0 12px rgba(${rgb}, 0.45)`,
                }}
                initial={{ width: 0 }}
                animate={{ width: `${pct}%` }}
                transition={{ duration: 0.9, delay: i * 0.06, ease: [0.25, 0.8, 0.25, 1] }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

function NeonGauge({ value, rgb, label }: { value: number; rgb: string; label: string }) {
  const r = 42;
  const c = 2 * Math.PI * r;
  const offset = c - (value / 100) * c;

  return (
    <div className="flex items-center gap-4">
      <svg viewBox="0 0 100 100" className="w-24 h-24 shrink-0" aria-hidden>
        <circle cx="50" cy="50" r={r} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="8" />
        <motion.circle
          cx="50"
          cy="50"
          r={r}
          fill="none"
          stroke={`rgba(${rgb}, 0.95)`}
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={c}
          transform="rotate(-90 50 50)"
          initial={{ strokeDashoffset: c }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 1.1, ease: 'easeOut' }}
          style={{ filter: `drop-shadow(0 0 8px rgba(${rgb}, 0.55))` }}
        />
        <text
          x="50"
          y="54"
          textAnchor="middle"
          className="fill-white font-mono font-bold"
          fontSize="14"
        >
          {value.toFixed(0)}%
        </text>
      </svg>
      <p className="text-xs text-slate-400 leading-relaxed">{label}</p>
    </div>
  );
}

function NeonDonut({
  segments,
}: {
  segments: { label: string; value: number; rgb: string }[];
}) {
  const total = segments.reduce((s, x) => s + x.value, 0) || 1;
  let pct = 0;
  const gradientStops = segments
    .map((seg) => {
      const frac = (seg.value / total) * 100;
      const start = pct;
      pct += frac;
      return `rgba(${seg.rgb}, 0.95) ${start}% ${pct}%`;
    })
    .join(', ');

  return (
    <div className="flex items-center gap-4">
      <motion.div
        className="relative w-28 h-28 shrink-0 rounded-full"
        style={{ background: `conic-gradient(${gradientStops})` }}
        initial={{ scale: 0.85, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.5, type: 'spring', stiffness: 260 }}
      >
        <div className="absolute inset-[18%] rounded-full bg-[#060b18] flex items-center justify-center border border-white/5">
          <span className="font-mono text-sm font-bold text-white tabular-nums">{total}</span>
        </div>
      </motion.div>
      <ul className="space-y-1.5 text-[10px] flex-1 min-w-0">
        {segments.map((seg) => (
          <li key={seg.label} className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-slate-400 truncate">
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ background: `rgba(${seg.rgb}, 0.9)` }}
              />
              {seg.label}
            </span>
            <span className="font-mono text-slate-200 tabular-nums">{seg.value}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function AnimatedNumber({ value, integer }: { value: number; integer?: boolean }) {
  return (
    <motion.span
      key={value}
      initial={{ opacity: 0.4, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
    >
      {integer ? Math.round(value) : value.toFixed(2)}
    </motion.span>
  );
}

function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-white/5 bg-white/[0.02] px-3 py-2">
      <p className="text-[9px] uppercase tracking-wider text-slate-600">{label}</p>
      <p className="font-mono text-sm font-semibold text-slate-200 tabular-nums">{value}</p>
    </div>
  );
}

function AlertNote({ text }: { text: string }) {
  return (
    <p className="text-[10px] text-amber-300/90 rounded-lg border border-amber-500/20 bg-amber-500/5 px-3 py-2">
      {text}
    </p>
  );
}

function buildTrendSeries(current: number, machineCount: number) {
  const labels = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
  return labels.map((label, i) => {
    const growth = machineCount > 0 ? 0.65 + (i / 6) * 0.35 : 0.3 + (i / 6) * 0.7;
    const jitter = 1 + Math.sin(i * 1.2) * 0.04;
    return { label, v: Math.max(0, current * growth * jitter) };
  });
}

function netRatio(production: number, energy: number) {
  if (production <= 0) return 0;
  return Math.max(0, (production - energy) / production);
}
