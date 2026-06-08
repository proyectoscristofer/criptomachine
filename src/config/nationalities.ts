/** Nationality IDs for profile registration (labels via i18n `nationalities.{id}`) */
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

/** @deprecated Use NATIONALITY_IDS */
export const NATIONALITIES = NATIONALITY_IDS;
export type Nationality = NationalityId;
