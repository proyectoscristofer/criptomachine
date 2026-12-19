import { FieldValue, type Transaction } from 'firebase-admin/firestore';
import { db } from './firebaseAdmin';

export const REGISTRATION_IPS_COLLECTION = 'registrationIps';

export function normalizeRegistrationIp(raw: string | undefined | null): string {
  const trimmed = String(raw ?? '').trim();
  return trimmed || 'unknown';
}

/** Doc id seguro para IPv4/IPv6 en Firestore. */
export function registrationIpDocId(ip: string): string {
  return Buffer.from(normalizeRegistrationIp(ip)).toString('base64url');
}

export interface RegistrationIpStats {
  registrationIp: string;
  previousAccountCount: number;
  totalAccountCount: number;
}

export async function readRegistrationIpCount(
  transaction: Transaction,
  ip: string
): Promise<number> {
  const normalized = normalizeRegistrationIp(ip);
  const ref = db.collection(REGISTRATION_IPS_COLLECTION).doc(registrationIpDocId(normalized));
  const snap = await transaction.get(ref);
  if (!snap.exists) return 0;
  const count = snap.data()?.count;
  return typeof count === 'number' && count > 0 ? count : 0;
}

/** Registra IP en el usuario e incrementa el índice por IP (solo primer perfil). */
export function recordRegistrationIp(
  transaction: Transaction,
  uid: string,
  ip: string,
  previousAccountCount: number,
  now: number
): RegistrationIpStats {
  const registrationIp = normalizeRegistrationIp(ip);
  const totalAccountCount = previousAccountCount + 1;
  const ref = db.collection(REGISTRATION_IPS_COLLECTION).doc(registrationIpDocId(registrationIp));

  transaction.set(
    ref,
    {
      ip: registrationIp,
      count: totalAccountCount,
      uids: FieldValue.arrayUnion(uid),
      updatedAt: now,
      ...(previousAccountCount === 0 ? { firstRegisteredAt: now } : {}),
    },
    { merge: true }
  );

  return { registrationIp, previousAccountCount, totalAccountCount };
}
