import { createSeriesHelpers } from './createMachineSeries';

export const VOID_RUNNER_TIERS = [
  'VoidRunner-V1',
  'VoidRunner-V2',
  'VoidRunner-V3',
  'VoidRunner-V4',
  'VoidRunner-V5',
] as const;

export type VoidRunnerTier = (typeof VOID_RUNNER_TIERS)[number];

export const voidRunnerSeries = createSeriesHelpers({
  prefix: 'VoidRunner',
  displayPrefix: 'VOID-RUNNER',
  imageDir: 'void-runner',
  generation: 4,
  tiers: VOID_RUNNER_TIERS,
  codenames: {
    'VoidRunner-V1': 'SHADE',
    'VoidRunner-V2': 'WISP',
    'VoidRunner-V3': 'PHANTOM',
    'VoidRunner-V4': 'ECLIPSE',
    'VoidRunner-V5': 'ABYSS',
  },
  subtitles: {
    'VoidRunner-V1': 'Sombra inicial · velocidad Gen 4',
    'VoidRunner-V2': 'Espectro de hash acelerado',
    'VoidRunner-V3': 'Fantasma del vacío cuántico',
    'VoidRunner-V4': 'Eclipse de producción total',
    'VoidRunner-V5': 'Abismo infinito · tier máximo',
  },
  evolve: {
    'VoidRunner-V1': 'VoidRunner-V2',
    'VoidRunner-V2': 'VoidRunner-V3',
    'VoidRunner-V3': 'VoidRunner-V4',
    'VoidRunner-V4': 'VoidRunner-V5',
  },
});

export const {
  isType: isVoidRunnerType,
  getImage: getVoidRunnerImage,
  getTierIndex: getVoidRunnerTierIndex,
  getDisplayName: getVoidRunnerDisplayName,
  canEvolve: canEvolveVoidRunner,
  getEvolutionTarget: getVoidRunnerEvolutionTarget,
  normalizeFusable: normalizeVoidRunnerFusableType,
  images: VOID_RUNNER_IMAGES,
} = voidRunnerSeries;

export const VOID_RUNNER_EVOLVE = voidRunnerSeries.evolve;
export const LEGACY_TO_VOID_RUNNER = voidRunnerSeries.legacy ?? {};
