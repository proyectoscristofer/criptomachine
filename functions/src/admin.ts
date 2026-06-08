import type { DocumentSnapshot } from 'firebase-admin/firestore';
import { logger } from 'firebase-functions/logger';
import { HttpsError, legacyOnCall } from './callable';
import { admin, db } from './firebaseAdmin';
import { DEFAULT_ADMIN_EMAILS } from './config/adminConfig';
import { enforceAdminRateLimit, type AdminAction } from './security';
import { fetchAdminCustodyAlert } from './custodyBalance';

const NOWPAYMENTS_ADMIN_SECRETS = [
  'NOWPAYMENTS_API_KEY',
  'NOWPAYMENTS_SANDBOX',
] as const;

interface AdminAuth {
  uid: string;
  token: { email?: string };
}

interface UserDoc {
  uid: string;
  email: string;
  balance: number;
  coupons: number;
  hasRecharged: boolean;
  nickname?: string;
  metaBotExpiresAt?: number;
  metaBotEnabled?: boolean;
  farmExtraSlots?: number;
  blocked?: boolean;
  blockedAt?: number;
  blockedReason?: string;
  blockedBy?: string;
  createdAt: number;
  updatedAt: number;
}

interface FarmDoc {
  uid: string;
  asics: Array<{
    id: string;
    type: string;
    status: string;
    production: number;
    energyCost: number;
  }>;
  totalProduction: number;
  totalEnergyCost: number;
}

function parseEnvList(raw: string | undefined): string[] {
  if (!raw) return [];
  return raw
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
}

const ENV_ADMIN_UIDS = parseEnvList(process.env.ADMIN_UIDS);
const ENV_ADMIN_EMAILS = parseEnvList(process.env.ADMIN_EMAILS);

let cachedAdminConfig: { uids: Set<string>; emails: Set<string>; loadedAt: number } | null =
  null;
const ADMIN_CONFIG_TTL_MS = 60_000;

async function loadAdminConfig(): Promise<{ uids: Set<string>; emails: Set<string> }> {
  const now = Date.now();
  if (cachedAdminConfig && now - cachedAdminConfig.loadedAt < ADMIN_CONFIG_TTL_MS) {
    return { uids: cachedAdminConfig.uids, emails: cachedAdminConfig.emails };
  }

  const uids = new Set(ENV_ADMIN_UIDS);
  const emails = new Set([...DEFAULT_ADMIN_EMAILS, ...ENV_ADMIN_EMAILS]);

  try {
    const snap = await db.collection('config').doc('admins').get();
    if (snap.exists) {
      const data = snap.data() as { uids?: string[]; emails?: string[] } | undefined;
      for (const id of data?.uids ?? []) {
        if (id) uids.add(id.trim());
      }
      for (const email of data?.emails ?? []) {
        if (email) emails.add(email.trim().toLowerCase());
      }
    }
  } catch (err) {
    logger.warn('loadAdminConfig failed, using env only', err);
  }

  cachedAdminConfig = { uids, emails, loadedAt: now };
  return { uids, emails };
}

export async function assertIsAdmin(auth: AdminAuth): Promise<void> {
  const { uids, emails } = await loadAdminConfig();
  const email = (auth.token.email ?? '').trim().toLowerCase();

  if (uids.has(auth.uid) || (email && emails.has(email))) {
    return;
  }

  throw new HttpsError('permission-denied', 'Admin access required');
}

export async function isAdmin(auth: AdminAuth): Promise<boolean> {
  try {
    await assertIsAdmin(auth);
    return true;
  } catch {
    return false;
  }
}

function summarizeFarm(farm: FarmDoc | null) {
  const asics = farm?.asics ?? [];
  const byStatus = { active: 0, offline: 0, broken: 0, maintenance: 0 };
  const byType: Record<string, number> = {};

  for (const asic of asics) {
    const status = asic.status as keyof typeof byStatus;
    if (status in byStatus) byStatus[status] += 1;
    byType[asic.type] = (byType[asic.type] ?? 0) + 1;
  }

  return {
    machineCount: asics.length,
    active: byStatus.active,
    offline: byStatus.offline,
    broken: byStatus.broken,
    maintenance: byStatus.maintenance,
    totalProduction: farm?.totalProduction ?? 0,
    totalEnergyCost: farm?.totalEnergyCost ?? 0,
    asicsByType: byType,
  };
}

function metaBotStatus(user: UserDoc, now = Date.now()) {
  const active = user.metaBotExpiresAt != null && user.metaBotExpiresAt > now;
  const enabled = user.metaBotEnabled !== false;
  return {
    active,
    enabled,
    running: active && enabled,
    expiresAt: user.metaBotExpiresAt ?? null,
  };
}

function toAdminUserSummary(user: UserDoc, farm: FarmDoc | null) {
  const farmStats = summarizeFarm(farm);
  return {
    uid: user.uid,
    email: user.email,
    nickname: user.nickname ?? null,
    balance: user.balance,
    coupons: user.coupons,
    hasRecharged: user.hasRecharged,
    metaBot: metaBotStatus(user),
    farmExtraSlots: user.farmExtraSlots ?? 0,
    machineCount: farmStats.machineCount,
    blocked: user.blocked === true,
    blockedAt: user.blockedAt ?? null,
    createdAt: user.createdAt,
  };
}

async function fetchAggregates() {
  const [userCountSnap, usersSnap, farmsSnap] = await Promise.all([
    db.collection('users').count().get(),
    db.collection('users').select('balance').get(),
    db.collection('farms').select('asics').get(),
  ]);

  let totalMcm = 0;
  usersSnap.forEach((doc) => {
    totalMcm += (doc.data().balance as number) ?? 0;
  });

  let activeMachines = 0;
  farmsSnap.forEach((doc) => {
    const asics = (doc.data().asics as FarmDoc['asics']) ?? [];
    activeMachines += asics.filter((a) => a.status === 'active').length;
  });

  const totalMcmInCirculation = Math.round(totalMcm * 100) / 100;
  const custody = await fetchAdminCustodyAlert(totalMcmInCirculation);

  return {
    totalUsers: userCountSnap.data().count,
    totalMcmInCirculation,
    activeMachines,
    custody,
  };
}

async function runAdmin<T>(
  action: AdminAction,
  auth: AdminAuth,
  handler: () => Promise<T>
): Promise<T> {
  await assertIsAdmin(auth);
  await enforceAdminRateLimit(auth.uid, action);
  return handler();
}

export const checkAdminAccess = legacyOnCall(async (_data, auth) => {
  const allowed = await isAdmin(auth);
  return { success: true, data: { isAdmin: allowed } };
});

export const getAdminDashboard = legacyOnCall(
  async (data, auth) => {
  return runAdmin('getAdminDashboard', auth, async () => {
    const page = Math.max(1, Number(data?.page) || 1);
    const pageSize = Math.min(50, Math.max(5, Number(data?.pageSize) || 20));
    const search = String(data?.search ?? '').trim().toLowerCase();
    const includeAggregates = data?.includeAggregates === true || page === 1;

    if (search) {
      let userDoc: DocumentSnapshot | null = null;

      if (search.includes('@')) {
        const q = await db.collection('users').where('email', '==', search).limit(1).get();
        userDoc = q.empty ? null : q.docs[0];
      } else {
        const direct = await db.collection('users').doc(search).get();
        userDoc = direct.exists ? direct : null;
        if (!userDoc) {
          const q = await db
            .collection('users')
            .where('nickname', '==', search)
            .limit(20)
            .get();
          if (!q.empty) {
            const users = await Promise.all(
              q.docs.map(async (d) => {
                const user = d.data() as UserDoc;
                const farmSnap = await db.collection('farms').doc(user.uid).get();
                return toAdminUserSummary(user, farmSnap.exists ? (farmSnap.data() as FarmDoc) : null);
              })
            );
            const aggregates = includeAggregates ? await fetchAggregates() : undefined;
            return {
              success: true,
              data: {
                users,
                page: 1,
                pageSize: users.length,
                hasMore: false,
                aggregates,
              },
            };
          }
        }
      }

      if (!userDoc) {
        return {
          success: true,
          data: {
            users: [],
            page: 1,
            pageSize: 0,
            hasMore: false,
            aggregates: includeAggregates ? await fetchAggregates() : undefined,
          },
        };
      }

      const user = userDoc.data() as UserDoc;
      const farmSnap = await db.collection('farms').doc(user.uid).get();
      const users = [
        toAdminUserSummary(user, farmSnap.exists ? (farmSnap.data() as FarmDoc) : null),
      ];
      const aggregates = includeAggregates ? await fetchAggregates() : undefined;

      return {
        success: true,
        data: { users, page: 1, pageSize: 1, hasMore: false, aggregates },
      };
    }

    let query = db.collection('users').orderBy('createdAt', 'desc').limit(pageSize + 1);

    if (page > 1) {
      const skip = (page - 1) * pageSize;
      const cursorSnap = await db
        .collection('users')
        .orderBy('createdAt', 'desc')
        .limit(skip)
        .get();
      if (cursorSnap.empty) {
        return {
          success: true,
          data: {
            users: [],
            page,
            pageSize,
            hasMore: false,
            aggregates: includeAggregates ? await fetchAggregates() : undefined,
          },
        };
      }
      const lastDoc = cursorSnap.docs[cursorSnap.docs.length - 1];
      query = db
        .collection('users')
        .orderBy('createdAt', 'desc')
        .startAfter(lastDoc)
        .limit(pageSize + 1);
    }

    const usersSnap = await query.get();
    const hasMore = usersSnap.docs.length > pageSize;
    const pageDocs = hasMore ? usersSnap.docs.slice(0, pageSize) : usersSnap.docs;

    const users = await Promise.all(
      pageDocs.map(async (doc) => {
        const user = doc.data() as UserDoc;
        const farmSnap = await db.collection('farms').doc(user.uid).get();
        return toAdminUserSummary(user, farmSnap.exists ? (farmSnap.data() as FarmDoc) : null);
      })
    );

    const aggregates = includeAggregates ? await fetchAggregates() : undefined;

    return {
      success: true,
      data: { users, page, pageSize, hasMore, aggregates },
    };
  });
  },
  { secrets: [...NOWPAYMENTS_ADMIN_SECRETS] }
);

export const getAdminUserDetail = legacyOnCall(async (data, auth) => {
  return runAdmin('getAdminUserDetail', auth, async () => {
    const uid = String(data?.uid ?? '').trim();
    if (!uid) {
      throw new HttpsError('invalid-argument', 'uid required');
    }

    const [userSnap, farmSnap, depositsSnap, withdrawalsSnap, listingsSnap] =
      await Promise.all([
        db.collection('users').doc(uid).get(),
        db.collection('farms').doc(uid).get(),
        db.collection('crypto_deposits').where('uid', '==', uid).limit(10).get(),
        db.collection('withdrawals').where('uid', '==', uid).limit(10).get(),
        db.collection('marketplace_listings').where('sellerId', '==', uid).limit(10).get(),
      ]);

    if (!userSnap.exists) {
      throw new HttpsError('not-found', 'User not found');
    }

    const user = userSnap.data() as UserDoc;
    const farm = farmSnap.exists ? (farmSnap.data() as FarmDoc) : null;
    const farmStats = summarizeFarm(farm);

    return {
      success: true,
      data: {
        user: {
          ...user,
          metaBot: metaBotStatus(user),
        },
        farm: farm
          ? {
              uid: farm.uid,
              totalProduction: farm.totalProduction,
              totalEnergyCost: farm.totalEnergyCost,
              stats: farmStats,
              asics: farm.asics.map((a) => ({
                id: a.id,
                type: a.type,
                status: a.status,
                production: a.production,
                energyCost: a.energyCost,
              })),
            }
          : null,
        recentDeposits: depositsSnap.docs.map((d) => {
          const dep = d.data();
          return {
            id: d.id,
            amountMcm: dep.amountMcm,
            amountUsd: dep.amountUsd,
            asset: dep.asset,
            paymentStatus: dep.paymentStatus,
            credited: dep.credited,
            createdAt: dep.createdAt,
          };
        }),
        recentWithdrawals: withdrawalsSnap.docs.map((d) => {
          const w = d.data();
          return {
            id: d.id,
            amountMcm: w.amountMcm,
            netMcm: w.netMcm,
            status: w.status,
            requestedAt: w.requestedAt,
          };
        }),
        marketplaceListings: listingsSnap.size,
      },
    };
  });
});

export const setUserAccessBlocked = legacyOnCall(async (data, auth) => {
  return runAdmin('setUserAccessBlocked', auth, async () => {
    const uid = String(data?.uid ?? '').trim();
    const blocked = data?.blocked === true;
    const reason = String(data?.reason ?? '').trim().slice(0, 500);

    if (!uid) {
      throw new HttpsError('invalid-argument', 'uid required');
    }

    if (uid === auth.uid) {
      throw new HttpsError('failed-precondition', 'Cannot block your own account');
    }

    const userSnap = await db.collection('users').doc(uid).get();
    if (!userSnap.exists) {
      throw new HttpsError('not-found', 'User not found');
    }

    const user = userSnap.data() as UserDoc;
    const targetIsAdmin = await isAdmin({
      uid,
      token: { email: user.email },
    });
    if (blocked && targetIsAdmin) {
      throw new HttpsError('failed-precondition', 'Cannot block an admin account');
    }

    const now = Date.now();
    const update: Record<string, unknown> = {
      blocked,
      updatedAt: now,
    };

    if (blocked) {
      update.blockedAt = now;
      update.blockedBy = auth.uid;
      if (reason) update.blockedReason = reason;
    } else {
      update.blockedAt = admin.firestore.FieldValue.delete();
      update.blockedBy = admin.firestore.FieldValue.delete();
      update.blockedReason = admin.firestore.FieldValue.delete();
    }

    await db.collection('users').doc(uid).update(update);

    try {
      await admin.auth().updateUser(uid, { disabled: blocked });
    } catch (err) {
      logger.warn('setUserAccessBlocked: auth.updateUser failed', { uid, blocked, err });
    }

    return {
      success: true,
      data: { uid, blocked },
      message: blocked ? 'User access blocked' : 'User access restored',
    };
  });
});

const MAX_ADMIN_RECHARGE_MCM = 1_000_000;

export const adminRechargeMcm = legacyOnCall(async (data, auth) => {
  return runAdmin('adminRechargeMcm', auth, async () => {
    const uid = String(data?.uid ?? '').trim();
    const amount = Number(data?.amount);
    const note = String(data?.note ?? '').trim().slice(0, 200);

    if (!uid) {
      throw new HttpsError('invalid-argument', 'uid required');
    }
    if (!Number.isFinite(amount) || amount <= 0 || amount > MAX_ADMIN_RECHARGE_MCM) {
      throw new HttpsError('invalid-argument', 'Invalid recharge amount');
    }

    const rounded = Math.round(amount * 100) / 100;
    const userRef = db.collection('users').doc(uid);
    const now = Date.now();

    const balances = await db.runTransaction(async (tx) => {
      const snap = await tx.get(userRef);
      if (!snap.exists) {
        throw new HttpsError('not-found', 'User not found');
      }
      const user = snap.data() as UserDoc;
      const previousBalance = user.balance ?? 0;
      const newBalance = Math.round((previousBalance + rounded) * 100) / 100;
      tx.update(userRef, {
        balance: newBalance,
        hasRecharged: true,
        updatedAt: now,
      });
      return { previousBalance, newBalance };
    });

    await db.collection('admin_logs').add({
      action: 'recharge_mcm',
      adminUid: auth.uid,
      targetUid: uid,
      amount: rounded,
      note: note || null,
      previousBalance: balances.previousBalance,
      newBalance: balances.newBalance,
      createdAt: now,
    });

    logger.info('adminRechargeMcm', {
      adminUid: auth.uid,
      targetUid: uid,
      amount: rounded,
      newBalance: balances.newBalance,
    });

    return {
      success: true,
      data: { uid, amount: rounded, newBalance: balances.newBalance },
      message: 'MCM recharged',
    };
  });
});
