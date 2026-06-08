import type { TFunction } from 'i18next';
import { NATIONALITY_IDS, type NationalityId } from '../config/nationalities';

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

export function resolveNationalityId(value: string): NationalityId | null {
  const trimmed = value.trim();
  if (NATIONALITY_IDS.includes(trimmed as NationalityId)) {
    return trimmed as NationalityId;
  }
  return LEGACY_NATIONALITY_TO_ID[trimmed] ?? null;
}

export function formatNationalityLabel(value: string, t: TFunction): string {
  const id = resolveNationalityId(value);
  if (id) return t(`nationalities.${id}`);
  return value;
}
