import type { MachineStatus } from '../types';
import type { MachineLine } from './machineLines';
import i18n from '../i18n';

export interface MachineCardTheme {
  tier: number;
  label: string;
  subtitle: string;
  shell: string;
  hero: string;
  title: string;
  statProd: string;
  statEnergy: string;
  particles: [string, string, string];
  glowRgb: string;
  ring?: string;
}

/** Diseño por evolución SPARK — entrada económica (V1–V5) */
export const SPARK_CARD_THEMES: MachineCardTheme[] = [
  {
    tier: 0,
    label: 'FLARE',
    subtitle: 'Entrada económica · 18 MCM',
    shell: 'border-orange-500/40 bg-gradient-to-b from-orange-950/50 via-[#1a0f05] to-[#050810]',
    hero: 'bg-[radial-gradient(ellipse_at_center,rgba(251,146,60,0.22)_0%,transparent_70%)]',
    title: 'text-orange-100',
    statProd: 'text-orange-300',
    statEnergy: 'text-amber-400',
    particles: ['251, 146, 60', '245, 158, 11', '234, 179, 8'],
    glowRgb: '251, 146, 60',
    ring: 'ring-1 ring-orange-500/25',
  },
  {
    tier: 1,
    label: 'BOLT',
    subtitle: 'Chispa duplicada · hash x2',
    shell: 'border-yellow-500/40 bg-gradient-to-b from-yellow-950/45 via-[#1c1408] to-[#030712]',
    hero: 'bg-[radial-gradient(circle_at_50%_80%,rgba(234,179,8,0.25),transparent_55%)]',
    title: 'text-yellow-100',
    statProd: 'text-yellow-300',
    statEnergy: 'text-orange-400',
    particles: ['234, 179, 8', '251, 146, 60', '253, 224, 71'],
    glowRgb: '234, 179, 8',
    ring: 'ring-1 ring-yellow-500/25',
  },
  {
    tier: 2,
    label: 'SURGE',
    subtitle: 'Núcleo eléctrico activo',
    shell: 'border-amber-500/45 bg-gradient-to-br from-amber-950/55 via-[#2a1805]/50 to-[#030712]',
    hero: 'bg-[radial-gradient(ellipse_at_center,rgba(245,158,11,0.25)_0%,transparent_75%)]',
    title: 'text-amber-100',
    statProd: 'text-amber-300',
    statEnergy: 'text-yellow-400',
    particles: ['245, 158, 11', '251, 146, 60', '34, 211, 238'],
    glowRgb: '245, 158, 11',
    ring: 'ring-1 ring-amber-500/30',
  },
  {
    tier: 3,
    label: 'STORM',
    subtitle: 'Tormenta de minería',
    shell: 'border-orange-400/50 bg-gradient-to-br from-orange-900/50 via-[#3d1f0a] to-[#030712]',
    hero: 'bg-[radial-gradient(ellipse_at_30%_20%,rgba(251,146,60,0.3)_0%,transparent_60%)]',
    title: 'text-orange-50',
    statProd: 'text-orange-200',
    statEnergy: 'text-amber-300',
    particles: ['251, 146, 60', '234, 179, 8', '255, 255, 255'],
    glowRgb: '251, 146, 60',
    ring: 'ring-1 ring-orange-400/35',
  },
  {
    tier: 4,
    label: 'NOVA',
    subtitle: 'Nova máxima · tier final',
    shell: 'border-white/25 bg-gradient-to-br from-orange-500/10 via-[#1a0f05] to-black',
    hero: 'bg-[radial-gradient(ellipse_at_center,rgba(255,255,255,0.06)_0%,rgba(251,146,60,0.2)_40%,transparent_85%)]',
    title: 'text-white',
    statProd: 'text-orange-200',
    statEnergy: 'text-yellow-200',
    particles: ['251, 146, 60', '234, 179, 8', '255, 255, 255'],
    glowRgb: '251, 146, 60',
    ring: 'ring-1 ring-white/20',
  },
];

/** Diseño único por evolución ANDROMEDA (V0–V5) */
export const MACHINE_CARD_THEMES: MachineCardTheme[] = [
  {
    tier: 0,
    label: 'GENESIS',
    subtitle: 'Unidad base · red MCM',
    shell: 'border-slate-600/40 bg-gradient-to-b from-slate-900/90 via-[#0a1628] to-[#050810]',
    hero: 'bg-gradient-to-t from-[#050810] via-cyan-950/30 to-slate-800/20',
    title: 'text-cyan-100',
    statProd: 'text-cyan-400',
    statEnergy: 'text-slate-400',
    particles: ['34, 211, 238', '100, 116, 139', '56, 189, 248'],
    glowRgb: '34, 211, 238',
  },
  {
    tier: 1,
    label: 'SPARK',
    subtitle: 'Núcleo duplicado · hash x2',
    shell: 'border-cyan-500/35 bg-gradient-to-b from-cyan-950/50 via-[#061828] to-[#030712]',
    hero: 'bg-[radial-gradient(ellipse_at_center,rgba(34,211,238,0.18)_0%,transparent_70%)]',
    title: 'text-cyan-50',
    statProd: 'text-cyan-300',
    statEnergy: 'text-teal-400',
    particles: ['34, 211, 238', '45, 212, 191', '125, 211, 252'],
    glowRgb: '45, 212, 191',
    ring: 'ring-1 ring-cyan-500/20',
  },
  {
    tier: 2,
    label: 'PULSE',
    subtitle: 'Matriz de pulsos activa',
    shell: 'border-blue-500/40 bg-gradient-to-br from-indigo-950/60 via-[#0c1445] to-[#030712]',
    hero: 'bg-[radial-gradient(circle_at_50%_80%,rgba(59,130,246,0.25),transparent_55%)]',
    title: 'text-blue-100',
    statProd: 'text-blue-300',
    statEnergy: 'text-indigo-300',
    particles: ['59, 130, 246', '99, 102, 241', '34, 211, 238'],
    glowRgb: '59, 130, 246',
    ring: 'ring-1 ring-blue-400/25',
  },
  {
    tier: 3,
    label: 'CORE',
    subtitle: 'Reactor estable · tier elite',
    shell: 'border-violet-500/45 bg-gradient-to-b from-violet-950/55 via-[#1a0a2e] to-[#030712]',
    hero: 'bg-[radial-gradient(ellipse_at_center,rgba(168,85,247,0.22)_0%,rgba(34,211,238,0.08)_45%,transparent_70%)]',
    title: 'text-purple-100',
    statProd: 'text-purple-300',
    statEnergy: 'text-violet-300',
    particles: ['168, 85, 247', '139, 92, 246', '34, 211, 238'],
    glowRgb: '168, 85, 247',
    ring: 'ring-1 ring-purple-500/30',
  },
  {
    tier: 4,
    label: 'NEBULA',
    subtitle: 'Campo cuántico desplegado',
    shell: 'border-fuchsia-500/45 bg-gradient-to-br from-fuchsia-950/40 via-[#2e1065]/50 to-[#030712]',
    hero: 'bg-[radial-gradient(circle_at_30%_70%,rgba(236,72,153,0.2),transparent_50%),radial-gradient(circle_at_70%_30%,rgba(168,85,247,0.15),transparent_50%)]',
    title: 'text-fuchsia-100',
    statProd: 'text-fuchsia-300',
    statEnergy: 'text-pink-300',
    particles: ['236, 72, 153', '168, 85, 247', '251, 191, 36'],
    glowRgb: '236, 72, 153',
    ring: 'ring-1 ring-fuchsia-500/35',
  },
  {
    tier: 5,
    label: 'SINGULARITY',
    subtitle: 'Máxima evolución ANDROMEDA',
    shell: 'border-amber-400/50 bg-gradient-to-br from-amber-950/30 via-[#1c1917] to-[#030712] mcm-card-singularity',
    hero: 'bg-[radial-gradient(ellipse_at_center,rgba(251,191,36,0.15)_0%,rgba(168,85,247,0.12)_40%,rgba(34,211,238,0.08)_70%,transparent_85%)]',
    title: 'text-amber-50',
    statProd: 'text-amber-300',
    statEnergy: 'text-yellow-200',
    particles: ['251, 191, 36', '168, 85, 247', '34, 211, 238'],
    glowRgb: '251, 191, 36',
    ring: 'ring-1 ring-amber-400/40',
  },
];

/** Diseño por evolución NEBULA SERIES — Gen 2 (V1–V5) */
export const NEBULA_CARD_THEMES: MachineCardTheme[] = [
  {
    tier: 0,
    label: 'AURORA',
    subtitle: 'Primer despertar cósmico · Gen 2',
    shell: 'border-purple-500/40 bg-gradient-to-b from-purple-950/60 via-[#120828] to-[#050810]',
    hero: 'bg-[radial-gradient(ellipse_at_center,rgba(168,85,247,0.22)_0%,transparent_70%)]',
    title: 'text-purple-100',
    statProd: 'text-purple-300',
    statEnergy: 'text-violet-400',
    particles: ['168, 85, 247', '139, 92, 246', '236, 72, 153'],
    glowRgb: '168, 85, 247',
    ring: 'ring-1 ring-purple-500/25',
  },
  {
    tier: 1,
    label: 'PULSAR',
    subtitle: 'Latido estelar duplicado',
    shell: 'border-fuchsia-500/40 bg-gradient-to-b from-fuchsia-950/50 via-[#1a0a2e] to-[#030712]',
    hero: 'bg-[radial-gradient(circle_at_50%_80%,rgba(236,72,153,0.25),transparent_55%)]',
    title: 'text-fuchsia-100',
    statProd: 'text-fuchsia-300',
    statEnergy: 'text-pink-400',
    particles: ['236, 72, 153', '168, 85, 247', '251, 191, 36'],
    glowRgb: '236, 72, 153',
    ring: 'ring-1 ring-fuchsia-500/25',
  },
  {
    tier: 2,
    label: 'QUASAR',
    subtitle: 'Núcleo de galaxia activo',
    shell: 'border-violet-500/45 bg-gradient-to-br from-violet-950/55 via-[#2e1065]/50 to-[#030712]',
    hero: 'bg-[radial-gradient(ellipse_at_center,rgba(139,92,246,0.25)_0%,rgba(236,72,153,0.1)_50%,transparent_75%)]',
    title: 'text-violet-100',
    statProd: 'text-violet-300',
    statEnergy: 'text-purple-300',
    particles: ['139, 92, 246', '236, 72, 153', '34, 211, 238'],
    glowRgb: '139, 92, 246',
    ring: 'ring-1 ring-violet-500/30',
  },
  {
    tier: 3,
    label: 'HORIZON',
    subtitle: 'Umbral del agujero negro',
    shell: 'border-pink-500/45 bg-gradient-to-b from-pink-950/45 via-[#3b0764]/40 to-[#030712]',
    hero: 'bg-[radial-gradient(circle_at_30%_70%,rgba(244,114,182,0.22),transparent_50%),radial-gradient(circle_at_70%_30%,rgba(168,85,247,0.18),transparent_50%)]',
    title: 'text-pink-100',
    statProd: 'text-pink-300',
    statEnergy: 'text-fuchsia-300',
    particles: ['244, 114, 182', '168, 85, 247', '251, 191, 36'],
    glowRgb: '244, 114, 182',
    ring: 'ring-1 ring-pink-500/35',
  },
  {
    tier: 4,
    label: 'SUPERNOVA',
    subtitle: 'Máxima evolución · explosión final',
    shell: 'border-amber-400/50 bg-gradient-to-br from-amber-950/25 via-[#2e1065]/60 to-[#030712]',
    hero: 'bg-[radial-gradient(ellipse_at_center,rgba(251,191,36,0.12)_0%,rgba(236,72,153,0.18)_35%,rgba(168,85,247,0.15)_65%,transparent_85%)]',
    title: 'text-amber-50',
    statProd: 'text-amber-300',
    statEnergy: 'text-yellow-200',
    particles: ['251, 191, 36', '236, 72, 153', '168, 85, 247'],
    glowRgb: '251, 191, 36',
    ring: 'ring-1 ring-amber-400/40',
  },
];

/** TITAN-GRID · Gen 3 */
export const TITAN_GRID_CARD_THEMES: MachineCardTheme[] = [
  {
    tier: 0,
    label: 'NODE',
    subtitle: 'Nodo base · red industrial Gen 3',
    shell: 'border-orange-500/40 bg-gradient-to-b from-orange-950/50 via-[#1a0f05] to-[#050810]',
    hero: 'bg-[radial-gradient(ellipse_at_center,rgba(249,115,22,0.22)_0%,transparent_70%)]',
    title: 'text-orange-100',
    statProd: 'text-orange-300',
    statEnergy: 'text-amber-400',
    particles: ['249, 115, 22', '234, 88, 12', '251, 191, 36'],
    glowRgb: '249, 115, 22',
    ring: 'ring-1 ring-orange-500/25',
  },
  {
    tier: 1,
    label: 'MATRIX',
    subtitle: 'Matriz de hash reforzada',
    shell: 'border-red-500/40 bg-gradient-to-b from-red-950/45 via-[#1c0a0a] to-[#030712]',
    hero: 'bg-[radial-gradient(circle_at_50%_80%,rgba(239,68,68,0.22),transparent_55%)]',
    title: 'text-red-100',
    statProd: 'text-red-300',
    statEnergy: 'text-orange-300',
    particles: ['239, 68, 68', '249, 115, 22', '251, 191, 36'],
    glowRgb: '239, 68, 68',
    ring: 'ring-1 ring-red-500/25',
  },
  {
    tier: 2,
    label: 'FORTRESS',
    subtitle: 'Bastión de minería masiva',
    shell: 'border-amber-600/45 bg-gradient-to-br from-amber-950/50 via-[#292524] to-[#030712]',
    hero: 'bg-[radial-gradient(ellipse_at_center,rgba(217,119,6,0.25)_0%,transparent_70%)]',
    title: 'text-amber-100',
    statProd: 'text-amber-300',
    statEnergy: 'text-yellow-400',
    particles: ['217, 119, 6', '239, 68, 68', '249, 115, 22'],
    glowRgb: '217, 119, 6',
    ring: 'ring-1 ring-amber-600/30',
  },
  {
    tier: 3,
    label: 'COLOSSUS',
    subtitle: 'Coloso de la red MCM',
    shell: 'border-orange-600/50 bg-gradient-to-b from-stone-950/60 via-[#1c1917] to-[#030712]',
    hero: 'bg-[radial-gradient(circle_at_30%_70%,rgba(251,146,60,0.2),transparent_50%)]',
    title: 'text-orange-50',
    statProd: 'text-orange-200',
    statEnergy: 'text-amber-300',
    particles: ['251, 146, 60', '217, 119, 6', '239, 68, 68'],
    glowRgb: '251, 146, 60',
    ring: 'ring-1 ring-orange-500/35',
  },
  {
    tier: 4,
    label: 'OVERLORD',
    subtitle: 'Supremacía del grid · tier máximo',
    shell: 'border-yellow-500/50 bg-gradient-to-br from-yellow-950/30 via-[#1c1917] to-[#030712]',
    hero: 'bg-[radial-gradient(ellipse_at_center,rgba(250,204,21,0.15)_0%,rgba(249,115,22,0.15)_50%,transparent_80%)]',
    title: 'text-yellow-50',
    statProd: 'text-yellow-300',
    statEnergy: 'text-amber-200',
    particles: ['250, 204, 21', '249, 115, 22', '239, 68, 68'],
    glowRgb: '250, 204, 21',
    ring: 'ring-1 ring-yellow-500/40',
  },
];

/** VOID-RUNNER · Gen 4 */
export const VOID_RUNNER_CARD_THEMES: MachineCardTheme[] = [
  {
    tier: 0,
    label: 'SHADE',
    subtitle: 'Sombra inicial · velocidad Gen 4',
    shell: 'border-slate-500/40 bg-gradient-to-b from-slate-950/70 via-[#0a0f18] to-[#020617]',
    hero: 'bg-[radial-gradient(ellipse_at_center,rgba(100,116,139,0.25)_0%,transparent_70%)]',
    title: 'text-slate-100',
    statProd: 'text-slate-300',
    statEnergy: 'text-slate-400',
    particles: ['100, 116, 139', '71, 85, 105', '148, 163, 184'],
    glowRgb: '100, 116, 139',
    ring: 'ring-1 ring-slate-500/25',
  },
  {
    tier: 1,
    label: 'WISP',
    subtitle: 'Espectro de hash acelerado',
    shell: 'border-indigo-900/50 bg-gradient-to-b from-indigo-950/60 via-[#0f172a] to-[#020617]',
    hero: 'bg-[radial-gradient(circle_at_50%_80%,rgba(79,70,229,0.22),transparent_55%)]',
    title: 'text-indigo-100',
    statProd: 'text-indigo-300',
    statEnergy: 'text-violet-400',
    particles: ['79, 70, 229', '99, 102, 241', '129, 140, 248'],
    glowRgb: '79, 70, 229',
    ring: 'ring-1 ring-indigo-500/25',
  },
  {
    tier: 2,
    label: 'PHANTOM',
    subtitle: 'Fantasma del vacío cuántico',
    shell: 'border-violet-900/50 bg-gradient-to-br from-[#0c0a1f] via-[#1e1b4b] to-[#020617]',
    hero: 'bg-[radial-gradient(ellipse_at_center,rgba(109,40,217,0.25)_0%,transparent_70%)]',
    title: 'text-violet-100',
    statProd: 'text-violet-300',
    statEnergy: 'text-purple-400',
    particles: ['109, 40, 217', '79, 70, 229', '34, 211, 238'],
    glowRgb: '109, 40, 217',
    ring: 'ring-1 ring-violet-600/30',
  },
  {
    tier: 3,
    label: 'ECLIPSE',
    subtitle: 'Eclipse de producción total',
    shell: 'border-blue-900/50 bg-gradient-to-b from-[#020617] via-[#0f172a] to-black',
    hero: 'bg-[radial-gradient(circle_at_30%_70%,rgba(30,58,138,0.35),transparent_50%)]',
    title: 'text-blue-100',
    statProd: 'text-blue-300',
    statEnergy: 'text-indigo-300',
    particles: ['30, 58, 138', '109, 40, 217', '15, 23, 42'],
    glowRgb: '59, 130, 246',
    ring: 'ring-1 ring-blue-700/35',
  },
  {
    tier: 4,
    label: 'ABYSS',
    subtitle: 'Abismo infinito · tier máximo',
    shell: 'border-cyan-900/40 bg-gradient-to-br from-black via-[#0c0a1f] to-[#020617]',
    hero: 'bg-[radial-gradient(ellipse_at_center,rgba(34,211,238,0.12)_0%,rgba(109,40,217,0.18)_45%,transparent_80%)]',
    title: 'text-cyan-50',
    statProd: 'text-cyan-300',
    statEnergy: 'text-teal-300',
    particles: ['34, 211, 238', '109, 40, 217', '30, 58, 138'],
    glowRgb: '34, 211, 238',
    ring: 'ring-1 ring-cyan-600/35',
  },
];

/** GENESIS-PRIME · Gen 5 */
export const GENESIS_PRIME_CARD_THEMES: MachineCardTheme[] = [
  {
    tier: 0,
    label: 'SPARK',
    subtitle: 'Chispa primordial · elite Gen 5',
    shell: 'border-emerald-500/40 bg-gradient-to-b from-emerald-950/50 via-[#052e16] to-[#050810]',
    hero: 'bg-[radial-gradient(ellipse_at_center,rgba(52,211,153,0.2)_0%,transparent_70%)]',
    title: 'text-emerald-100',
    statProd: 'text-emerald-300',
    statEnergy: 'text-teal-400',
    particles: ['52, 211, 153', '45, 212, 191', '251, 191, 36'],
    glowRgb: '52, 211, 153',
    ring: 'ring-1 ring-emerald-500/25',
  },
  {
    tier: 1,
    label: 'ORIGIN',
    subtitle: 'Origen del protocolo MCM',
    shell: 'border-teal-500/40 bg-gradient-to-b from-teal-950/50 via-[#042f2e] to-[#030712]',
    hero: 'bg-[radial-gradient(circle_at_50%_80%,rgba(20,184,166,0.22),transparent_55%)]',
    title: 'text-teal-100',
    statProd: 'text-teal-300',
    statEnergy: 'text-emerald-400',
    particles: ['20, 184, 166', '52, 211, 153', '251, 191, 36'],
    glowRgb: '20, 184, 166',
    ring: 'ring-1 ring-teal-500/25',
  },
  {
    tier: 2,
    label: 'PARAGON',
    subtitle: 'Paragón de eficiencia absoluta',
    shell: 'border-lime-500/45 bg-gradient-to-br from-lime-950/40 via-[#1a2e05] to-[#030712]',
    hero: 'bg-[radial-gradient(ellipse_at_center,rgba(132,204,22,0.2)_0%,transparent_70%)]',
    title: 'text-lime-100',
    statProd: 'text-lime-300',
    statEnergy: 'text-green-400',
    particles: ['132, 204, 22', '52, 211, 153', '251, 191, 36'],
    glowRgb: '132, 204, 22',
    ring: 'ring-1 ring-lime-500/30',
  },
  {
    tier: 3,
    label: 'ASCEND',
    subtitle: 'Ascensión cuántica desplegada',
    shell: 'border-yellow-400/45 bg-gradient-to-b from-yellow-950/35 via-[#422006] to-[#030712]',
    hero: 'bg-[radial-gradient(circle_at_30%_70%,rgba(251,191,36,0.22),transparent_50%)]',
    title: 'text-yellow-100',
    statProd: 'text-yellow-300',
    statEnergy: 'text-amber-300',
    particles: ['251, 191, 36', '132, 204, 22', '52, 211, 153'],
    glowRgb: '251, 191, 36',
    ring: 'ring-1 ring-yellow-400/35',
  },
  {
    tier: 4,
    label: 'OMEGA',
    subtitle: 'Omega final · tier máximo',
    shell: 'border-white/30 bg-gradient-to-br from-white/5 via-[#1c1917] to-black mcm-card-singularity',
    hero: 'bg-[radial-gradient(ellipse_at_center,rgba(255,255,255,0.08)_0%,rgba(251,191,36,0.15)_35%,rgba(52,211,153,0.12)_65%,transparent_85%)]',
    title: 'text-white',
    statProd: 'text-amber-200',
    statEnergy: 'text-emerald-200',
    particles: ['251, 191, 36', '52, 211, 153', '255, 255, 255'],
    glowRgb: '251, 191, 36',
    ring: 'ring-1 ring-white/25',
  },
];

type IndustrialTierSpec = Omit<MachineCardTheme, 'tier' | 'subtitle' | 'particles' | 'glowRgb'>;

function industrialLineThemes(
  glowRgb: string,
  particles: [string, string, string],
  tiers: IndustrialTierSpec[]
): MachineCardTheme[] {
  return tiers.map((t, tier) => ({
    tier,
    subtitle: '',
    particles,
    glowRgb,
    ...t,
  }));
}

/** IRON-FOUNDRY · Gen 6 · horno púrpura-magma */
export const IRON_FOUNDRY_CARD_THEMES = industrialLineThemes('192, 38, 211', ['192, 38, 211', '168, 85, 247', '244, 114, 182'], [
  {
    label: 'FURNACE',
    shell: 'border-fuchsia-600/45 bg-gradient-to-b from-fuchsia-950/55 via-[#2a0a2e] to-[#050810]',
    hero: 'bg-[radial-gradient(ellipse_at_center,rgba(192,38,211,0.24)_0%,transparent_70%)]',
    title: 'text-fuchsia-100',
    statProd: 'text-fuchsia-300',
    statEnergy: 'text-pink-400',
    ring: 'ring-1 ring-fuchsia-600/30',
  },
  {
    label: 'INGOT',
    shell: 'border-purple-600/45 bg-gradient-to-b from-purple-950/50 via-[#2e1065]/40 to-[#030712]',
    hero: 'bg-[radial-gradient(circle_at_50%_80%,rgba(168,85,247,0.26),transparent_55%)]',
    title: 'text-purple-100',
    statProd: 'text-purple-300',
    statEnergy: 'text-fuchsia-400',
    ring: 'ring-1 ring-purple-600/30',
  },
  {
    label: 'BLAST',
    shell: 'border-pink-600/40 bg-gradient-to-br from-pink-950/45 via-[#3b0764]/50 to-[#030712]',
    hero: 'bg-[radial-gradient(ellipse_at_center,rgba(244,114,182,0.22)_0%,transparent_75%)]',
    title: 'text-pink-100',
    statProd: 'text-pink-300',
    statEnergy: 'text-fuchsia-400',
    ring: 'ring-1 ring-pink-600/30',
  },
  {
    label: 'CORE',
    shell: 'border-fuchsia-500/45 bg-gradient-to-br from-fuchsia-950/40 via-[#4a044e] to-[#030712]',
    hero: 'bg-[radial-gradient(ellipse_at_30%_20%,rgba(217,70,239,0.28)_0%,transparent_60%)]',
    title: 'text-fuchsia-50',
    statProd: 'text-fuchsia-200',
    statEnergy: 'text-pink-300',
    ring: 'ring-1 ring-fuchsia-500/35',
  },
  {
    label: 'INFERNO',
    shell: 'border-white/20 bg-gradient-to-br from-fuchsia-500/10 via-[#1a0520] to-black',
    hero: 'bg-[radial-gradient(ellipse_at_center,rgba(255,255,255,0.06)_0%,rgba(192,38,211,0.24)_40%,transparent_85%)]',
    title: 'text-white',
    statProd: 'text-fuchsia-200',
    statEnergy: 'text-pink-200',
    ring: 'ring-1 ring-fuchsia-500/35',
  },
]);

/** CORE-DRILL · Gen 7 · tierra y magma */
export const CORE_DRILL_CARD_THEMES = industrialLineThemes('234, 88, 12', ['234, 88, 12', '180, 83, 9', '251, 146, 60'], [
  {
    label: 'BORE',
    shell: 'border-orange-700/45 bg-gradient-to-b from-orange-950/55 via-[#2a1505] to-[#050810]',
    hero: 'bg-[radial-gradient(ellipse_at_center,rgba(234,88,12,0.24)_0%,transparent_70%)]',
    title: 'text-orange-100',
    statProd: 'text-orange-300',
    statEnergy: 'text-amber-500',
    ring: 'ring-1 ring-orange-700/30',
  },
  {
    label: 'SHAFT',
    shell: 'border-amber-700/45 bg-gradient-to-b from-amber-950/50 via-[#2c1a08] to-[#030712]',
    hero: 'bg-[radial-gradient(circle_at_50%_80%,rgba(180,83,9,0.26),transparent_55%)]',
    title: 'text-amber-100',
    statProd: 'text-amber-300',
    statEnergy: 'text-orange-400',
    ring: 'ring-1 ring-amber-700/30',
  },
  {
    label: 'AUGER',
    shell: 'border-red-800/40 bg-gradient-to-br from-red-950/45 via-[#3d1a08]/50 to-[#030712]',
    hero: 'bg-[radial-gradient(ellipse_at_center,rgba(194,65,12,0.22)_0%,transparent_75%)]',
    title: 'text-red-100',
    statProd: 'text-red-300',
    statEnergy: 'text-orange-400',
    ring: 'ring-1 ring-red-800/30',
  },
  {
    label: 'DEPTH',
    shell: 'border-orange-600/45 bg-gradient-to-br from-orange-950/40 via-[#422006] to-[#030712]',
    hero: 'bg-[radial-gradient(ellipse_at_30%_20%,rgba(251,146,60,0.25)_0%,transparent_60%)]',
    title: 'text-orange-50',
    statProd: 'text-orange-200',
    statEnergy: 'text-amber-300',
    ring: 'ring-1 ring-orange-600/35',
  },
  {
    label: 'MAGMA',
    shell: 'border-white/20 bg-gradient-to-br from-orange-500/10 via-[#1c1208] to-black',
    hero: 'bg-[radial-gradient(ellipse_at_center,rgba(255,255,255,0.05)_0%,rgba(234,88,12,0.24)_40%,transparent_85%)]',
    title: 'text-white',
    statProd: 'text-orange-200',
    statEnergy: 'text-amber-200',
    ring: 'ring-1 ring-orange-500/35',
  },
]);

/** FLUX-REACTOR · Gen 8 · plasma eléctrico */
export const FLUX_REACTOR_CARD_THEMES = industrialLineThemes('6, 182, 212', ['6, 182, 212', '14, 165, 233', '56, 189, 248'], [
  {
    label: 'PULSE',
    shell: 'border-cyan-600/45 bg-gradient-to-b from-cyan-950/55 via-[#042f2e] to-[#050810]',
    hero: 'bg-[radial-gradient(ellipse_at_center,rgba(6,182,212,0.24)_0%,transparent_70%)]',
    title: 'text-cyan-100',
    statProd: 'text-cyan-300',
    statEnergy: 'text-sky-400',
    ring: 'ring-1 ring-cyan-600/30',
  },
  {
    label: 'SURGE',
    shell: 'border-sky-600/45 bg-gradient-to-b from-sky-950/50 via-[#0c4a6e]/40 to-[#030712]',
    hero: 'bg-[radial-gradient(circle_at_50%_80%,rgba(14,165,233,0.26),transparent_55%)]',
    title: 'text-sky-100',
    statProd: 'text-sky-300',
    statEnergy: 'text-cyan-400',
    ring: 'ring-1 ring-sky-600/30',
  },
  {
    label: 'FLUX',
    shell: 'border-teal-600/40 bg-gradient-to-br from-teal-950/45 via-[#042f2e]/50 to-[#030712]',
    hero: 'bg-[radial-gradient(ellipse_at_center,rgba(20,184,166,0.22)_0%,transparent_75%)]',
    title: 'text-teal-100',
    statProd: 'text-teal-300',
    statEnergy: 'text-cyan-400',
    ring: 'ring-1 ring-teal-600/30',
  },
  {
    label: 'PLASMA',
    shell: 'border-cyan-500/45 bg-gradient-to-br from-cyan-950/40 via-[#083344] to-[#030712]',
    hero: 'bg-[radial-gradient(ellipse_at_30%_20%,rgba(56,189,248,0.28)_0%,transparent_60%)]',
    title: 'text-cyan-50',
    statProd: 'text-cyan-200',
    statEnergy: 'text-sky-300',
    ring: 'ring-1 ring-cyan-500/35',
  },
  {
    label: 'OVERDRIVE',
    shell: 'border-white/20 bg-gradient-to-br from-cyan-400/10 via-[#041018] to-black',
    hero: 'bg-[radial-gradient(ellipse_at_center,rgba(255,255,255,0.06)_0%,rgba(6,182,212,0.24)_40%,transparent_85%)]',
    title: 'text-white',
    statProd: 'text-cyan-200',
    statEnergy: 'text-sky-200',
    ring: 'ring-1 ring-cyan-400/35',
  },
]);

/** STEEL-FORGE · Gen 9 · acero y brasa */
export const STEEL_FORGE_CARD_THEMES = industrialLineThemes('148, 163, 184', ['148, 163, 184', '251, 146, 60', '234, 88, 12'], [
  {
    label: 'ANVIL',
    shell: 'border-slate-500/45 bg-gradient-to-b from-slate-900/60 via-[#1e293b] to-[#050810]',
    hero: 'bg-[radial-gradient(ellipse_at_center,rgba(148,163,184,0.22)_0%,transparent_70%)]',
    title: 'text-slate-100',
    statProd: 'text-slate-300',
    statEnergy: 'text-orange-400',
    ring: 'ring-1 ring-slate-500/30',
  },
  {
    label: 'HAMMER',
    shell: 'border-zinc-600/45 bg-gradient-to-b from-zinc-900/55 via-[#27272a] to-[#030712]',
    hero: 'bg-[radial-gradient(circle_at_50%_80%,rgba(113,113,122,0.26),transparent_55%)]',
    title: 'text-zinc-100',
    statProd: 'text-zinc-300',
    statEnergy: 'text-amber-400',
    ring: 'ring-1 ring-zinc-600/30',
  },
  {
    label: 'ALLOY',
    shell: 'border-stone-500/40 bg-gradient-to-br from-stone-900/50 via-[#292524] to-[#030712]',
    hero: 'bg-[radial-gradient(ellipse_at_center,rgba(251,146,60,0.18)_0%,transparent_75%)]',
    title: 'text-stone-100',
    statProd: 'text-orange-300',
    statEnergy: 'text-amber-400',
    ring: 'ring-1 ring-stone-500/30',
  },
  {
    label: 'TEMPER',
    shell: 'border-slate-400/45 bg-gradient-to-br from-slate-800/45 via-[#334155] to-[#030712]',
    hero: 'bg-[radial-gradient(ellipse_at_30%_20%,rgba(251,146,60,0.22)_0%,transparent_60%)]',
    title: 'text-slate-50',
    statProd: 'text-orange-200',
    statEnergy: 'text-amber-300',
    ring: 'ring-1 ring-slate-400/35',
  },
  {
    label: 'DOMINION',
    shell: 'border-white/20 bg-gradient-to-br from-slate-400/10 via-[#0f172a] to-black',
    hero: 'bg-[radial-gradient(ellipse_at_center,rgba(255,255,255,0.06)_0%,rgba(251,146,60,0.2)_40%,transparent_85%)]',
    title: 'text-white',
    statProd: 'text-orange-200',
    statEnergy: 'text-slate-200',
    ring: 'ring-1 ring-slate-400/35',
  },
]);

/** GRID-MASTER · Gen 10 · red violeta-cian */
export const GRID_MASTER_CARD_THEMES = industrialLineThemes('139, 92, 246', ['139, 92, 246', '34, 211, 238', '168, 85, 247'], [
  {
    label: 'NODE',
    shell: 'border-violet-600/45 bg-gradient-to-b from-violet-950/55 via-[#2e1065] to-[#050810]',
    hero: 'bg-[radial-gradient(ellipse_at_center,rgba(139,92,246,0.24)_0%,transparent_70%)]',
    title: 'text-violet-100',
    statProd: 'text-violet-300',
    statEnergy: 'text-cyan-400',
    ring: 'ring-1 ring-violet-600/30',
  },
  {
    label: 'ARRAY',
    shell: 'border-purple-600/45 bg-gradient-to-b from-purple-950/50 via-[#3b0764]/40 to-[#030712]',
    hero: 'bg-[radial-gradient(circle_at_50%_80%,rgba(168,85,247,0.26),transparent_55%)]',
    title: 'text-purple-100',
    statProd: 'text-purple-300',
    statEnergy: 'text-cyan-400',
    ring: 'ring-1 ring-purple-600/30',
  },
  {
    label: 'MATRIX',
    shell: 'border-indigo-600/40 bg-gradient-to-br from-indigo-950/45 via-[#1e1b4b]/50 to-[#030712]',
    hero: 'bg-[radial-gradient(ellipse_at_center,rgba(99,102,241,0.22)_0%,transparent_75%)]',
    title: 'text-indigo-100',
    statProd: 'text-indigo-300',
    statEnergy: 'text-cyan-400',
    ring: 'ring-1 ring-indigo-600/30',
  },
  {
    label: 'VAULT',
    shell: 'border-violet-500/45 bg-gradient-to-br from-violet-950/40 via-[#312e81] to-[#030712]',
    hero: 'bg-[radial-gradient(ellipse_at_30%_20%,rgba(34,211,238,0.2)_0%,rgba(139,92,246,0.2)_50%,transparent_70%)]',
    title: 'text-violet-50',
    statProd: 'text-cyan-200',
    statEnergy: 'text-violet-300',
    ring: 'ring-1 ring-violet-500/35',
  },
  {
    label: 'OVERLORD',
    shell: 'border-white/20 bg-gradient-to-br from-violet-500/10 via-[#0f0520] to-black',
    hero: 'bg-[radial-gradient(ellipse_at_center,rgba(34,211,238,0.12)_0%,rgba(139,92,246,0.22)_45%,transparent_85%)]',
    title: 'text-white',
    statProd: 'text-cyan-200',
    statEnergy: 'text-violet-200',
    ring: 'ring-1 ring-violet-500/35',
  },
]);

/** MEGA-HASH · Gen 11 · oro supremo */
export const MEGA_HASH_CARD_THEMES = industrialLineThemes('251, 191, 36', ['251, 191, 36', '255, 255, 255', '245, 158, 11'], [
  {
    label: 'UNIT',
    shell: 'border-yellow-600/45 bg-gradient-to-b from-yellow-950/55 via-[#2a2005] to-[#050810]',
    hero: 'bg-[radial-gradient(ellipse_at_center,rgba(251,191,36,0.24)_0%,transparent_70%)]',
    title: 'text-yellow-100',
    statProd: 'text-yellow-300',
    statEnergy: 'text-amber-400',
    ring: 'ring-1 ring-yellow-600/30',
  },
  {
    label: 'CLUSTER',
    shell: 'border-amber-500/45 bg-gradient-to-b from-amber-950/50 via-[#2c2208] to-[#030712]',
    hero: 'bg-[radial-gradient(circle_at_50%_80%,rgba(245,158,11,0.26),transparent_55%)]',
    title: 'text-amber-100',
    statProd: 'text-amber-300',
    statEnergy: 'text-yellow-400',
    ring: 'ring-1 ring-amber-500/30',
  },
  {
    label: 'RACK',
    shell: 'border-yellow-500/40 bg-gradient-to-br from-yellow-900/45 via-[#422006]/50 to-[#030712]',
    hero: 'bg-[radial-gradient(ellipse_at_center,rgba(234,179,8,0.22)_0%,transparent_75%)]',
    title: 'text-yellow-50',
    statProd: 'text-yellow-200',
    statEnergy: 'text-amber-400',
    ring: 'ring-1 ring-yellow-500/30',
  },
  {
    label: 'TITAN',
    shell: 'border-amber-400/45 bg-gradient-to-br from-amber-900/40 via-[#451a03] to-[#030712]',
    hero: 'bg-[radial-gradient(ellipse_at_30%_20%,rgba(255,255,255,0.1)_0%,rgba(251,191,36,0.25)_40%,transparent_70%)]',
    title: 'text-white',
    statProd: 'text-amber-200',
    statEnergy: 'text-yellow-300',
    ring: 'ring-1 ring-amber-400/35',
  },
  {
    label: 'SUPREMACY',
    shell: 'border-white/25 bg-gradient-to-br from-yellow-400/12 via-[#1a1508] to-black',
    hero: 'bg-[radial-gradient(ellipse_at_center,rgba(255,255,255,0.1)_0%,rgba(251,191,36,0.28)_40%,transparent_85%)]',
    title: 'text-white',
    statProd: 'text-yellow-100',
    statEnergy: 'text-amber-100',
    ring: 'ring-1 ring-yellow-400/40',
  },
]);

/** @deprecated Usar temas por línea; se mantiene para compatibilidad */
export const INDUSTRIAL_CARD_THEMES = IRON_FOUNDRY_CARD_THEMES;

const THEME_POOLS: Record<MachineLine, MachineCardTheme[]> = {
  spark: SPARK_CARD_THEMES,
  andromeda: MACHINE_CARD_THEMES,
  nebula: NEBULA_CARD_THEMES,
  titangrid: TITAN_GRID_CARD_THEMES,
  voidrunner: VOID_RUNNER_CARD_THEMES,
  genesisprime: GENESIS_PRIME_CARD_THEMES,
  ironfoundry: IRON_FOUNDRY_CARD_THEMES,
  coredrill: CORE_DRILL_CARD_THEMES,
  fluxreactor: FLUX_REACTOR_CARD_THEMES,
  steelforge: STEEL_FORGE_CARD_THEMES,
  gridmaster: GRID_MASTER_CARD_THEMES,
  megahash: MEGA_HASH_CARD_THEMES,
};

export function getCardTheme(
  tierIndex: number,
  status: MachineStatus,
  line: MachineLine = 'andromeda'
): MachineCardTheme {
  const pool = THEME_POOLS[line];
  const idx = Math.min(Math.max(tierIndex, 0), pool.length - 1);
  const theme = pool[idx];
  const subtitle = i18n.t(`machineThemes.${line}.${idx}`, { defaultValue: theme.subtitle });
  const localized = { ...theme, subtitle };
  if (status === 'broken') {
    return {
      ...localized,
      shell: 'border-red-900/50 bg-gradient-to-b from-red-950/30 to-[#050810]',
      hero: 'bg-gradient-to-t from-[#050810] to-red-950/20',
      particles: ['248, 113, 113', '127, 29, 29', '100, 116, 139'],
      glowRgb: '248, 113, 113',
    };
  }
  if (status === 'maintenance') {
    return {
      ...localized,
      shell: 'border-amber-700/40 bg-gradient-to-b from-amber-950/25 to-[#050810]',
      particles: ['251, 191, 36', '180, 83, 9', '100, 116, 139'],
      glowRgb: '251, 191, 36',
    };
  }
  if (status === 'offline') {
    return {
      ...localized,
      shell: 'border-slate-700/50 bg-gradient-to-b from-slate-950/80 to-[#050810]',
      hero: 'bg-gradient-to-t from-[#050810] to-slate-900/40',
      particles: ['71, 85, 105', '51, 65, 85', '100, 116, 139'],
      glowRgb: '71, 85, 105',
    };
  }
  return localized;
}
