"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.NATIONALITY_IDS = void 0;
exports.normalizeNationality = normalizeNationality;
/** Nationality IDs (labels are client-side via i18n). */
exports.NATIONALITY_IDS = [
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
];
const ALLOWED_NATIONALITY_SET = new Set(exports.NATIONALITY_IDS);
/** Legacy Spanish display names from pre-i18n clients. */
const LEGACY_NATIONALITY_TO_ID = {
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
function normalizeNationality(value) {
    const trimmed = value.trim();
    if (ALLOWED_NATIONALITY_SET.has(trimmed)) {
        return trimmed;
    }
    return LEGACY_NATIONALITY_TO_ID[trimmed] ?? null;
}
//# sourceMappingURL=nationalities.js.map