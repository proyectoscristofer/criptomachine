import { logger } from 'firebase-functions/logger';
import { onSchedule } from 'firebase-functions/v2/scheduler';
import * as admin from 'firebase-admin';
import { db } from './firebaseAdmin';
import { ONE_DAY_MS } from './config/metaBot';
import { createUserNotification } from './userNotifications';
import { FARM_JOB_ASSIGNMENTS, type FarmJobAssignment } from './farmJobs';

const REMINDER_LOG = 'farm_job_reminder_log';
const WINDOW_MS = 60_000; // ±1 min around the 5-min mark
const LEAD_MS = 5 * 60_000;

type ReminderAction = 'energy' | 'claim' | 'repair' | 'turn';

interface FarmAsicLite {
  lastClaim?: number;
  lastEnergyPaid?: number;
  nextRepairDue?: number;
  status?: string;
  durability?: number;
  disasterPaused?: boolean;
}

function inLeadWindow(deadline: number, now: number): boolean {
  const target = deadline - LEAD_MS;
  return now >= target - WINDOW_MS && now <= target + WINDOW_MS;
}

async function sendPushToWorker(
  workerUid: string,
  title: string,
  body: string,
  data: Record<string, string>
): Promise<void> {
  const tokensSnap = await db.collection('users').doc(workerUid).collection('fcmTokens').get();
  if (tokensSnap.empty) return;

  const tokens = tokensSnap.docs.map((d) => String(d.data().token || '')).filter(Boolean);
  if (!tokens.length) return;

  try {
    const res = await admin.messaging().sendEachForMulticast({
      tokens,
      notification: { title, body },
      data: { ...data, click_action: 'OPEN_JOBS' },
      webpush: {
        fcmOptions: { link: '/?tab=jobs' },
      },
    });
    // Drop invalid tokens
    res.responses.forEach((r, i) => {
      if (!r.success) {
        const code = r.error?.code || '';
        if (
          code.includes('registration-token-not-registered') ||
          code.includes('invalid-registration-token')
        ) {
          void tokensSnap.docs[i].ref.delete();
        }
      }
    });
  } catch (err) {
    logger.warn('FCM send failed', { workerUid, err });
  }
}

async function maybeRemind(
  ownerUid: string,
  workerUid: string,
  ownerNickname: string,
  action: ReminderAction,
  deadline: number,
  now: number
): Promise<void> {
  if (!inLeadWindow(deadline, now)) return;
  const logId = `${ownerUid}_${action}_${deadline}`;
  const logRef = db.collection(REMINDER_LOG).doc(logId);
  const existing = await logRef.get();
  if (existing.exists) return;

  await logRef.set({ ownerUid, workerUid, action, deadline, createdAt: now });

  const labels: Record<ReminderAction, string> = {
    energy: 'pagar la luz',
    claim: 'reclamar recompensas',
    repair: 'reparar equipos',
    turn: 'ejecutar el turno de trabajo',
  };
  const actionLabel = labels[action];
  const title = 'Trabajo de granja en 5 min';
  const body = `En la granja de ${ownerNickname}: toca ${actionLabel}.`;

  await createUserNotification({
    uid: workerUid,
    type: 'farm_job_action_reminder',
    params: { ownerNickname, action, ownerUid },
    createdAt: now,
  });

  await sendPushToWorker(workerUid, title, body, {
    ownerUid,
    action,
    ownerNickname,
  });
}

export const dispatchFarmJobReminders = onSchedule(
  {
    schedule: 'every 5 minutes',
    region: 'us-central1',
    timeoutSeconds: 120,
  },
  async () => {
    const now = Date.now();
    const snap = await db
      .collection(FARM_JOB_ASSIGNMENTS)
      .where('active', '==', true)
      .limit(500)
      .get();

    let sent = 0;
    for (const doc of snap.docs) {
      const assignment = doc.data() as FarmJobAssignment;
      const ownerUid = assignment.ownerUid || doc.id;
      const workerUid = assignment.workerUid;
      if (!workerUid) continue;

      const farmSnap = await db.collection('farms').doc(ownerUid).get();
      if (!farmSnap.exists) continue;
      const asics = (farmSnap.data()?.asics ?? []) as FarmAsicLite[];

      // Next turn
      const turnDeadline = (assignment.lastRunAt || 0) + ONE_DAY_MS;
      await maybeRemind(
        ownerUid,
        workerUid,
        assignment.ownerNickname || ownerUid,
        'turn',
        turnDeadline,
        now
      );

      let soonestEnergy = Number.POSITIVE_INFINITY;
      let soonestClaim = Number.POSITIVE_INFINITY;
      let soonestRepair = Number.POSITIVE_INFINITY;

      for (const asic of asics) {
        if (asic.disasterPaused) continue;
        const energyDue = (asic.lastEnergyPaid ?? 0) + ONE_DAY_MS;
        const claimDue = (asic.lastClaim ?? 0) + ONE_DAY_MS;
        if (energyDue < soonestEnergy) soonestEnergy = energyDue;
        if (claimDue < soonestClaim) soonestClaim = claimDue;
        if (asic.nextRepairDue != null && asic.nextRepairDue < soonestRepair) {
          soonestRepair = asic.nextRepairDue;
        }
        if (
          (asic.status === 'broken' || asic.status === 'maintenance' || (asic.durability ?? 100) < 5) &&
          soonestRepair > now
        ) {
          soonestRepair = now + LEAD_MS; // due now → remind in this window
        }
      }

      if (Number.isFinite(soonestEnergy)) {
        await maybeRemind(
          ownerUid,
          workerUid,
          assignment.ownerNickname || ownerUid,
          'energy',
          soonestEnergy,
          now
        );
        sent += 1;
      }
      if (Number.isFinite(soonestClaim)) {
        await maybeRemind(
          ownerUid,
          workerUid,
          assignment.ownerNickname || ownerUid,
          'claim',
          soonestClaim,
          now
        );
        sent += 1;
      }
      if (Number.isFinite(soonestRepair)) {
        await maybeRemind(
          ownerUid,
          workerUid,
          assignment.ownerNickname || ownerUid,
          'repair',
          soonestRepair,
          now
        );
        sent += 1;
      }
    }

    logger.info('dispatchFarmJobReminders done', { assignments: snap.size, approxSent: sent });
  }
);
