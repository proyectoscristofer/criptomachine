/** Nationality IDs (labels are client-side via i18n). */
export const NATIONALITY_IDS = [
  'argentina',
  'bolivia',
  'brasil',
  'chile',
  'colombia',
  'costaRica',
  'cuba',
  'ecuador',
  'elSalvador',
  'espana',
  'estadosUnidos',
  'guatemala',
  'honduras',
  'mexico',
  'nicaragua',
  'panama',
  'paraguay',
  'peru',
  'puertoRico',
  'republicaDominicana',
  'uruguay',
  'venezuela',
  'alemania',
  'canada',
  'china',
  'francia',
  'india',
  'italia',
  'japon',
  'portugal',
  'reinoUnido',
  'otro',
] as const;

export type NationalityId = (typeof NATIONALITY_IDS)[number];

const ALLOWED_NATIONALITY_SET = new Set<string>(NATIONALITY_IDS);

/** Legacy Spanish display names from pre-i18n clients. */
const LEGACY_NATIONALITY_TO_ID: Record<string, NationalityId> = {
  Argentina: 'argentina',
  Bolivia: 'bolivia',
  Brasil: 'brasil',
  Chile: 'chile',
  Colombia: 'colombia',
  'Costa Rica': 'costaRica',
  Cuba: 'cuba',
  Ecuador: 'ecuador',
  'El Salvador': 'elSalvador',
  España: 'espana',
  'Estados Unidos': 'estadosUnidos',
  Guatemala: 'guatemala',
  Honduras: 'honduras',
  México: 'mexico',
  Nicaragua: 'nicaragua',
  Panamá: 'panama',
  Paraguay: 'paraguay',
  Perú: 'peru',
  'Puerto Rico': 'puertoRico',
  'República Dominicana': 'republicaDominicana',
  Uruguay: 'uruguay',
  Venezuela: 'venezuela',
  Alemania: 'alemania',
  Canadá: 'canada',
  China: 'china',
  Francia: 'francia',
  India: 'india',
  Italia: 'italia',
  Japón: 'japon',
  Portugal: 'portugal',
  'Reino Unido': 'reinoUnido',
  Otro: 'otro',
};

export function normalizeNationality(value: string): NationalityId | null {
  const trimmed = value.trim();
  if (ALLOWED_NATIONALITY_SET.has(trimmed)) {
    return trimmed as NationalityId;
  }
  return LEGACY_NATIONALITY_TO_ID[trimmed] ?? null;
}
