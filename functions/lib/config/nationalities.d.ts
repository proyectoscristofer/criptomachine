/** Nationality IDs (labels are client-side via i18n). */
export declare const NATIONALITY_IDS: readonly ["argentina", "bolivia", "brasil", "chile", "colombia", "costaRica", "cuba", "ecuador", "elSalvador", "espana", "estadosUnidos", "guatemala", "honduras", "mexico", "nicaragua", "panama", "paraguay", "peru", "puertoRico", "republicaDominicana", "uruguay", "venezuela", "alemania", "canada", "china", "francia", "india", "italia", "japon", "portugal", "reinoUnido", "otro"];
export type NationalityId = (typeof NATIONALITY_IDS)[number];
export declare function normalizeNationality(value: string): NationalityId | null;
//# sourceMappingURL=nationalities.d.ts.map