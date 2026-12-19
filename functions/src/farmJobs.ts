import { logger } from 'firebase-functions/logger';
import { onSchedule } from 'firebase-functions/v2/scheduler';
import { HttpsError, economyOnCall, userOnCall } from './callable';
import { assertBalance, assertFarmIntegrity, round2 } from './security';
import { MACHINE_CONFIGS } from './machines';
import { applyRepairPenalties, syncFarmEconomyFromConfig } from './asicEconomy';
import { applyEnergyShutdown } from './energyCycle';
import { REPAIR_CYCLE_MS } from './machineBalance';
import { ONE_DAY_MS } from './config/metaBot';
import { isGameServerId } from './config/gameServers';
import { db } from './firebaseAdmin';
import { queueUserNotification } from './userNotifications';
import {
  claimBotRewards,
  computeFarmPendingActions,
  isRepairDue,
  payBotEnergy,
  runFarmAutomationActions,
  type AutomationAsic,
} from './farmAutomation';

export const FARM_JOB_PROFILES = 'farmJobProfiles';
export const FARM_JOB_REQUESTS = 'farmJobRequests';
export const FARM_JOB_ASSIGNMENTS = 'farmJobAssignments';

const MIN_FEE_MCM = 0.01;
const MAX_FEE_MCM = 10_000;
const MAX_PLAYERS = 200;
const USER_SCAN_LIMIT = 2000;

export interface FarmJobProfile {
  uid: string;
  availableAsWorker: boolean;
  nickname: string;
  nicknameLower: string;
  gameServerId?: string;
  updatedAt: number;
}

export interface FarmJobRequest {
  ownerUid: string;
  workerUid: string;
  ownerNickname: string;
  workerNickname: string;
  feeMcm: number;
  status: 'pending' | 'accepted' | 'rejected' | 'cancelled';
  createdAt: number;
  updatedAt: number;
}

export interface FarmJobAssignment {
  ownerUid: string;
  workerUid: string;
  ownerNickname: string;
  workerNickname: string;
  feeMcm: number;
  active: boolean;
  lastRunAt: number;
  createdAt: number;
  updatedAt: number;
}

function nicknameLabel(user: { nickname?: string; email?: string } | undefined, fallback: string): string {
  const nick = user?.nickname?.trim();
  if (nick) return nick;
  const email = user?.email?.trim();
  if (email) return email;
  return fallback;
}

function parseFee(raw: unknown): number {
  const fee = round2(Number(raw));
  if (!Number.isFinite(fee) || fee < MIN_FEE_MCM || fee > MAX_FEE_MCM) {
    throw new HttpsError(
      'invalid-argument',
      `Fee must be between ${MIN_FEE_MCM} and ${MAX_FEE_MCM} MCM`
    );
  }
  return fee;
}

export async function hasActiveFarmWorker(ownerUid: string): Promise<boolean> {
  const snap = await db.collection(FARM_JOB_ASSIGNMENTS).doc(ownerUid).get();
  if (!snap.exists) return false;
  const data = snap.data() as FarmJobAssignment;
  return data.active === true && Boolean(data.workerUid);
}

/** Opt-in: Quiero ser trabajador */
export const setWorkerAvailability = economyOnCall(
  'setWorkerAvailability',
  async (data, auth) => {
    const uid = auth.uid;
    const availableAsWorker = data?.availableAsWorker === true;
    const now = Date.now();

    const userRef = db.collection('users').doc(uid);
    const profileRef = db.collection(FARM_JOB_PROFILES).doc(uid);

    // Cancel pending outside transaction if turning off (avoids query-in-tx write ordering issues)
    if (!availableAsWorker) {
      const pending = await db
        .collection(FARM_JOB_REQUESTS)
        .where('workerUid', '==', uid)
        .where('status', '==', 'pending')
        .get();
      const batch = db.batch();
      for (const doc of pending.docs) {
        batch.update(doc.ref, { status: 'cancelled', updatedAt: now });
      }
      if (!pending.empty) await batch.commit();
    }

    await db.runTransaction(async (tx) => {
      const userSnap = await tx.get(userRef);
      if (!userSnap.exists) {
        throw new HttpsError('not-found', 'User not found');
      }
      const user = userSnap.data() as {
        nickname?: string;
        nicknameLower?: string;
        gameServerId?: string;
        blocked?: boolean;
      };
      if (user.blocked === true) {
        throw new HttpsError('permission-denied', 'Account blocked');
      }
      const nickname = user.nickname?.trim() || '';
      if (!nickname) {
        throw new HttpsError('failed-precondition', 'Complete your profile nickname first');
      }

      tx.set(
        profileRef,
        {
          uid,
          availableAsWorker,
          nickname,
          nicknameLower: (user.nicknameLower || nickname).toLowerCase(),
          gameServerId: user.gameServerId ?? null,
          updatedAt: now,
        },
        { merge: true }
      );
    });

    return {
      success: true,
      message: availableAsWorker ? 'Ahora puedes recibir ofertas de trabajo' : 'Ya no recibes ofertas',
      data: { availableAsWorker },
    };
  }
);

/** Lista jugadores del servidor + flag availableAsWorker */
export const listFarmJobPlayers = userOnCall(async (data, auth) => {
  const serverId = String(data?.serverId ?? '');
  if (!isGameServerId(serverId)) {
    throw new HttpsError('invalid-argument', 'Invalid serverId');
  }
  const search = String(data?.search ?? '')
    .trim()
    .toLowerCase();

  const usersSnap = await db.collection('users').limit(USER_SCAN_LIMIT).get();
  const profilesSnap = await db.collection(FARM_JOB_PROFILES).get();
  const available = new Map<string, boolean>();
  for (const doc of profilesSnap.docs) {
    const p = doc.data() as FarmJobProfile;
    available.set(doc.id, p.availableAsWorker === true);
  }

  const players: Array<{
    uid: string;
    nickname: string;
    availableAsWorker: boolean;
    isSelf: boolean;
  }> = [];

  for (const doc of usersSnap.docs) {
    const user = doc.data();
    if (user.blocked === true) continue;
    const nickname = String(user.nickname ?? '').trim();
    if (!nickname) continue;
    const assigned = user.gameServerId as string | undefined;
    if (assigned && isGameServerId(assigned) && assigned !== serverId) continue;
    if (search && !nickname.toLowerCase().includes(search)) continue;

    players.push({
      uid: doc.id,
      nickname,
      availableAsWorker: available.get(doc.id) === true,
      isSelf: doc.id === auth.uid,
    });
  }

  players.sort((a, b) => {
    if (a.availableAsWorker !== b.availableAsWorker) return a.availableAsWorker ? -1 : 1;
    return a.nickname.localeCompare(b.nickname, undefined, { sensitivity: 'base' });
  });

  return {
    success: true,
    message: 'ok',
    data: { players: players.slice(0, MAX_PLAYERS) },
  };
});

/** Dueño solicita trabajo a un trabajador disponible */
export const requestFarmJob = economyOnCall('requestFarmJob', async (data, auth) => {
  const ownerUid = auth.uid;
  const workerUid = String(data?.workerUid ?? '').trim();
  const feeMcm = parseFee(data?.feeMcm);

  if (!workerUid || workerUid === ownerUid) {
    throw new HttpsError('invalid-argument', 'Invalid worker');
  }

  const now = Date.now();
  const ownerRef = db.collection('users').doc(ownerUid);
  const workerRef = db.collection('users').doc(workerUid);
  const profileRef = db.collection(FARM_JOB_PROFILES).doc(workerUid);
  const assignmentRef = db.collection(FARM_JOB_ASSIGNMENTS).doc(ownerUid);
  const requestRef = db.collection(FARM_JOB_REQUESTS).doc();

  const existingPending = await db
    .collection(FARM_JOB_REQUESTS)
    .where('ownerUid', '==', ownerUid)
    .where('workerUid', '==', workerUid)
    .where('status', '==', 'pending')
    .limit(1)
    .get();
  if (!existingPending.empty) {
    throw new HttpsError('already-exists', 'Pending request already sent');
  }

  await db.runTransaction(async (tx) => {
    const [ownerSnap, workerSnap, profileSnap, assignmentSnap] = await Promise.all([
      tx.get(ownerRef),
      tx.get(workerRef),
      tx.get(profileRef),
      tx.get(assignmentRef),
    ]);

    if (!ownerSnap.exists || !workerSnap.exists) {
      throw new HttpsError('not-found', 'User not found');
    }

    const owner = ownerSnap.data() as { nickname?: string; email?: string; blocked?: boolean };
    const worker = workerSnap.data() as { nickname?: string; email?: string; blocked?: boolean };
    if (owner.blocked || worker.blocked) {
      throw new HttpsError('permission-denied', 'Account blocked');
    }

    const profile = profileSnap.exists ? (profileSnap.data() as FarmJobProfile) : null;
    if (!profile?.availableAsWorker) {
      throw new HttpsError('failed-precondition', 'That player is not available as a worker');
    }

    if (assignmentSnap.exists && (assignmentSnap.data() as FarmJobAssignment).active) {
      throw new HttpsError('failed-precondition', 'You already have an active worker');
    }

    const ownerNickname = nicknameLabel(owner, ownerUid);
    const workerNickname = nicknameLabel(worker, workerUid);

    tx.set(requestRef, {
      ownerUid,
      workerUid,
      ownerNickname,
      workerNickname,
      feeMcm,
      status: 'pending',
      createdAt: now,
      updatedAt: now,
    } satisfies FarmJobRequest);

    queueUserNotification(tx, {
      uid: workerUid,
      type: 'farm_job_offer_received',
      params: {
        ownerNickname,
        feeMcm,
        requestId: requestRef.id,
      },
      createdAt: now,
    });
  });

  logger.info('requestFarmJob', { ownerUid, workerUid, feeMcm, requestId: requestRef.id });
  return {
    success: true,
    message: 'Solicitud enviada',
    data: { requestId: requestRef.id, feeMcm },
  };
});

/** Trabajador acepta o rechaza */
export const respondFarmJobRequest = economyOnCall(
  'respondFarmJobRequest',
  async (data, auth) => {
    const workerUid = auth.uid;
    const requestId = String(data?.requestId ?? '').trim();
    const accept = data?.accept === true;

    if (!requestId) {
      throw new HttpsError('invalid-argument', 'requestId required');
    }

    const now = Date.now();
    const requestRef = db.collection(FARM_JOB_REQUESTS).doc(requestId);

    const requestSnapPre = await requestRef.get();
    if (!requestSnapPre.exists) {
      throw new HttpsError('not-found', 'Request not found');
    }
    const requestPre = requestSnapPre.data() as FarmJobRequest;
    if (requestPre.workerUid !== workerUid) {
      throw new HttpsError('permission-denied', 'Not your request');
    }

    let otherPendingIds: string[] = [];
    if (accept) {
      const otherPending = await db
        .collection(FARM_JOB_REQUESTS)
        .where('ownerUid', '==', requestPre.ownerUid)
        .where('status', '==', 'pending')
        .get();
      otherPendingIds = otherPending.docs.map((d) => d.id).filter((id) => id !== requestId);
    }

    const result = await db.runTransaction(async (tx) => {
      const requestSnap = await tx.get(requestRef);
      if (!requestSnap.exists) {
        throw new HttpsError('not-found', 'Request not found');
      }
      const request = requestSnap.data() as FarmJobRequest;
      if (request.workerUid !== workerUid) {
        throw new HttpsError('permission-denied', 'Not your request');
      }
      if (request.status !== 'pending') {
        throw new HttpsError('failed-precondition', 'Request is no longer pending');
      }

      const profileSnap = await tx.get(db.collection(FARM_JOB_PROFILES).doc(workerUid));
      const assignmentRef = db.collection(FARM_JOB_ASSIGNMENTS).doc(request.ownerUid);
      const assignmentSnap = await tx.get(assignmentRef);
      const otherRefs = otherPendingIds.map((id) => db.collection(FARM_JOB_REQUESTS).doc(id));
      const otherSnaps = await Promise.all(otherRefs.map((r) => tx.get(r)));

      if (accept) {
        const profile = profileSnap.exists ? (profileSnap.data() as FarmJobProfile) : null;
        if (!profile?.availableAsWorker) {
          throw new HttpsError('failed-precondition', 'Enable worker availability first');
        }
        if (assignmentSnap.exists && (assignmentSnap.data() as FarmJobAssignment).active) {
          throw new HttpsError('failed-precondition', 'Owner already has an active worker');
        }

        tx.update(requestRef, { status: 'accepted', updatedAt: now });
        tx.set(assignmentRef, {
          ownerUid: request.ownerUid,
          workerUid,
          ownerNickname: request.ownerNickname,
          workerNickname: request.workerNickname,
          feeMcm: request.feeMcm,
          active: true,
          lastRunAt: 0,
          createdAt: now,
          updatedAt: now,
        } satisfies FarmJobAssignment);

        otherSnaps.forEach((snap, i) => {
          if (snap.exists && (snap.data() as FarmJobRequest).status === 'pending') {
            tx.update(otherRefs[i], { status: 'cancelled', updatedAt: now });
          }
        });

        queueUserNotification(tx, {
          uid: request.ownerUid,
          type: 'farm_job_offer_accepted',
          params: {
            workerNickname: request.workerNickname,
            feeMcm: request.feeMcm,
            requestId,
          },
          createdAt: now,
        });
      } else {
        tx.update(requestRef, { status: 'rejected', updatedAt: now });
        queueUserNotification(tx, {
          uid: request.ownerUid,
          type: 'farm_job_offer_rejected',
          params: {
            workerNickname: request.workerNickname,
            requestId,
          },
          createdAt: now,
        });
      }

      return { accept, ownerUid: request.ownerUid };
    });

    return {
      success: true,
      message: result.accept ? 'Trabajo aceptado' : 'Solicitud rechazada',
      data: result,
    };
  }
);

export const cancelFarmJob = economyOnCall('cancelFarmJob', async (data, auth) => {
  const uid = auth.uid;
  const ownerUid = String(data?.ownerUid ?? uid).trim();
  const now = Date.now();
  const assignmentRef = db.collection(FARM_JOB_ASSIGNMENTS).doc(ownerUid);

  await db.runTransaction(async (tx) => {
    const snap = await tx.get(assignmentRef);
    if (!snap.exists) {
      throw new HttpsError('not-found', 'No active assignment');
    }
    const assignment = snap.data() as FarmJobAssignment;
    if (!assignment.active) {
      throw new HttpsError('failed-precondition', 'Assignment already inactive');
    }
    if (uid !== assignment.ownerUid && uid !== assignment.workerUid) {
      throw new HttpsError('permission-denied', 'Not part of this contract');
    }

    tx.update(assignmentRef, { active: false, updatedAt: now });

    const notifyUid = uid === assignment.ownerUid ? assignment.workerUid : assignment.ownerUid;
    const otherNick =
      uid === assignment.ownerUid ? assignment.ownerNickname : assignment.workerNickname;

    queueUserNotification(tx, {
      uid: notifyUid,
      type: 'farm_job_cancelled',
      params: {
        byNickname: otherNick,
        ownerUid: assignment.ownerUid,
      },
      createdAt: now,
    });
  });

  return { success: true, message: 'Contrato cancelado', data: { ownerUid } };
});

/** Estado del panel Trabajos para el usuario actual */
export const getFarmJobsState = userOnCall(async (_data, auth) => {
  const uid = auth.uid;
  const profileSnap = await db.collection(FARM_JOB_PROFILES).doc(uid).get();
  const availableAsWorker =
    profileSnap.exists && (profileSnap.data() as FarmJobProfile).availableAsWorker === true;

  const [incomingSnap, outgoingSnap, asOwnerSnap, asWorkerSnap] = await Promise.all([
    db.collection(FARM_JOB_REQUESTS).where('workerUid', '==', uid).where('status', '==', 'pending').get(),
    db.collection(FARM_JOB_REQUESTS).where('ownerUid', '==', uid).where('status', '==', 'pending').get(),
    db.collection(FARM_JOB_ASSIGNMENTS).doc(uid).get(),
    db.collection(FARM_JOB_ASSIGNMENTS).where('workerUid', '==', uid).where('active', '==', true).limit(20).get(),
  ]);

  const incoming = incomingSnap.docs.map((d) => ({ id: d.id, ...(d.data() as FarmJobRequest) }));
  const outgoing = outgoingSnap.docs.map((d) => ({ id: d.id, ...(d.data() as FarmJobRequest) }));

  const myAssignmentAsOwner =
    asOwnerSnap.exists && (asOwnerSnap.data() as FarmJobAssignment).active
      ? { id: asOwnerSnap.id, ...(asOwnerSnap.data() as FarmJobAssignment) }
      : null;

  const now = Date.now();
  const myAssignmentsAsWorker = await Promise.all(
    asWorkerSnap.docs.map(async (d) => {
      const assignment = { id: d.id, ...(d.data() as FarmJobAssignment) };
      try {
        const farmSnap = await db.collection('farms').doc(assignment.ownerUid).get();
        if (farmSnap.exists) {
          const farm = farmSnap.data() as { asics?: AutomationAsic[] };
          const asics = farm.asics ?? [];
          const pending = computeFarmPendingActions(asics, now);
          return {
            ...assignment,
            pendingActions: {
              payEnergy: pending.payEnergy,
              claimRewards: pending.claimRewards,
              repair: pending.repair,
            },
            nextActionAt: pending.nextActionAt,
            // Snapshot mínimo para el contador de recompensa en vivo del trabajador
            ownerAsics: asics
              .filter((a) => a.status === 'active' && !a.disasterPaused)
              .map((a) => ({ lastClaim: a.lastClaim, production: a.production })),
          };
        }
      } catch (err) {
        logger.warn('getFarmJobsState: failed to compute pending actions', {
          ownerUid: assignment.ownerUid,
          err,
        });
      }
      return assignment;
    })
  );

  return {
    success: true,
    message: 'ok',
    data: {
      availableAsWorker,
      incoming,
      outgoing,
      myAssignmentAsOwner,
      myAssignmentsAsWorker,
    },
  };
});

/** Trabajador ejecuta turno en la granja del dueño */
export const runFarmJobTurn = economyOnCall('runFarmJobTurn', async (data, auth) => {
  const workerUid = auth.uid;
  const ownerUid = String(data?.ownerUid ?? '').trim();
  if (!ownerUid) {
    throw new HttpsError('invalid-argument', 'ownerUid required');
  }

  const now = Date.now();
  const assignmentRef = db.collection(FARM_JOB_ASSIGNMENTS).doc(ownerUid);
  const ownerRef = db.collection('users').doc(ownerUid);
  const workerRef = db.collection('users').doc(workerUid);
  const farmRef = db.collection('farms').doc(ownerUid);

  const result = await db.runTransaction(async (tx) => {
    const [assignmentSnap, ownerSnap, workerSnap, farmSnap] = await Promise.all([
      tx.get(assignmentRef),
      tx.get(ownerRef),
      tx.get(workerRef),
      tx.get(farmRef),
    ]);

    if (!assignmentSnap.exists) {
      throw new HttpsError('not-found', 'No assignment');
    }
    const assignment = assignmentSnap.data() as FarmJobAssignment;
    if (!assignment.active || assignment.workerUid !== workerUid) {
      throw new HttpsError('permission-denied', 'Not the assigned worker');
    }
    if (now - (assignment.lastRunAt || 0) < ONE_DAY_MS) {
      throw new HttpsError('failed-precondition', 'Turn already run in the last 24h');
    }
    if (!ownerSnap.exists || !workerSnap.exists || !farmSnap.exists) {
      throw new HttpsError('not-found', 'Owner, worker or farm missing');
    }

    const owner = ownerSnap.data() as {
      uid?: string;
      balance: number;
      coupons: number;
      updatedAt: number;
    };
    const worker = workerSnap.data() as { balance: number; coupons?: number; updatedAt: number };
    let farm = syncFarmEconomyFromConfig(farmSnap.data() as {
      uid: string;
      asics: Array<{
        id: string;
        type: string;
        level: number;
        status: 'active' | 'offline' | 'broken' | 'maintenance';
        durability: number;
        maxDurability?: number;
        energyCost: number;
        production: number;
        lastClaim: number;
        lastEnergyPaid?: number;
        createdAt: number;
        boughtAt: number;
        nextRepairDue?: number;
        offlineSince?: number;
        disasterPaused?: boolean;
        profitMultiplier?: number;
        totalEarned?: number;
      }>;
      totalProduction: number;
      totalEnergyCost: number;
      updatedAt: number;
    });

    assertFarmIntegrity(farm.asics, MACHINE_CONFIGS);

    const feeMcm = round2(assignment.feeMcm);
    const automation = runFarmAutomationActions(
      { balance: owner.balance, coupons: owner.coupons ?? 0, updatedAt: owner.updatedAt },
      { ...farm, uid: ownerUid },
      now,
      { chargeServiceFee: false }
    );

    if (automation.summary.skipped) {
      throw new HttpsError('failed-precondition', 'No farm actions completed for owner');
    }

    farm = {
      uid: ownerUid,
      asics: automation.farm.asics,
      totalProduction: automation.farm.totalProduction,
      totalEnergyCost: automation.farm.totalEnergyCost,
      updatedAt: automation.farm.updatedAt,
    };
    let ownerBalance = automation.user.balance;
    const ownerCoupons = automation.user.coupons;

    // Repair machines due or in maintenance/broken
    let repaired = 0;
    let repairCostTotal = 0;
    const repairedAsics = farm.asics.map((asic) => {
      if (!isRepairDue(asic, now)) return asic;
      const cfg = MACHINE_CONFIGS[asic.type];
      if (!cfg) return asic;
      const cost = cfg.repairCost;
      if (ownerBalance < cost) {
        return asic;
      }
      ownerBalance = round2(ownerBalance - cost);
      repairCostTotal = round2(repairCostTotal + cost);
      repaired += 1;
      return applyRepairPenalties({
        ...asic,
        status: 'active' as const,
        nextRepairDue: now + REPAIR_CYCLE_MS,
      });
    });
    farm.asics = repairedAsics;
    applyEnergyShutdown(farm.asics, now);

    const active = farm.asics.filter((a) => a.status === 'active');
    farm.totalProduction = round2(active.reduce((s, a) => s + a.production, 0));
    farm.totalEnergyCost = round2(active.reduce((s, a) => s + a.energyCost, 0));
    farm.updatedAt = now;

    if (ownerBalance < feeMcm) {
      throw new HttpsError('failed-precondition', 'Owner has insufficient balance for worker fee');
    }

    ownerBalance = round2(ownerBalance - feeMcm);
    const workerBalance = round2((worker.balance ?? 0) + feeMcm);
    assertBalance(ownerBalance);
    assertBalance(workerBalance);

    tx.update(ownerRef, {
      balance: ownerBalance,
      coupons: ownerCoupons,
      updatedAt: now,
    });
    tx.update(workerRef, {
      balance: workerBalance,
      updatedAt: now,
    });
    tx.update(farmRef, {
      asics: farm.asics,
      totalProduction: farm.totalProduction,
      totalEnergyCost: farm.totalEnergyCost,
      updatedAt: now,
    });
    tx.update(assignmentRef, {
      lastRunAt: now,
      updatedAt: now,
    });

    return {
      feeMcm,
      repaired,
      repairCostTotal,
      rewardsClaimed: automation.summary.rewardsClaimed ?? 0,
      energyPaid: automation.summary.energyPaid ?? 0,
      energyCost: automation.summary.energyCost ?? 0,
      ownerBalance,
      workerBalance,
    };
  });

  logger.info('runFarmJobTurn', { ownerUid, workerUid, ...result });
  return {
    success: true,
    message: 'Turno completado',
    data: result,
  };
});

/**
 * Trabajador ejecuta UNA acción concreta (pagar energía, recolectar o reparar).
 * El sueldo se cobra una vez cada 24 h: en la primera acción del ciclo.
 */
export const runFarmJobAction = economyOnCall('runFarmJobAction', async (data, auth) => {
  const workerUid = auth.uid;
  const ownerUid = String(data?.ownerUid ?? '').trim();
  const action = String(data?.action ?? '').trim() as 'energy' | 'claim' | 'repair';

  if (!ownerUid) {
    throw new HttpsError('invalid-argument', 'ownerUid required');
  }
  if (action !== 'energy' && action !== 'claim' && action !== 'repair') {
    throw new HttpsError('invalid-argument', 'Invalid action');
  }

  const now = Date.now();
  const assignmentRef = db.collection(FARM_JOB_ASSIGNMENTS).doc(ownerUid);
  const ownerRef = db.collection('users').doc(ownerUid);
  const workerRef = db.collection('users').doc(workerUid);
  const farmRef = db.collection('farms').doc(ownerUid);

  const result = await db.runTransaction(async (tx) => {
    const [assignmentSnap, ownerSnap, workerSnap, farmSnap] = await Promise.all([
      tx.get(assignmentRef),
      tx.get(ownerRef),
      tx.get(workerRef),
      tx.get(farmRef),
    ]);

    if (!assignmentSnap.exists) {
      throw new HttpsError('not-found', 'No assignment');
    }
    const assignment = assignmentSnap.data() as FarmJobAssignment;
    if (!assignment.active || assignment.workerUid !== workerUid) {
      throw new HttpsError('permission-denied', 'Not the assigned worker');
    }
    if (!ownerSnap.exists || !workerSnap.exists || !farmSnap.exists) {
      throw new HttpsError('not-found', 'Owner, worker or farm missing');
    }

    const owner = ownerSnap.data() as { balance: number; coupons?: number };
    const worker = workerSnap.data() as { balance: number };
    const farm = syncFarmEconomyFromConfig(
      farmSnap.data() as {
        uid: string;
        asics: AutomationAsic[];
        totalProduction: number;
        totalEnergyCost: number;
        updatedAt: number;
      }
    );
    assertFarmIntegrity(farm.asics, MACHINE_CONFIGS);

    let ownerBalance = round2(owner.balance);
    let ownerCoupons = owner.coupons ?? 0;
    let rewardsClaimed = 0;
    let energyPaid = 0;
    let energyCost = 0;
    let couponsUsed = 0;
    let repaired = 0;
    let repairCostTotal = 0;

    if (action === 'energy') {
      const step = payBotEnergy(farm.asics, ownerBalance, ownerCoupons, now);
      if (!step.ok) {
        throw new HttpsError('failed-precondition', 'Owner has insufficient balance for energy');
      }
      if (step.energyPaidCount === 0) {
        throw new HttpsError('failed-precondition', 'No energy payment pending');
      }
      farm.asics = step.asics;
      ownerBalance = step.balance;
      ownerCoupons = step.coupons;
      energyPaid = step.energyPaidCount;
      energyCost = step.energyCost;
      couponsUsed = step.couponsUsed;
    } else if (action === 'claim') {
      applyEnergyShutdown(farm.asics, now);
      const step = claimBotRewards(farm.asics, now);
      if (step.rewardsClaimed <= 0) {
        throw new HttpsError('failed-precondition', 'Nothing to claim yet');
      }
      farm.asics = step.asics;
      rewardsClaimed = step.rewardsClaimed;
      ownerBalance = round2(ownerBalance + rewardsClaimed);
    } else {
      farm.asics = farm.asics.map((asic) => {
        if (!isRepairDue(asic, now)) return asic;
        const cfg = MACHINE_CONFIGS[asic.type];
        if (!cfg) return asic;
        if (ownerBalance < cfg.repairCost) return asic;
        ownerBalance = round2(ownerBalance - cfg.repairCost);
        repairCostTotal = round2(repairCostTotal + cfg.repairCost);
        repaired += 1;
        return applyRepairPenalties({
          ...asic,
          status: 'active' as const,
          nextRepairDue: now + REPAIR_CYCLE_MS,
        });
      });
      if (repaired === 0) {
        throw new HttpsError(
          'failed-precondition',
          'No repairs pending or owner has insufficient balance'
        );
      }
    }

    // Sueldo: una vez por ciclo de 24 h, en la primera acción
    let feeCharged = 0;
    const feeDue = now - (assignment.lastRunAt || 0) >= ONE_DAY_MS;
    if (feeDue) {
      const feeMcm = round2(assignment.feeMcm);
      if (ownerBalance < feeMcm) {
        throw new HttpsError('failed-precondition', 'Owner has insufficient balance for worker fee');
      }
      ownerBalance = round2(ownerBalance - feeMcm);
      feeCharged = feeMcm;
    }

    applyEnergyShutdown(farm.asics, now);
    const active = farm.asics.filter((a) => a.status === 'active');
    farm.totalProduction = round2(active.reduce((s, a) => s + a.production, 0));
    farm.totalEnergyCost = round2(active.reduce((s, a) => s + a.energyCost, 0));

    const workerBalance = round2((worker.balance ?? 0) + feeCharged);
    assertBalance(ownerBalance);
    assertBalance(workerBalance);

    tx.update(ownerRef, { balance: ownerBalance, coupons: ownerCoupons, updatedAt: now });
    if (feeCharged > 0) {
      tx.update(workerRef, { balance: workerBalance, updatedAt: now });
      tx.update(assignmentRef, { lastRunAt: now, updatedAt: now });
    }
    tx.update(farmRef, {
      asics: farm.asics,
      totalProduction: farm.totalProduction,
      totalEnergyCost: farm.totalEnergyCost,
      updatedAt: now,
    });

    const pending = computeFarmPendingActions(farm.asics, now);

    return {
      action,
      feeCharged,
      rewardsClaimed,
      energyPaid,
      energyCost,
      couponsUsed,
      repaired,
      repairCostTotal,
      pendingActions: {
        payEnergy: pending.payEnergy,
        claimRewards: pending.claimRewards,
        repair: pending.repair,
      },
      nextActionAt: pending.nextActionAt,
    };
  });

  logger.info('runFarmJobAction', { ownerUid, workerUid, ...result });
  const messages: Record<typeof result.action, string> = {
    energy: 'Energía pagada',
    claim: 'Ganancias recolectadas',
    repair: 'Equipos reparados',
  };
  return {
    success: true,
    message: messages[result.action],
    data: result,
  };
});

/** Guarda token FCM del trabajador */
export const registerFcmToken = userOnCall(async (data, auth) => {
  const token = String(data?.token ?? '').trim();
  if (!token || token.length < 20) {
    throw new HttpsError('invalid-argument', 'Invalid FCM token');
  }
  const now = Date.now();
  const tokenId = Buffer.from(token).toString('base64url').slice(0, 64);
  await db
    .collection('users')
    .doc(auth.uid)
    .collection('fcmTokens')
    .doc(tokenId)
    .set({ token, updatedAt: now, platform: 'web' }, { merge: true });
  return { success: true, message: 'Token registered' };
});
