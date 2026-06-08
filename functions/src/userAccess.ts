import { HttpsError } from './callable';
import { db } from './firebaseAdmin';

/** Rechaza acciones de jugadores con cuenta bloqueada (admins omitidos en sus propias funciones). */
export async function assertUserNotBlocked(uid: string): Promise<void> {
  const snap = await db.collection('users').doc(uid).get();
  if (!snap.exists) return;

  const data = snap.data() as { blocked?: boolean } | undefined;
  if (data?.blocked === true) {
    throw new HttpsError('permission-denied', 'Account access blocked');
  }
}
