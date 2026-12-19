import { type Transaction } from 'firebase-admin/firestore';
import { type NationalityId } from './config/nationalities';
export declare const USER_REGISTRATION_STATS_PATH = "stats/userRegistrationsByNationality";
export interface RegistrationCountryCounts {
    counts: Partial<Record<NationalityId, number>>;
    total: number;
}
export declare function incrementRegistrationNationality(transaction: Transaction, nationality: NationalityId, now?: number): void;
export declare function getRegistrationCountryCounts(): Promise<RegistrationCountryCounts>;
export declare function getTotalUserCount(): Promise<number>;
export declare function nationalityLabelEs(id: NationalityId): string;
export declare function formatRegistrationCountryLines(stats: RegistrationCountryCounts, escapeHtml: (value: string) => string): string[];
//# sourceMappingURL=userRegistrationStats.d.ts.map