import { HttpsError } from './callable';
import { db } from './firebaseAdmin';
import { findUserByNickname } from './publicFarm';

const TRANSFER_NICKNAME_RE = /^[a-zA-Z0-9_]{3,16}$/;

export interface ResolvedTransferRecipient {
  uid: string;
  email: string;
  label: string;
}

export async function resolveTransferRecipient(
  input: string
): Promise<ResolvedTransferRecipient> {
  const trimmed = input.trim();
  if (!trimmed) {
    throw new HttpsError(
      'invalid-argument',
      'Indica un correo o nickname válido del destinatario'
    );
  }

  if (trimmed.includes('@')) {
    const email = trimmed.toLowerCase();
    const snap = await db.collection('users').where('email', '==', email).limit(1).get();
    if (snap.empty) {
      throw new HttpsError(
        'not-found',
        'No hay ninguna cuenta con ese correo o nickname'
      );
    }
    const doc = snap.docs[0];
    return {
      uid: doc.id,
      email: String(doc.data().email ?? email),
      label: email,
    };
  }

  if (!TRANSFER_NICKNAME_RE.test(trimmed)) {
    throw new HttpsError(
      'invalid-argument',
      'Indica un correo o nickname válido del destinatario'
    );
  }

  const user = await findUserByNickname(trimmed);
  if (!user?.uid) {
    throw new HttpsError(
      'not-found',
      'No hay ninguna cuenta con ese correo o nickname'
    );
  }

  const userSnap = await db.collection('users').doc(user.uid).get();
  if (!userSnap.exists) {
    throw new HttpsError(
      'not-found',
      'No hay ninguna cuenta con ese correo o nickname'
    );
  }

  const data = userSnap.data()!;
  return {
    uid: user.uid,
    email: String(data.email ?? ''),
    label: String(user.nickname ?? trimmed),
  };
}
