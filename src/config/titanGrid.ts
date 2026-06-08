import { createSeriesHelpers } from './createMachineSeries';

export const TITAN_GRID_TIERS = [
  'TitanGrid-V1',
  'TitanGrid-V2',
  'TitanGrid-V3',
  'TitanGrid-V4',
  'TitanGrid-V5',
] as const;

export type TitanGridTier = (typeof TITAN_GRID_TIERS)[number];

export const titanGridSeries = createSeriesHelpers({
  prefix: 'TitanGrid',
  displayPrefix: 'TITAN-GRID',
  imageDir: 'titan-grid',
  generation: 3,
  tiers: TITAN_GRID_TIERS,
  codenames: {
    'TitanGrid-V1': 'NODE',
    'TitanGrid-V2': 'MATRIX',
    'TitanGrid-V3': 'FORTRESS',
    'TitanGrid-V4': 'COLOSSUS',
    'TitanGrid-V5': 'OVERLORD',
  },
  subtitles: {
    'TitanGrid-V1': 'Nodo base · red industrial Gen 3',
    'TitanGrid-V2': 'Matriz de hash reforzada',
    'TitanGrid-V3': 'Bastión de minería masiva',
    'TitanGrid-V4': 'Coloso de la red MCM',
    'TitanGrid-V5': 'Supremacía del grid · tier máximo',
  },
  evolve: {
    'TitanGrid-V1': 'TitanGrid-V2',
    'TitanGrid-V2': 'TitanGrid-V3',
    'TitanGrid-V3': 'TitanGrid-V4',
    'TitanGrid-V4': 'TitanGrid-V5',
  },
});

export const {
  isType: isTitanGridType,
  getImage: getTitanGridImage,
  getTierIndex: getTitanGridTierIndex,
  getDisplayName: getTitanGridDisplayName,
  canEvolve: canEvolveTitanGrid,
  getEvolutionTarget: getTitanGridEvolutionTarget,
  normalizeFusable: normalizeTitanGridFusableType,
  images: TITAN_GRID_IMAGES,
} = titanGridSeries;

export const TITAN_GRID_EVOLVE = titanGridSeries.evolve;
export const LEGACY_TO_TITAN_GRID = titanGridSeries.legacy ?? {};
