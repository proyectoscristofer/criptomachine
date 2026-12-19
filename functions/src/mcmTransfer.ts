import * as admin from 'firebase-admin';
import { economyOnCall, HttpsError } from './callable';
import { db } from './firebaseAdmin';
import {
  getMcmTransferEligibility,
  MCM_TRANSFER_MAX_AMOUNT,
  MCM_TRANSFER_MIN_AMOUNT,
  roundMcm,
} from './config/mcmTransfer';
import { resolveTransferRecipient } from './resolveTransferRecipient';
import { queueUserNotification } from './userNotifications';

interface UserDoc {
  uid: string;
  email: string;
  balance: number;
  blocked?: boolean;
  createdAt: number;
  mcmTransferBypassAgeLock?: boolean;
}

function logMcmTransferTransaction(
  transaction: admin.firestore.Transaction,
  params: {
    uid: string;
    type: 'mcm_transfer_sent' | 'mcm_transfer_received';
    amountMcm: number;
    counterpartyLabel: string;
    counterpartyUid: string;
    transferId: string;
    createdAt: number;
  }
): void {
  const ref = db.collection('user_transactions').doc();
  transaction.set(ref, {
    uid: params.uid,
    type: params.type,
    amountMcm: params.amountMcm,
    status: 'completed',
    description: params.counterpartyLabel,
    counterpartyUid: params.counterpartyUid,
    transferId: params.transferId,
    createdAt: params.createdAt,
    ts: params.createdAt,
    createdAtServer: admin.firestore.FieldValue.serverTimestamp(),
  });
}

export const sendMcm = economyOnCall('sendMcm', async (data, auth) => {
  if (!auth) {
    throw new HttpsError('unauthenticated', 'Must be authenticated');
  }

  const recipientInput = String(data?.recipient ?? '').trim();
  const amountRaw = Number(data?.amountMcm);
  const amountMcm = roundMcm(amountRaw);

  if (!recipientInput) {
    throw new HttpsError('invalid-argument', 'Indica un correo o nickname de destinatario válido');
  }
  if (!Number.isFinite(amountMcm) || amountMcm < MCM_TRANSFER_MIN_AMOUNT) {
    throw new HttpsError(
      'invalid-argument',
      `El monto mínimo para enviar es ${MCM_TRANSFER_MIN_AMOUNT} MCM`
    );
  }
  if (amountMcm > MCM_TRANSFER_MAX_AMOUNT) {
    throw new HttpsError(
      'invalid-argument',
      `El monto máximo por envío es ${MCM_TRANSFER_MAX_AMOUNT} MCM`
    );
  }

  const senderUid = auth.uid;
  const senderEmail = (auth.token.email || '').trim().toLowerCase();
  const recipient = await resolveTransferRecipient(recipientInput);

  if (recipient.uid === senderUid || (recipient.email && recipient.email.toLowerCase() === senderEmail)) {
    throw new HttpsError('failed-precondition', 'No puedes enviarte MCM a ti mismo');
  }

  const result = await db.runTransaction(async (transaction) => {
    const senderRef = db.collection('users').doc(senderUid);
    const recipientRef = db.collection('users').doc(recipient.uid);
    const [senderSnap, recipientSnap] = await Promise.all([
      transaction.get(senderRef),
      transaction.get(recipientRef),
    ]);

    if (!senderSnap.exists || !recipientSnap.exists) {
      throw new HttpsError('not-found', 'Usuario no encontrado');
    }

    const sender = senderSnap.data() as UserDoc;
    const recipientUser = recipientSnap.data() as UserDoc;

    if (sender.blocked === true) {
      throw new HttpsError('failed-precondition', 'Tu cuenta no puede enviar MCM en este momento');
    }
    if (recipientUser.blocked === true) {
      throw new HttpsError('failed-precondition', 'El destinatario no puede recibir MCM en este momento');
    }

    const eligibility = getMcmTransferEligibility(sender.createdAt, {
      bypassAgeLock: sender.mcmTransferBypassAgeLock === true,
    });
    if (!eligibility.allowed) {
      throw new HttpsError(
        'failed-precondition',
        `Solo puedes enviar MCM tras ${eligibility.daysRemaining} día(s) más de antigüedad en el juego`
      );
    }

    if (sender.balance < amountMcm) {
      throw new HttpsError('failed-precondition', 'Saldo insuficiente');
    }

    const now = Date.now();
    const senderBalanceAfter = roundMcm(sender.balance - amountMcm);
    const recipientBalanceAfter = roundMcm(recipientUser.balance + amountMcm);
    const transferRef = db.collection('mcm_transfers').doc();
    const transferId = transferRef.id;

    transaction.update(senderRef, {
      balance: senderBalanceAfter,
      updatedAt: now,
    });
    transaction.update(recipientRef, {
      balance: recipientBalanceAfter,
      updatedAt: now,
    });

    transaction.set(transferRef, {
      id: transferId,
      senderUid,
      senderEmail: sender.email,
      recipientUid: recipient.uid,
      recipientEmail: recipientUser.email,
      recipientLabel: recipient.label,
      amountMcm,
      senderBalanceAfter,
      recipientBalanceAfter,
      createdAt: now,
    });

    logMcmTransferTransaction(transaction, {
      uid: senderUid,
      type: 'mcm_transfer_sent',
      amountMcm,
      counterpartyLabel: recipient.label,
      counterpartyUid: recipient.uid,
      transferId,
      createdAt: now,
    });
    logMcmTransferTransaction(transaction, {
      uid: recipient.uid,
      type: 'mcm_transfer_received',
      amountMcm,
      counterpartyLabel: sender.email || senderUid,
      counterpartyUid: senderUid,
      transferId,
      createdAt: now,
    });

    queueUserNotification(transaction, {
      uid: senderUid,
      type: 'mcm_sent',
      params: {
        amount: amountMcm,
        recipient: recipient.label,
      },
      createdAt: now,
    });
    queueUserNotification(transaction, {
      uid: recipient.uid,
      type: 'mcm_received',
      params: {
        amount: amountMcm,
        sender: sender.email || senderUid,
      },
      createdAt: now,
    });

    return {
      success: true,
      message: `Enviaste ${amountMcm} MCM a ${recipient.label}`,
      data: {
        transferId,
        amountMcm,
        recipientLabel: recipient.label,
        recipientUid: recipient.uid,
        newBalance: senderBalanceAfter,
      },
    };
  });

  return result;
});
