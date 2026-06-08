import { createSeriesHelpers } from './createMachineSeries';

export const SPARK_TIERS = [
  'Spark-V1',
  'Spark-V2',
  'Spark-V3',
  'Spark-V4',
  'Spark-V5',
] as const;

export type SparkTier = (typeof SPARK_TIERS)[number];

export const sparkSeries = createSeriesHelpers({
  prefix: 'Spark',
  displayPrefix: 'SPARK',
  imageDir: 'spark',
  generation: 0,
  tiers: SPARK_TIERS,
  codenames: {
    'Spark-V1': 'FLARE',
    'Spark-V2': 'BOLT',
    'Spark-V3': 'SURGE',
    'Spark-V4': 'STORM',
    'Spark-V5': 'NOVA',
  },
  subtitles: {
    'Spark-V1': 'Entrada económica · 18 MCM',
    'Spark-V2': 'Chispa duplicada · hash x2',
    'Spark-V3': 'Núcleo eléctrico activo',
    'Spark-V4': 'Tormenta de minería',
    'Spark-V5': 'Nova máxima · tier final',
  },
  evolve: {
    'Spark-V1': 'Spark-V2',
    'Spark-V2': 'Spark-V3',
    'Spark-V3': 'Spark-V4',
    'Spark-V4': 'Spark-V5',
  },
});

export const {
  isType: isSparkType,
  getImage: getSparkImage,
  getTierIndex: getSparkTierIndex,
  getDisplayName: getSparkDisplayName,
  canEvolve: canEvolveSpark,
  getEvolutionTarget: getSparkEvolutionTarget,
  normalizeFusable: normalizeSparkFusableType,
} = sparkSeries;

export const SPARK_EVOLVE = sparkSeries.evolve;
