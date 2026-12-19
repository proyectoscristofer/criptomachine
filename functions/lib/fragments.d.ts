export declare const FRAGMENTS_REQUIRED_FOR_EVOLUTION = 10;
export type MachineLine = 'spark' | 'andromeda' | 'nebula' | 'titangrid' | 'voidrunner' | 'genesisprime' | 'ironfoundry' | 'coredrill' | 'fluxreactor' | 'steelforge' | 'gridmaster' | 'megahash';
export declare function normalizeFusableType(type: string): string;
export declare function seriesUsesFragments(line: MachineLine): boolean;
export declare function getRequiredFragmentId(fromType: string): string | null;
//# sourceMappingURL=fragments.d.ts.map