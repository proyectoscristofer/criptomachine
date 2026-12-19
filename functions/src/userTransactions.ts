import * as admin from 'firebase-admin';
import { createUserNotification } from './userNotifications';

function getDb() {
  return admin.firestore();
}

export type UserTransactionType =
  | 'marketplace_purchase'
  | 'marketplace_sale'
  | 'mcm_transfer_sent'
  | 'mcm_transfer_received';

/** User-visible marketplace transaction log (client-readable) */
export async function logUserTransaction(params: {
  uid: string;
  type: UserTransactionType;
  amountMcm: number;
  machineType?: string;
  listingId?: string;
  asicId?: string;
  description?: string;
}): Promise<void> {
  await getDb().collection('user_transactions').add({
    uid: params.uid,
    type: params.type,
    amountMcm: Math.abs(params.amountMcm),
    status: 'completed',
    machineType: params.machineType ?? null,
    listingId: params.listingId ?? null,
    asicId: params.asicId ?? null,
    description: params.description ?? null,
    createdAt: Date.now(),
    ts: Date.now(),
    createdAtServer: admin.firestore.FieldValue.serverTimestamp(),
  });

  await createUserNotification({
    uid: params.uid,
    type: params.type === 'marketplace_purchase' ? 'marketplace_purchase' : 'marketplace_sale',
    params: {
      amount: Math.abs(params.amountMcm),
      machineType: params.machineType ?? '',
    },
  });
}
