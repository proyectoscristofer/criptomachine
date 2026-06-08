import { createSeriesHelpers } from './createMachineSeries';

export const GENESIS_PRIME_TIERS = [
  'GenesisPrime-V1',
  'GenesisPrime-V2',
  'GenesisPrime-V3',
  'GenesisPrime-V4',
  'GenesisPrime-V5',
] as const;

export type GenesisPrimeTier = (typeof GENESIS_PRIME_TIERS)[number];

export const genesisPrimeSeries = createSeriesHelpers({
  prefix: 'GenesisPrime',
  displayPrefix: 'GENESIS-PRIME',
  imageDir: 'genesis-prime',
  generation: 5,
  tiers: GENESIS_PRIME_TIERS,
  codenames: {
    'GenesisPrime-V1': 'SPARK',
    'GenesisPrime-V2': 'ORIGIN',
    'GenesisPrime-V3': 'PARAGON',
    'GenesisPrime-V4': 'ASCEND',
    'GenesisPrime-V5': 'OMEGA',
  },
  subtitles: {
    'GenesisPrime-V1': 'Chispa primordial · elite Gen 5',
    'GenesisPrime-V2': 'Origen del protocolo MCM',
    'GenesisPrime-V3': 'Paragón de eficiencia absoluta',
    'GenesisPrime-V4': 'Ascensión cuántica desplegada',
    'GenesisPrime-V5': 'Omega final · tier máximo',
  },
  evolve: {
    'GenesisPrime-V1': 'GenesisPrime-V2',
    'GenesisPrime-V2': 'GenesisPrime-V3',
    'GenesisPrime-V3': 'GenesisPrime-V4',
    'GenesisPrime-V4': 'GenesisPrime-V5',
  },
});

export const {
  isType: isGenesisPrimeType,
  getImage: getGenesisPrimeImage,
  getTierIndex: getGenesisPrimeTierIndex,
  getDisplayName: getGenesisPrimeDisplayName,
  canEvolve: canEvolveGenesisPrime,
  getEvolutionTarget: getGenesisPrimeEvolutionTarget,
  normalizeFusable: normalizeGenesisPrimeFusableType,
  images: GENESIS_PRIME_IMAGES,
} = genesisPrimeSeries;

export const GENESIS_PRIME_EVOLVE = genesisPrimeSeries.evolve;
export const LEGACY_TO_GENESIS_PRIME = genesisPrimeSeries.legacy ?? {};
