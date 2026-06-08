"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.adminRechargeMcm = exports.setUserAccessBlocked = exports.getAdminUserDetail = exports.getAdminDashboard = exports.checkAdminAccess = void 0;
exports.assertIsAdmin = assertIsAdmin;
exports.isAdmin = isAdmin;
const logger_1 = require("firebase-functions/logger");
const callable_1 = require("./callable");
const firebaseAdmin_1 = require("./firebaseAdmin");
const adminConfig_1 = require("./config/adminConfig");
const security_1 = require("./security");
const custodyBalance_1 = require("./custodyBalance");
const NOWPAYMENTS_ADMIN_SECRETS = [
    'NOWPAYMENTS_API_KEY',
    'NOWPAYMENTS_SANDBOX',
];
function parseEnvList(raw) {
    if (!raw)
        return [];
    return raw
        .split(',')
        .map((s) => s.trim().toLowerCase())
        .filter(Boolean);
}
const ENV_ADMIN_UIDS = parseEnvList(process.env.ADMIN_UIDS);
const ENV_ADMIN_EMAILS = parseEnvList(process.env.ADMIN_EMAILS);
let cachedAdminConfig = null;
const ADMIN_CONFIG_TTL_MS = 60000;
async function loadAdminConfig() {
    const now = Date.now();
    if (cachedAdminConfig && now - cachedAdminConfig.loadedAt < ADMIN_CONFIG_TTL_MS) {
        return { uids: cachedAdminConfig.uids, emails: cachedAdminConfig.emails };
    }
    const uids = new Set(ENV_ADMIN_UIDS);
    const emails = new Set([...adminConfig_1.DEFAULT_ADMIN_EMAILS, ...ENV_ADMIN_EMAILS]);
    try {
        const snap = await firebaseAdmin_1.db.collection('config').doc('admins').get();
        if (snap.exists) {
            const data = snap.data();
            for (const id of data?.uids ?? []) {
                if (id)
                    uids.add(id.trim());
            }
            for (const email of data?.emails ?? []) {
                if (email)
                    emails.add(email.trim().toLowerCase());
            }
        }
    }
    catch (err) {
        logger_1.logger.warn('loadAdminConfig failed, using env only', err);
    }
    cachedAdminConfig = { uids, emails, loadedAt: now };
    return { uids, emails };
}
async function assertIsAdmin(auth) {
    const { uids, emails } = await loadAdminConfig();
    const email = (auth.token.email ?? '').trim().toLowerCase();
    if (uids.has(auth.uid) || (email && emails.has(email))) {
        return;
    }
    throw new callable_1.HttpsError('permission-denied', 'Admin access required');
}
async function isAdmin(auth) {
    try {
        await assertIsAdmin(auth);
        return true;
    }
    catch {
        return false;
    }
}
function summarizeFarm(farm) {
    const asics = farm?.asics ?? [];
    const byStatus = { active: 0, offline: 0, broken: 0, maintenance: 0 };
    const byType = {};
    for (const asic of asics) {
        const status = asic.status;
        if (status in byStatus)
            byStatus[status] += 1;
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
function metaBotStatus(user, now = Date.now()) {
    const active = user.metaBotExpiresAt != null && user.metaBotExpiresAt > now;
    const enabled = user.metaBotEnabled !== false;
    return {
        active,
        enabled,
        running: active && enabled,
        expiresAt: user.metaBotExpiresAt ?? null,
    };
}
function toAdminUserSummary(user, farm) {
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
        firebaseAdmin_1.db.collection('users').count().get(),
        firebaseAdmin_1.db.collection('users').select('balance').get(),
        firebaseAdmin_1.db.collection('farms').select('asics').get(),
    ]);
    let totalMcm = 0;
    usersSnap.forEach((doc) => {
        totalMcm += doc.data().balance ?? 0;
    });
    let activeMachines = 0;
    farmsSnap.forEach((doc) => {
        const asics = doc.data().asics ?? [];
        activeMachines += asics.filter((a) => a.status === 'active').length;
    });
    const totalMcmInCirculation = Math.round(totalMcm * 100) / 100;
    const custody = await (0, custodyBalance_1.fetchAdminCustodyAlert)(totalMcmInCirculation);
    return {
        totalUsers: userCountSnap.data().count,
        totalMcmInCirculation,
        activeMachines,
        custody,
    };
}
async function runAdmin(action, auth, handler) {
    await assertIsAdmin(auth);
    await (0, security_1.enforceAdminRateLimit)(auth.uid, action);
    return handler();
}
exports.checkAdminAccess = (0, callable_1.legacyOnCall)(async (_data, auth) => {
    const allowed = await isAdmin(auth);
    return { success: true, data: { isAdmin: allowed } };
});
exports.getAdminDashboard = (0, callable_1.legacyOnCall)(async (data, auth) => {
    return runAdmin('getAdminDashboard', auth, async () => {
        const page = Math.max(1, Number(data?.page) || 1);
        const pageSize = Math.min(50, Math.max(5, Number(data?.pageSize) || 20));
        const search = String(data?.search ?? '').trim().toLowerCase();
        const includeAggregates = data?.includeAggregates === true || page === 1;
        if (search) {
            let userDoc = null;
            if (search.includes('@')) {
                const q = await firebaseAdmin_1.db.collection('users').where('email', '==', search).limit(1).get();
                userDoc = q.empty ? null : q.docs[0];
            }
            else {
                const direct = await firebaseAdmin_1.db.collection('users').doc(search).get();
                userDoc = direct.exists ? direct : null;
                if (!userDoc) {
                    const q = await firebaseAdmin_1.db
                        .collection('users')
                        .where('nickname', '==', search)
                        .limit(20)
                        .get();
                    if (!q.empty) {
                        const users = await Promise.all(q.docs.map(async (d) => {
                            const user = d.data();
                            const farmSnap = await firebaseAdmin_1.db.collection('farms').doc(user.uid).get();
                            return toAdminUserSummary(user, farmSnap.exists ? farmSnap.data() : null);
                        }));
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
            const user = userDoc.data();
            const farmSnap = await firebaseAdmin_1.db.collection('farms').doc(user.uid).get();
            const users = [
                toAdminUserSummary(user, farmSnap.exists ? farmSnap.data() : null),
            ];
            const aggregates = includeAggregates ? await fetchAggregates() : undefined;
            return {
                success: true,
                data: { users, page: 1, pageSize: 1, hasMore: false, aggregates },
            };
        }
        let query = firebaseAdmin_1.db.collection('users').orderBy('createdAt', 'desc').limit(pageSize + 1);
        if (page > 1) {
            const skip = (page - 1) * pageSize;
            const cursorSnap = await firebaseAdmin_1.db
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
            query = firebaseAdmin_1.db
                .collection('users')
                .orderBy('createdAt', 'desc')
                .startAfter(lastDoc)
                .limit(pageSize + 1);
        }
        const usersSnap = await query.get();
        const hasMore = usersSnap.docs.length > pageSize;
        const pageDocs = hasMore ? usersSnap.docs.slice(0, pageSize) : usersSnap.docs;
        const users = await Promise.all(pageDocs.map(async (doc) => {
            const user = doc.data();
            const farmSnap = await firebaseAdmin_1.db.collection('farms').doc(user.uid).get();
            return toAdminUserSummary(user, farmSnap.exists ? farmSnap.data() : null);
        }));
        const aggregates = includeAggregates ? await fetchAggregates() : undefined;
        return {
            success: true,
            data: { users, page, pageSize, hasMore, aggregates },
        };
    });
}, { secrets: [...NOWPAYMENTS_ADMIN_SECRETS] });
exports.getAdminUserDetail = (0, callable_1.legacyOnCall)(async (data, auth) => {
    return runAdmin('getAdminUserDetail', auth, async () => {
        const uid = String(data?.uid ?? '').trim();
        if (!uid) {
            throw new callable_1.HttpsError('invalid-argument', 'uid required');
        }
        const [userSnap, farmSnap, depositsSnap, withdrawalsSnap, listingsSnap] = await Promise.all([
            firebaseAdmin_1.db.collection('users').doc(uid).get(),
            firebaseAdmin_1.db.collection('farms').doc(uid).get(),
            firebaseAdmin_1.db.collection('crypto_deposits').where('uid', '==', uid).limit(10).get(),
            firebaseAdmin_1.db.collection('withdrawals').where('uid', '==', uid).limit(10).get(),
            firebaseAdmin_1.db.collection('marketplace_listings').where('sellerId', '==', uid).limit(10).get(),
        ]);
        if (!userSnap.exists) {
            throw new callable_1.HttpsError('not-found', 'User not found');
        }
        const user = userSnap.data();
        const farm = farmSnap.exists ? farmSnap.data() : null;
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
exports.setUserAccessBlocked = (0, callable_1.legacyOnCall)(async (data, auth) => {
    return runAdmin('setUserAccessBlocked', auth, async () => {
        const uid = String(data?.uid ?? '').trim();
        const blocked = data?.blocked === true;
        const reason = String(data?.reason ?? '').trim().slice(0, 500);
        if (!uid) {
            throw new callable_1.HttpsError('invalid-argument', 'uid required');
        }
        if (uid === auth.uid) {
            throw new callable_1.HttpsError('failed-precondition', 'Cannot block your own account');
        }
        const userSnap = await firebaseAdmin_1.db.collection('users').doc(uid).get();
        if (!userSnap.exists) {
            throw new callable_1.HttpsError('not-found', 'User not found');
        }
        const user = userSnap.data();
        const targetIsAdmin = await isAdmin({
            uid,
            token: { email: user.email },
        });
        if (blocked && targetIsAdmin) {
            throw new callable_1.HttpsError('failed-precondition', 'Cannot block an admin account');
        }
        const now = Date.now();
        const update = {
            blocked,
            updatedAt: now,
        };
        if (blocked) {
            update.blockedAt = now;
            update.blockedBy = auth.uid;
            if (reason)
                update.blockedReason = reason;
        }
        else {
            update.blockedAt = firebaseAdmin_1.admin.firestore.FieldValue.delete();
            update.blockedBy = firebaseAdmin_1.admin.firestore.FieldValue.delete();
            update.blockedReason = firebaseAdmin_1.admin.firestore.FieldValue.delete();
        }
        await firebaseAdmin_1.db.collection('users').doc(uid).update(update);
        try {
            await firebaseAdmin_1.admin.auth().updateUser(uid, { disabled: blocked });
        }
        catch (err) {
            logger_1.logger.warn('setUserAccessBlocked: auth.updateUser failed', { uid, blocked, err });
        }
        return {
            success: true,
            data: { uid, blocked },
            message: blocked ? 'User access blocked' : 'User access restored',
        };
    });
});
const MAX_ADMIN_RECHARGE_MCM = 1000000;
exports.adminRechargeMcm = (0, callable_1.legacyOnCall)(async (data, auth) => {
    return runAdmin('adminRechargeMcm', auth, async () => {
        const uid = String(data?.uid ?? '').trim();
        const amount = Number(data?.amount);
        const note = String(data?.note ?? '').trim().slice(0, 200);
        if (!uid) {
            throw new callable_1.HttpsError('invalid-argument', 'uid required');
        }
        if (!Number.isFinite(amount) || amount <= 0 || amount > MAX_ADMIN_RECHARGE_MCM) {
            throw new callable_1.HttpsError('invalid-argument', 'Invalid recharge amount');
        }
        const rounded = Math.round(amount * 100) / 100;
        const userRef = firebaseAdmin_1.db.collection('users').doc(uid);
        const now = Date.now();
        const balances = await firebaseAdmin_1.db.runTransaction(async (tx) => {
            const snap = await tx.get(userRef);
            if (!snap.exists) {
                throw new callable_1.HttpsError('not-found', 'User not found');
            }
            const user = snap.data();
            const previousBalance = user.balance ?? 0;
            const newBalance = Math.round((previousBalance + rounded) * 100) / 100;
            tx.update(userRef, {
                balance: newBalance,
                hasRecharged: true,
                updatedAt: now,
            });
            return { previousBalance, newBalance };
        });
        await firebaseAdmin_1.db.collection('admin_logs').add({
            action: 'recharge_mcm',
            adminUid: auth.uid,
            targetUid: uid,
            amount: rounded,
            note: note || null,
            previousBalance: balances.previousBalance,
            newBalance: balances.newBalance,
            createdAt: now,
        });
        logger_1.logger.info('adminRechargeMcm', {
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
//# sourceMappingURL=admin.js.map