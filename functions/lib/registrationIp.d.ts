import { type Transaction } from 'firebase-admin/firestore';
export declare const REGISTRATION_IPS_COLLECTION = "registrationIps";
export declare function normalizeRegistrationIp(raw: string | undefined | null): string;
/** Doc id seguro para IPv4/IPv6 en Firestore. */
export declare function registrationIpDocId(ip: string): string;
export interface RegistrationIpStats {
    registrationIp: string;
    previousAccountCount: number;
    totalAccountCount: number;
}
export declare function readRegistrationIpCount(transaction: Transaction, ip: string): Promise<number>;
/** Registra IP en el usuario e incrementa el índice por IP (solo primer perfil). */
export declare function recordRegistrationIp(transaction: Transaction, uid: string, ip: string, previousAccountCount: number, now: number): RegistrationIpStats;
//# sourceMappingURL=registrationIp.d.ts.map