export type SurpriseBoxLine = 'spark' | 'andromeda' | 'nebula' | 'titangrid' | 'voidrunner' | 'genesisprime' | 'ironfoundry' | 'coredrill' | 'fluxreactor' | 'steelforge' | 'gridmaster' | 'megahash';
type FragmentStep = 1 | 2 | 3 | 4 | 5;
export declare const BOX_BULK_QUANTITIES: readonly [1, 3, 5, 10];
export interface BoxRollResult {
    fragmentId: string;
    label: string;
    step: FragmentStep;
}
export declare function rollSurpriseBox(line: SurpriseBoxLine): BoxRollResult[];
export declare function formatBoxRollSummary(rolls: BoxRollResult[]): string;
export declare function parseSurpriseBoxLine(raw: unknown): SurpriseBoxLine | null;
export declare const buySurpriseBox: import("firebase-functions/https").CallableFunction<any, Promise<{
    success?: boolean;
    data?: Record<string, unknown>;
}>, unknown>;
export {};
//# sourceMappingURL=surpriseBoxes.d.ts.map