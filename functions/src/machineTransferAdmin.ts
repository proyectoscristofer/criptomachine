import { HttpsError, legacyOnCall } from './callable';
import { assertIsAdmin } from './admin';
import { enforceAdminRateLimit } from './security';
import { db } from './firebaseAdmin';
import { assertFarmHasSlotForMachine } from './farmSlots';
import { MACHINE_CONFIGS } from './machines';

const TRANSFER_FEE_RATE = 0.1;

export type MachineTransferRequestStatus = 'pending' | 'approved' | 'rejected';
export type MachineTransferReviewDecision = 'approved' | 'rejected';

interface TransferAsic {
  id: string;
  type: string;
  level: number;
  status: 'active' | 'offline' | 'broken' | 'maintenance';
  production: number;
  energyCost: number;
  boughtAt: number;
  lastClaim: number;
  lastEnergyPaid?: number;
  disasterPaused?: boolean;
  [key: string]: unknown;
}

interface UserDoc {
  uid: string;
  email: string;
  balance: number;
  farmExtraSlots?: number;
}

interface FarmDoc {
  asics: TransferAsic[];
  totalProduction: number;
  totalEnergyCost: number;
}

export interface MachineTransferRequestDoc {
  id: string;
  senderUid: string;
  senderEmail: string;
  recipientUid: string;
  recipientEmail: string;
  recipientLabel: string;
  originalAsicId: string;
  asicType: string;
  fee: number;
  asic: TransferAsic;
  status: MachineTransferRequestStatus;
  createdAt: number;
  updatedAt: number;
  reviewedAt?: number;
  reviewedBy?: string;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function transferFeeForType(type: string): number {
  const cfg = MACHINE_CONFIGS[type];
  if (!cfg) return 0;
  return round2(cfg.price * TRANSFER_FEE_RATE);
}

function recalcFarmTotalsFromAsics(asics: TransferAsic[]) {
  const active = asics.filter((a) => a.status === 'active');
  return {
    totalProduction: active.reduce((s, a) => s + a.production, 0),
    totalEnergyCost: active.reduce((s, a) => s + a.energyCost, 0),
  };
}

function mapRequest(id: string, data: MachineTransferRequestDoc) {
  return {
    id,
    senderUid: data.senderUid,
    senderEmail: data.senderEmail,
    recipientUid: data.recipientUid,
    recipientEmail: data.recipientEmail,
    recipientLabel: data.recipientLabel,
    originalAsicId: data.originalAsicId,
    asicType: data.asicType,
    asicLevel: data.asic?.level ?? 0,
    asicStatus: data.asic?.status ?? 'active',
    fee: data.fee,
    status: data.status ?? 'pending',
    createdAt: data.createdAt,
    updatedAt: data.updatedAt,
    reviewedAt: data.reviewedAt ?? null,
    reviewedBy: data.reviewedBy ?? null,
  };
}

export const getMachineTransferRequestsAdmin = legacyOnCall(async (data, auth) => {
  await assertIsAdmin(auth);
  await enforceAdminRateLimit(auth.uid, 'getMachineTransferRequestsAdmin');

  const limit = Math.min(200, Math.max(10, Number(data?.limit) || 100));
  const statusFilter = String(data?.status ?? 'pending').trim() as MachineTransferRequestStatus | 'all';

  let query = db.collection('machine_transfer_requests').orderBy('createdAt', 'desc');

  if (statusFilter !== 'all') {
    query = query.where('status', '==', statusFilter);
  }

  const snap = await query.limit(limit).get();
  const requests = snap.docs.map((doc) =>
    mapRequest(doc.id, doc.data() as MachineTransferRequestDoc)
  );
  const pendingCount = requests.filter((item) => item.status === 'pending').length;

  return {
    success: true,
    data: {
      requests,
      total: requests.length,
      pendingCount,
    },
  };
});

export const reviewMachineTransferAdmin = legacyOnCall(async (data, auth) => {
  await assertIsAdmin(auth);
  await enforceAdminRateLimit(auth.uid, 'reviewMachineTransferAdmin');

  const requestId = String(data?.requestId ?? '').trim();
  const decision = String(data?.decision ?? '').trim() as MachineTransferReviewDecision;

  if (!requestId) {
    throw new HttpsError('invalid-argument', 'Request id required');
  }
  if (decision !== 'approved' && decision !== 'rejected') {
    throw new HttpsError('invalid-argument', 'Invalid decision');
  }

  const requestRef = db.collection('machine_transfer_requests').doc(requestId);

  const result = await db.runTransaction(async (transaction) => {
    const requestSnap = await transaction.get(requestRef);
    if (!requestSnap.exists) {
      throw new HttpsError('not-found', 'Transfer request not found');
    }

    const request = requestSnap.data() as MachineTransferRequestDoc;
    if (request.status !== 'pending') {
      throw new HttpsError('failed-precondition', 'Transfer request already reviewed');
    }

    const now = Date.now();
    const senderUserRef = db.collection('users').doc(request.senderUid);
    const senderFarmRef = db.collection('farms').doc(request.senderUid);
    const recipientUserRef = db.collection('users').doc(request.recipientUid);
    const recipientFarmRef = db.collection('farms').doc(request.recipientUid);

    const [senderUserSnap, senderFarmSnap, recipientUserSnap, recipientFarmSnap] =
      await Promise.all([
        transaction.get(senderUserRef),
        transaction.get(senderFarmRef),
        transaction.get(recipientUserRef),
        transaction.get(recipientFarmRef),
      ]);

    if (!senderUserSnap.exists || !senderFarmSnap.exists) {
      throw new HttpsError('not-found', 'Sender account not found');
    }
    if (!recipientUserSnap.exists || !recipientFarmSnap.exists) {
      throw new HttpsError('not-found', 'Recipient account not found');
    }

    const senderUser = senderUserSnap.data() as UserDoc;
    const senderFarm = senderFarmSnap.data() as FarmDoc;
    const recipientUser = recipientUserSnap.data() as UserDoc;
    const recipientFarm = recipientFarmSnap.data() as FarmDoc;

    if (decision === 'rejected') {
      const restoredAsic: TransferAsic = {
        ...request.asic,
        id: request.originalAsicId,
      };
      const senderAsics = [...senderFarm.asics, restoredAsic];
      const senderTotals = recalcFarmTotalsFromAsics(senderAsics);

      transaction.update(senderUserRef, {
        balance: round2(senderUser.balance + request.fee),
        updatedAt: now,
      });
      transaction.update(senderFarmRef, {
        asics: senderAsics,
        ...senderTotals,
        updatedAt: now,
      });
    } else {
      assertFarmHasSlotForMachine(recipientFarm.asics.length, recipientUser);

      const transferred: TransferAsic = {
        ...request.asic,
        id: `${request.asicType}-xfer-${now}`,
        boughtAt: now,
        lastClaim: now,
        lastEnergyPaid: now,
      };
      const recipientAsics = [...recipientFarm.asics, transferred];
      const recipientTotals = recalcFarmTotalsFromAsics(recipientAsics);

      transaction.update(recipientFarmRef, {
        asics: recipientAsics,
        ...recipientTotals,
        updatedAt: now,
      });
    }

    transaction.update(requestRef, {
      status: decision,
      updatedAt: now,
      reviewedAt: now,
      reviewedBy: auth!.uid,
    });

    return mapRequest(requestId, {
      ...request,
      status: decision,
      updatedAt: now,
      reviewedAt: now,
      reviewedBy: auth!.uid,
    });
  });

  return {
    success: true,
    message: decision === 'approved' ? 'Transfer approved' : 'Transfer rejected',
    data: result,
  };
});

export { transferFeeForType, round2, recalcFarmTotalsFromAsics };
export type { TransferAsic, UserDoc as TransferUserDoc, FarmDoc as TransferFarmDoc };
