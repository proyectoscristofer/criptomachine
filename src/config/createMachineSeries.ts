import type { MachineType } from '../types';

export interface MachineSeriesConfig<TTier extends string = string> {
  prefix: string;
  displayPrefix: string;
  imageDir: string;
  tiers: readonly TTier[];
  codenames: Record<TTier, string>;
  subtitles: Record<TTier, string>;
  evolve: Partial<Record<TTier, TTier>>;
  legacy?: Partial<Record<string, TTier>>;
  generation: number;
}

export function createSeriesHelpers<TTier extends string>(config: MachineSeriesConfig<TTier>) {
  const { prefix, displayPrefix, imageDir, tiers, codenames, subtitles, evolve, legacy = {} } =
    config;

  const images: Record<string, string> = Object.fromEntries(
    tiers.map((t, i) => [t, `/machines/${imageDir}/v${i + 1}.png`])
  );

  const dirtyImages: Record<string, string> = Object.fromEntries(
    tiers.map((t, i) => [t, `/machines/${imageDir}/dirty/v${i + 1}.png`])
  );

  const isType = (type: string): type is TTier => type.startsWith(`${prefix}-`);

  const getTierKey = (type: string): TTier | null => {
    const normalized = (legacy[type as keyof typeof legacy] ?? type) as TTier;
    return tiers.includes(normalized) ? normalized : null;
  };

  return {
    ...config,
    images,
    dirtyImages,
    isType,
    getTierKey,
    getImage(type: string, dirty = false): string | null {
      const map = dirty ? dirtyImages : images;
      if (map[type]) return map[type];
      const key = legacy[type as keyof typeof legacy];
      return key ? map[key] : null;
    },
    getTierIndex(type: string): number {
      const key = getTierKey(type);
      return key ? tiers.indexOf(key) : 0;
    },
    canEvolve(type: string): boolean {
      const key = (legacy[type as keyof typeof legacy] ?? type) as TTier;
      return key in evolve;
    },
    getEvolutionTarget(type: string): MachineType | null {
      const key = (legacy[type as keyof typeof legacy] ?? type) as TTier;
      return (evolve[key] as MachineType) ?? null;
    },
    normalizeFusable(type: string): TTier | null {
      if (isType(type) && type in evolve) return type;
      return null;
    },
    getDisplayName(type: string): string {
      const key = getTierKey(type);
      return key ? `${displayPrefix} ${codenames[key]}` : type.replace(/-/g, ' ');
    },
    getCodename(type: string): string {
      const key = getTierKey(type);
      return key ? codenames[key] : displayPrefix;
    },
    getSubtitle(type: string): string {
      const key = getTierKey(type);
      return key ? subtitles[key] : '';
    },
  };
}

export type SeriesHelpers = ReturnType<typeof createSeriesHelpers>;
