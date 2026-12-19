"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.dispatchFarmJobReminders = void 0;
const logger_1 = require("firebase-functions/logger");
const scheduler_1 = require("firebase-functions/v2/scheduler");
const admin = __importStar(require("firebase-admin"));
const firebaseAdmin_1 = require("./firebaseAdmin");
const metaBot_1 = require("./config/metaBot");
const userNotifications_1 = require("./userNotifications");
const farmJobs_1 = require("./farmJobs");
const REMINDER_LOG = 'farm_job_reminder_log';
const WINDOW_MS = 60000; // ±1 min around the 5-min mark
const LEAD_MS = 5 * 60000;
function inLeadWindow(deadline, now) {
    const target = deadline - LEAD_MS;
    return now >= target - WINDOW_MS && now <= target + WINDOW_MS;
}
async function sendPushToWorker(workerUid, title, body, data) {
    const tokensSnap = await firebaseAdmin_1.db.collection('users').doc(workerUid).collection('fcmTokens').get();
    if (tokensSnap.empty)
        return;
    const tokens = tokensSnap.docs.map((d) => String(d.data().token || '')).filter(Boolean);
    if (!tokens.length)
        return;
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
                if (code.includes('registration-token-not-registered') ||
                    code.includes('invalid-registration-token')) {
                    void tokensSnap.docs[i].ref.delete();
                }
            }
        });
    }
    catch (err) {
        logger_1.logger.warn('FCM send failed', { workerUid, err });
    }
}
async function maybeRemind(ownerUid, workerUid, ownerNickname, action, deadline, now) {
    if (!inLeadWindow(deadline, now))
        return;
    const logId = `${ownerUid}_${action}_${deadline}`;
    const logRef = firebaseAdmin_1.db.collection(REMINDER_LOG).doc(logId);
    const existing = await logRef.get();
    if (existing.exists)
        return;
    await logRef.set({ ownerUid, workerUid, action, deadline, createdAt: now });
    const labels = {
        energy: 'pagar la luz',
        claim: 'reclamar recompensas',
        repair: 'reparar equipos',
        turn: 'ejecutar el turno de trabajo',
    };
    const actionLabel = labels[action];
    const title = 'Trabajo de granja en 5 min';
    const body = `En la granja de ${ownerNickname}: toca ${actionLabel}.`;
    await (0, userNotifications_1.createUserNotification)({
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
exports.dispatchFarmJobReminders = (0, scheduler_1.onSchedule)({
    schedule: 'every 5 minutes',
    region: 'us-central1',
    timeoutSeconds: 120,
}, async () => {
    const now = Date.now();
    const snap = await firebaseAdmin_1.db
        .collection(farmJobs_1.FARM_JOB_ASSIGNMENTS)
        .where('active', '==', true)
        .limit(500)
        .get();
    let sent = 0;
    for (const doc of snap.docs) {
        const assignment = doc.data();
        const ownerUid = assignment.ownerUid || doc.id;
        const workerUid = assignment.workerUid;
        if (!workerUid)
            continue;
        const farmSnap = await firebaseAdmin_1.db.collection('farms').doc(ownerUid).get();
        if (!farmSnap.exists)
            continue;
        const asics = (farmSnap.data()?.asics ?? []);
        // Next turn
        const turnDeadline = (assignment.lastRunAt || 0) + metaBot_1.ONE_DAY_MS;
        await maybeRemind(ownerUid, workerUid, assignment.ownerNickname || ownerUid, 'turn', turnDeadline, now);
        let soonestEnergy = Number.POSITIVE_INFINITY;
        let soonestClaim = Number.POSITIVE_INFINITY;
        let soonestRepair = Number.POSITIVE_INFINITY;
        for (const asic of asics) {
            if (asic.disasterPaused)
                continue;
            const energyDue = (asic.lastEnergyPaid ?? 0) + metaBot_1.ONE_DAY_MS;
            const claimDue = (asic.lastClaim ?? 0) + metaBot_1.ONE_DAY_MS;
            if (energyDue < soonestEnergy)
                soonestEnergy = energyDue;
            if (claimDue < soonestClaim)
                soonestClaim = claimDue;
            if (asic.nextRepairDue != null && asic.nextRepairDue < soonestRepair) {
                soonestRepair = asic.nextRepairDue;
            }
            if ((asic.status === 'broken' || asic.status === 'maintenance' || (asic.durability ?? 100) < 5) &&
                soonestRepair > now) {
                soonestRepair = now + LEAD_MS; // due now → remind in this window
            }
        }
        if (Number.isFinite(soonestEnergy)) {
            await maybeRemind(ownerUid, workerUid, assignment.ownerNickname || ownerUid, 'energy', soonestEnergy, now);
            sent += 1;
        }
        if (Number.isFinite(soonestClaim)) {
            await maybeRemind(ownerUid, workerUid, assignment.ownerNickname || ownerUid, 'claim', soonestClaim, now);
            sent += 1;
        }
        if (Number.isFinite(soonestRepair)) {
            await maybeRemind(ownerUid, workerUid, assignment.ownerNickname || ownerUid, 'repair', soonestRepair, now);
            sent += 1;
        }
    }
    logger_1.logger.info('dispatchFarmJobReminders done', { assignments: snap.size, approxSent: sent });
});
//# sourceMappingURL=farmJobReminders.js.map