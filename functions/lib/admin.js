"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.updateWithdrawalAdmin = exports.getWithdrawalsHistoryAdmin = exports.getDuplicateWithdrawalWalletsAdmin = exports.adminSetUserWithdrawalPayout = exports.adminResetUserWithdrawPin = exports.adminSetUserWithdrawPin = exports.setLiquidityWithdrawalSystemPauseAdmin = exports.cancelLiquidityDeferredWithdrawalAdmin = exports.getLiquidityDeferredWithdrawalsAdmin = exports.adminSimulateTelegramWithdrawal = exports.adminSimulateTelegramDeposit = exports.adminAdjustUserCoupons = exports.adminSetUserBalance = exports.adminRechargeMcm = exports.setUserMcmTransferAccess = exports.setUserWithdrawalAccess = exports.setUserAccessBlocked = exports.getAdminUserDetail = exports.getAdminCustodySnapshot = exports.getAdminDashboard = exports.checkAdminAccess = void 0;
exports.assertIsAdmin = assertIsAdmin;
exports.isAdmin = isAdmin;
const firestore_1 = require("firebase-admin/firestore");
const logger_1 = require("firebase-functions/logger");
const callable_1 = require("./callable");
const firebaseAdmin_1 = require("./firebaseAdmin");
const adminConfig_1 = require("./config/adminConfig");
const security_1 = require("./security");
const custodyBalance_1 = require("./custodyBalance");
const withdrawalPayouts_1 = require("./withdrawalPayouts");
const telegramNotifications_1 = require("./telegramNotifications");
const withdrawConfig_1 = require("./config/withdrawConfig");
const withdrawals_1 = require("./withdrawals");
const withdrawalPayouts_2 = require("./withdrawalPayouts");
const withdrawPin_1 = require("./withdrawPin");
const withdrawalPayout_1 = require("./config/withdrawalPayout");
const withdrawalWalletDuplicates_1 = require("./withdrawalWalletDuplicates");
const simPlayers_1 = require("./simPlayers");
const energyCycle_1 = require("./energyCycle");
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
function round2(n) {
    return Math.round(n * 100) / 100;
}
function calcNetDailyProduction(production, energyCost) {
    return round2(production - energyCost);
}
/** Producción/energía diaria exacta: solo máquinas minando (activas y sin pausa por desastre). */
function calcFarmMiningEconomy(asics) {
    const byStatus = { active: 0, offline: 0, broken: 0, maintenance: 0 };
    const byType = {};
    let totalProduction = 0;
    let totalEnergyCost = 0;
    let mining = 0;
    for (const asic of asics) {
        const status = asic.status;
        if (status in byStatus)
            byStatus[status] += 1;
        byType[asic.type] = (byType[asic.type] ?? 0) + 1;
        if ((0, energyCycle_1.isMachineMining)(asic)) {
            totalProduction += asic.production ?? 0;
            totalEnergyCost += asic.energyCost ?? 0;
            mining += 1;
        }
    }
    const roundedProduction = round2(totalProduction);
    const roundedEnergy = round2(totalEnergyCost);
    return {
        machineCount: asics.length,
        mining,
        active: byStatus.active,
        offline: byStatus.offline,
        broken: byStatus.broken,
        maintenance: byStatus.maintenance,
        totalProduction: roundedProduction,
        totalEnergyCost: roundedEnergy,
        netDailyProduction: calcNetDailyProduction(roundedProduction, roundedEnergy),
        asicsByType: byType,
    };
}
function summarizeFarm(farm) {
    return calcFarmMiningEconomy(farm?.asics ?? []);
}
/** Lista admin: usa totales persistidos en la granja (evita recalcular toda la flota). */
function summarizeFarmForList(farm) {
    if (!farm) {
        return {
            machineCount: 0,
            totalProduction: 0,
            totalEnergyCost: 0,
            netDailyProduction: 0,
        };
    }
    const production = round2(Number(farm.totalProduction ?? 0));
    const energy = round2(Number(farm.totalEnergyCost ?? 0));
    return {
        machineCount: (farm.asics ?? []).length,
        totalProduction: production,
        totalEnergyCost: energy,
        netDailyProduction: calcNetDailyProduction(production, energy),
    };
}
async function loadDepositTotalsByUid(uids) {
    const map = new Map();
    if (uids.length === 0)
        return map;
    const pairs = await Promise.all(uids.map(async (uid) => {
        const snap = await firebaseAdmin_1.db
            .collection('crypto_deposits')
            .where('uid', '==', uid)
            .where('credited', '==', true)
            .select('amountMcm')
            .get();
        let total = 0;
        snap.forEach((doc) => {
            total += doc.data().amountMcm ?? 0;
        });
        return [uid, round2(total)];
    }));
    for (const [uid, total] of pairs) {
        map.set(uid, total);
    }
    return map;
}
async function loadFarmsByUid(uids) {
    const map = new Map();
    if (uids.length === 0)
        return map;
    const chunkSize = 100;
    for (let i = 0; i < uids.length; i += chunkSize) {
        const chunk = uids.slice(i, i + chunkSize);
        const refs = chunk.map((uid) => firebaseAdmin_1.db.collection('farms').doc(uid));
        const snapshots = await firebaseAdmin_1.db.getAll(...refs);
        for (const snap of snapshots) {
            if (snap.exists) {
                map.set(snap.id, snap.data());
            }
        }
    }
    return map;
}
const ADMIN_USER_SORT_KEYS = new Set([
    'email',
    'balance',
    'totalDepositedMcm',
    'dailyProduction',
    'netDailyProduction',
    'machineCount',
    'referralCount',
    'referralProductionMcm',
]);
function parseAdminSortKey(raw) {
    const key = String(raw ?? '').trim();
    return ADMIN_USER_SORT_KEYS.has(key) ? key : null;
}
function parseAdminSortDirection(raw) {
    return String(raw ?? '').trim().toLowerCase() === 'asc' ? 'asc' : 'desc';
}
function sortAdminUserSummaries(list, key, direction) {
    const factor = direction === 'desc' ? -1 : 1;
    return [...list].sort((a, b) => {
        let cmp = 0;
        switch (key) {
            case 'email':
                cmp = String(a.email ?? '').localeCompare(String(b.email ?? ''), undefined, {
                    sensitivity: 'base',
                });
                break;
            case 'balance':
                cmp = Number(a.balance ?? 0) - Number(b.balance ?? 0);
                break;
            case 'totalDepositedMcm':
                cmp = Number(a.totalDepositedMcm ?? 0) - Number(b.totalDepositedMcm ?? 0);
                break;
            case 'dailyProduction':
                cmp = Number(a.dailyProduction ?? 0) - Number(b.dailyProduction ?? 0);
                break;
            case 'netDailyProduction':
                cmp = Number(a.netDailyProduction ?? 0) - Number(b.netDailyProduction ?? 0);
                break;
            case 'machineCount':
                cmp = Number(a.machineCount ?? 0) - Number(b.machineCount ?? 0);
                break;
            case 'referralCount':
                cmp = Number(a.referralCount ?? 0) - Number(b.referralCount ?? 0);
                break;
            case 'referralProductionMcm':
                cmp = Number(a.referralProductionMcm ?? 0) - Number(b.referralProductionMcm ?? 0);
                break;
        }
        if (cmp === 0)
            cmp = String(a.uid ?? '').localeCompare(String(b.uid ?? ''));
        return cmp * factor;
    });
}
async function fetchAllAdminUserDocs() {
    const docs = [];
    let lastDoc;
    const batchSize = 500;
    while (true) {
        let query = firebaseAdmin_1.db.collection('users').orderBy('createdAt', 'desc').limit(batchSize);
        if (lastDoc) {
            query = firebaseAdmin_1.db.collection('users').orderBy('createdAt', 'desc').startAfter(lastDoc).limit(batchSize);
        }
        const snap = await query.get();
        if (snap.empty)
            break;
        docs.push(...snap.docs);
        if (snap.docs.length < batchSize)
            break;
        lastDoc = snap.docs[snap.docs.length - 1];
    }
    return docs;
}
async function loadReferralProductionByReferrer() {
    const map = new Map();
    const snap = await firebaseAdmin_1.db
        .collection('referral_relations')
        .select('referrerId', 'totalAccruedMcm', 'pendingMcm')
        .get();
    for (const doc of snap.docs) {
        const data = doc.data();
        const referrerId = String(data.referrerId ?? '').trim();
        if (!referrerId)
            continue;
        const amount = round2(round2(Number(data.totalAccruedMcm ?? 0)) + round2(Number(data.pendingMcm ?? 0)));
        map.set(referrerId, round2((map.get(referrerId) ?? 0) + amount));
    }
    return map;
}
function buildReferralStatsForUsers(userDocs, productionByReferrer) {
    const map = new Map();
    for (const doc of userDocs) {
        const referrerId = String(doc.data().referrerId ?? '').trim();
        if (!referrerId)
            continue;
        const stats = map.get(referrerId) ?? emptyReferralStats();
        stats.referralCount += 1;
        map.set(referrerId, stats);
    }
    for (const [referrerId, productionMcm] of productionByReferrer) {
        const stats = map.get(referrerId) ?? emptyReferralStats();
        stats.referralProductionMcm = productionMcm;
        map.set(referrerId, stats);
    }
    return map;
}
async function loadAllAdminUserSummaries(userDocs, sortBy, sortDirection = 'desc') {
    const uids = userDocs.map((doc) => doc.id);
    const [farmsByUid, productionByReferrer] = await Promise.all([
        loadFarmsByUid(uids),
        loadReferralProductionByReferrer(),
    ]);
    const referralStats = buildReferralStatsForUsers(userDocs, productionByReferrer);
    let users = summarizeUsersWithFarms(userDocs, farmsByUid, referralStats);
    if (sortBy) {
        users = sortAdminUserSummaries(users, sortBy, sortDirection);
    }
    return users;
}
function emptyReferralStats() {
    return { referralCount: 0, referralProductionMcm: 0 };
}
async function loadReferralStatsByUid(uids) {
    const map = new Map();
    for (const uid of uids) {
        map.set(uid, emptyReferralStats());
    }
    if (uids.length === 0)
        return map;
    const chunkSize = 30;
    for (let i = 0; i < uids.length; i += chunkSize) {
        const chunk = uids.slice(i, i + chunkSize);
        const [referredSnap, relationsSnap] = await Promise.all([
            firebaseAdmin_1.db.collection('users').where('referrerId', 'in', chunk).select('referrerId').get(),
            firebaseAdmin_1.db
                .collection('referral_relations')
                .where('referrerId', 'in', chunk)
                .select('referrerId', 'totalAccruedMcm', 'pendingMcm')
                .get(),
        ]);
        for (const doc of referredSnap.docs) {
            const referrerId = String(doc.data().referrerId ?? '').trim();
            const stats = map.get(referrerId);
            if (stats)
                stats.referralCount += 1;
        }
        for (const doc of relationsSnap.docs) {
            const data = doc.data();
            const referrerId = String(data.referrerId ?? '').trim();
            const stats = map.get(referrerId);
            if (!stats)
                continue;
            stats.referralProductionMcm = round2(stats.referralProductionMcm +
                round2(Number(data.totalAccruedMcm ?? 0)) +
                round2(Number(data.pendingMcm ?? 0)));
        }
    }
    return map;
}
function emptyReferralDetailMetrics() {
    return {
        referralCount: 0,
        qualifiedReferralCount: 0,
        referredDepositTotalMcm: 0,
        referralProductionMcm: 0,
    };
}
async function loadReferralDetailMetrics(uid, user) {
    const [referralStatsMap, referredSnap] = await Promise.all([
        loadReferralStatsByUid([uid]),
        firebaseAdmin_1.db.collection('users').where('referrerId', '==', uid).select().get(),
    ]);
    const stats = referralStatsMap.get(uid) ?? emptyReferralStats();
    const referredUids = referredSnap.docs.map((doc) => doc.id);
    const depositTotals = await loadDepositTotalsByUid(referredUids);
    let referredDepositTotalMcm = 0;
    for (const total of depositTotals.values()) {
        referredDepositTotalMcm = round2(referredDepositTotalMcm + total);
    }
    return {
        referralCount: stats.referralCount,
        qualifiedReferralCount: user.referralPoints ?? 0,
        referredDepositTotalMcm,
        referralProductionMcm: stats.referralProductionMcm,
    };
}
function summarizeUsersWithFarms(userDocs, farmsByUid, referralStatsByUid) {
    return userDocs.map((doc) => {
        const user = doc.data();
        const farm = farmsByUid.get(doc.id) ?? null;
        const referralStats = referralStatsByUid.get(doc.id) ?? emptyReferralStats();
        return toAdminUserSummary(user, farm, doc.id, user.totalDepositedMcm ?? 0, referralStats);
    });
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
function resolveUserUid(docId, user) {
    const stored = String(user.uid ?? '').trim();
    return stored || docId;
}
async function findAdminUserDocsByNickname(rawSearch) {
    const trimmed = rawSearch.trim();
    if (!trimmed)
        return [];
    const lower = trimmed.toLowerCase();
    const lookupKey = (0, simPlayers_1.nicknameLookupKey)(trimmed);
    const seen = new Set();
    const results = [];
    const collect = (snap) => {
        for (const doc of snap.docs) {
            if (seen.has(doc.id))
                continue;
            seen.add(doc.id);
            results.push(doc);
        }
    };
    collect(await firebaseAdmin_1.db.collection('users').where('nicknameLower', '==', lower).limit(20).get());
    if (lookupKey !== lower) {
        collect(await firebaseAdmin_1.db.collection('users').where('nicknameLower', '==', lookupKey).limit(20).get());
    }
    collect(await firebaseAdmin_1.db.collection('users').where('nickname', '==', trimmed).limit(20).get());
    if (lower !== trimmed) {
        collect(await firebaseAdmin_1.db.collection('users').where('nickname', '==', lower).limit(20).get());
    }
    return results.slice(0, 20);
}
async function searchAdminUserDocs(rawSearch) {
    const trimmed = rawSearch.trim();
    if (!trimmed)
        return [];
    const lower = trimmed.toLowerCase();
    const lookupKey = (0, simPlayers_1.nicknameLookupKey)(trimmed);
    const seen = new Set();
    const results = [];
    const collectDoc = (doc) => {
        if (!doc.exists || seen.has(doc.id))
            return;
        seen.add(doc.id);
        results.push(doc);
    };
    const collectSnap = (snap) => {
        for (const doc of snap.docs)
            collectDoc(doc);
    };
    const queries = [
        firebaseAdmin_1.db.collection('users').doc(trimmed).get().then(collectDoc),
        findAdminUserDocsByNickname(rawSearch).then((docs) => {
            for (const doc of docs)
                collectDoc(doc);
        }),
    ];
    if (lower.includes('@')) {
        queries.push(firebaseAdmin_1.db.collection('users').where('email', '==', lower).limit(10).get().then(collectSnap));
    }
    else if (lower.length >= 2) {
        queries.push(firebaseAdmin_1.db
            .collection('users')
            .where('email', '>=', lower)
            .where('email', '<=', lower + '\uf8ff')
            .limit(15)
            .get()
            .then(collectSnap));
        queries.push(firebaseAdmin_1.db
            .collection('users')
            .where('nicknameLower', '>=', lookupKey)
            .where('nicknameLower', '<=', lookupKey + '\uf8ff')
            .limit(15)
            .get()
            .then(collectSnap));
    }
    await Promise.all(queries);
    return results.slice(0, 20);
}
async function buildAdminSearchResponse(userDocs, includeAggregates, includeCustody, includeActiveMachines) {
    if (userDocs.length === 0) {
        return {
            users: [],
            page: 1,
            pageSize: 0,
            hasMore: false,
            nextCursorDocId: null,
            aggregates: includeAggregates
                ? await fetchAggregates({ includeCustody, includeActiveMachines })
                : undefined,
        };
    }
    const uids = userDocs.map((doc) => doc.id);
    const [farmsByUid, referralStats] = await Promise.all([
        loadFarmsByUid(uids),
        loadReferralStatsByUid(uids),
    ]);
    const users = summarizeUsersWithFarms(userDocs, farmsByUid, referralStats);
    const aggregates = includeAggregates
        ? await fetchAggregates({ includeCustody, includeActiveMachines })
        : undefined;
    return {
        users,
        page: 1,
        pageSize: users.length,
        hasMore: false,
        nextCursorDocId: null,
        aggregates,
    };
}
function toAdminUserDetailUser(user, docId, totalDepositedMcm, referralMetrics = emptyReferralStats()) {
    const uid = resolveUserUid(docId, user);
    return {
        uid,
        email: user.email,
        nickname: user.nickname ?? null,
        balance: user.balance,
        coupons: user.coupons,
        hasRecharged: user.hasRecharged,
        totalDepositedMcm,
        metaBot: metaBotStatus(user),
        farmExtraSlots: user.farmExtraSlots ?? 0,
        machineCount: 0,
        dailyProduction: 0,
        dailyEnergyCost: 0,
        netDailyProduction: 0,
        referralCount: referralMetrics.referralCount,
        referralProductionMcm: referralMetrics.referralProductionMcm,
        blocked: user.blocked === true,
        blockedAt: user.blockedAt ?? null,
        blockedReason: user.blockedReason ?? null,
        withdrawalsBlocked: user.withdrawalsBlocked === true,
        withdrawalsBlockedAt: user.withdrawalsBlockedAt ?? null,
        withdrawalsPayoutPaused: user.withdrawalsPayoutPaused === true,
        withdrawalsPayoutPausedAt: user.withdrawalsPayoutPausedAt ?? null,
        withdrawBypassNewAccountLock: user.withdrawBypassNewAccountLock === true,
        withdrawBypassNewAccountLockAt: user.withdrawBypassNewAccountLockAt ?? null,
        mcmTransferBypassAgeLock: user.mcmTransferBypassAgeLock === true,
        mcmTransferBypassAgeLockAt: user.mcmTransferBypassAgeLockAt ?? null,
        withdrawalAddress: user.withdrawalAddress ?? null,
        withdrawalNetwork: user.withdrawalNetwork ?? null,
        hasWithdrawPin: Boolean(user.withdrawPinHash),
        withdrawPinSetAt: user.withdrawPinSetAt ?? null,
        birthdate: user.birthdate,
        nationality: user.nationality,
        profileComplete: user.profileComplete,
        referrerId: user.referrerId,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
    };
}
function toAdminUserSummary(user, farm, docId, totalDepositedMcm, referralStats = emptyReferralStats()) {
    const uid = resolveUserUid(docId, user);
    const farmStats = summarizeFarmForList(farm);
    return {
        uid,
        email: user.email,
        nickname: user.nickname ?? null,
        balance: user.balance,
        coupons: user.coupons,
        hasRecharged: user.hasRecharged,
        totalDepositedMcm,
        metaBot: metaBotStatus(user),
        farmExtraSlots: user.farmExtraSlots ?? 0,
        machineCount: farmStats.machineCount,
        dailyProduction: farmStats.totalProduction,
        dailyEnergyCost: farmStats.totalEnergyCost,
        netDailyProduction: farmStats.netDailyProduction,
        referralCount: referralStats.referralCount,
        referralProductionMcm: referralStats.referralProductionMcm,
        blocked: user.blocked === true,
        blockedAt: user.blockedAt ?? null,
        blockedReason: user.blockedReason ?? null,
        withdrawalsBlocked: user.withdrawalsBlocked === true,
        withdrawalsBlockedAt: user.withdrawalsBlockedAt ?? null,
        withdrawalsPayoutPaused: user.withdrawalsPayoutPaused === true,
        withdrawalsPayoutPausedAt: user.withdrawalsPayoutPausedAt ?? null,
        withdrawBypassNewAccountLock: user.withdrawBypassNewAccountLock === true,
        withdrawBypassNewAccountLockAt: user.withdrawBypassNewAccountLockAt ?? null,
        mcmTransferBypassAgeLock: user.mcmTransferBypassAgeLock === true,
        mcmTransferBypassAgeLockAt: user.mcmTransferBypassAgeLockAt ?? null,
        createdAt: user.createdAt,
    };
}
async function fetchAggregates(options) {
    const includeCustody = options?.includeCustody === true;
    const includeActiveMachines = options?.includeActiveMachines !== false;
    const includeDepositTotals = options?.includeDepositTotals !== false;
    const [userCountSnap, usersSnap, farmsSnap, depositSumSnap] = await Promise.all([
        firebaseAdmin_1.db.collection('users').count().get(),
        firebaseAdmin_1.db.collection('users').select('balance').get(),
        includeActiveMachines
            ? firebaseAdmin_1.db.collection('farms').select('asics', 'totalProduction', 'totalEnergyCost').get()
            : Promise.resolve(null),
        includeDepositTotals
            ? firebaseAdmin_1.db
                .collection('crypto_deposits')
                .where('credited', '==', true)
                .aggregate({ total: firestore_1.AggregateField.sum('amountMcm') })
                .get()
            : Promise.resolve(null),
    ]);
    let totalMcm = 0;
    usersSnap.forEach((doc) => {
        totalMcm += doc.data().balance ?? 0;
    });
    let activeMachines = 0;
    let totalDailyProduction = 0;
    let totalDailyEnergyCost = 0;
    if (farmsSnap) {
        farmsSnap.forEach((doc) => {
            const data = doc.data();
            const asics = data.asics ?? [];
            for (const asic of asics) {
                if ((0, energyCycle_1.isMachineMining)(asic))
                    activeMachines += 1;
            }
            totalDailyProduction += round2(Number(data.totalProduction ?? 0));
            totalDailyEnergyCost += round2(Number(data.totalEnergyCost ?? 0));
        });
    }
    const totalMcmInCirculation = Math.round(totalMcm * 100) / 100;
    const totalDepositedMcm = depositSumSnap
        ? round2(Number(depositSumSnap.data().total) || 0)
        : 0;
    const custody = includeCustody
        ? await (0, custodyBalance_1.fetchAdminCustodyAlert)(totalMcmInCirculation)
        : undefined;
    return {
        totalUsers: userCountSnap.data().count,
        totalMcmInCirculation,
        activeMachines,
        totalDailyProduction: round2(totalDailyProduction),
        totalDailyEnergyCost: round2(totalDailyEnergyCost),
        totalNetDailyProduction: calcNetDailyProduction(totalDailyProduction, totalDailyEnergyCost),
        ...(includeDepositTotals ? { totalDepositedMcm } : {}),
        ...(custody ? { custody } : {}),
        payoutAutomation: (0, withdrawalPayouts_1.getPayoutAutomationDiagnostics)(),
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
        const pageSize = Math.min(100, Math.max(5, Number(data?.pageSize) || 50));
        const rawSearch = String(data?.search ?? '').trim();
        const search = rawSearch.toLowerCase();
        const includeAggregates = data?.includeAggregates === true;
        const includeCustody = data?.includeCustody === true;
        const includeActiveMachines = data?.includeActiveMachines !== false;
        const cursorDocId = String(data?.cursorDocId ?? '').trim();
        const aggregatesOnly = data?.aggregatesOnly === true;
        const loadAll = data?.loadAll === true;
        const sortBy = parseAdminSortKey(data?.sortBy);
        const sortDirection = parseAdminSortDirection(data?.sortDirection);
        if (aggregatesOnly) {
            const aggregates = includeAggregates
                ? await fetchAggregates({ includeCustody, includeActiveMachines })
                : undefined;
            return {
                success: true,
                data: {
                    users: [],
                    pageSize: 0,
                    hasMore: false,
                    nextCursorDocId: null,
                    aggregates,
                },
            };
        }
        if (loadAll && sortBy) {
            let userDocs = [];
            if (rawSearch) {
                userDocs = await searchAdminUserDocs(rawSearch);
            }
            else {
                userDocs = await fetchAllAdminUserDocs();
            }
            const users = await loadAllAdminUserSummaries(userDocs, sortBy, sortDirection);
            return {
                success: true,
                data: {
                    users,
                    page: 1,
                    pageSize: users.length,
                    hasMore: false,
                    nextCursorDocId: null,
                    allUsersLoaded: true,
                },
            };
        }
        if (rawSearch) {
            const userDocs = await searchAdminUserDocs(rawSearch);
            const data = await buildAdminSearchResponse(userDocs, includeAggregates, includeCustody, includeActiveMachines);
            return { success: true, data };
        }
        let query = firebaseAdmin_1.db.collection('users').orderBy('createdAt', 'desc').limit(pageSize + 1);
        if (cursorDocId) {
            const cursorSnap = await firebaseAdmin_1.db.collection('users').doc(cursorDocId).get();
            if (cursorSnap.exists) {
                query = firebaseAdmin_1.db
                    .collection('users')
                    .orderBy('createdAt', 'desc')
                    .startAfter(cursorSnap)
                    .limit(pageSize + 1);
            }
        }
        const usersSnap = await query.get();
        const hasMore = usersSnap.docs.length > pageSize;
        const pageDocs = hasMore ? usersSnap.docs.slice(0, pageSize) : usersSnap.docs;
        const pageUids = pageDocs.map((doc) => doc.id);
        const [farmsByUid, referralStats] = await Promise.all([
            loadFarmsByUid(pageUids),
            loadReferralStatsByUid(pageUids),
        ]);
        const users = summarizeUsersWithFarms(pageDocs, farmsByUid, referralStats);
        const nextCursorDocId = hasMore ? pageDocs[pageDocs.length - 1]?.id ?? null : null;
        const aggregates = includeAggregates
            ? await fetchAggregates({ includeCustody, includeActiveMachines })
            : undefined;
        return {
            success: true,
            data: {
                users,
                page: cursorDocId ? undefined : 1,
                pageSize,
                hasMore,
                nextCursorDocId,
                aggregates,
            },
        };
    });
}, { secrets: [...withdrawalPayouts_1.PAYKASSA_WITHDRAWAL_SECRETS], vpcEgress: true });
exports.getAdminCustodySnapshot = (0, callable_1.legacyOnCall)(async (data, auth) => {
    return runAdmin('getAdminCustodySnapshot', auth, async () => {
        let mcmInCirculation = Number(data?.mcmInCirculation);
        if (!Number.isFinite(mcmInCirculation) || mcmInCirculation < 0) {
            const usersSnap = await firebaseAdmin_1.db.collection('users').select('balance').get();
            let total = 0;
            usersSnap.forEach((doc) => {
                total += doc.data().balance ?? 0;
            });
            mcmInCirculation = Math.round(total * 100) / 100;
        }
        const custody = await (0, custodyBalance_1.fetchAdminCustodyAlert)(mcmInCirculation);
        return {
            success: true,
            data: { custody },
        };
    });
}, { secrets: [...withdrawalPayouts_1.PAYKASSA_WITHDRAWAL_SECRETS], vpcEgress: true });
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
        const [depositTotals, referralMetrics, sharedWithdrawalWalletAccounts] = await Promise.all([
            loadDepositTotalsByUid([uid]),
            loadReferralDetailMetrics(uid, user),
            (0, withdrawalWalletDuplicates_1.findSharedWithdrawalWalletAccounts)(uid, user.withdrawalNetwork, user.withdrawalAddress),
        ]);
        const totalDepositedMcm = depositTotals.get(uid) ?? user.totalDepositedMcm ?? 0;
        return {
            success: true,
            data: {
                user: toAdminUserDetailUser(user, uid, totalDepositedMcm, {
                    referralCount: referralMetrics.referralCount,
                    referralProductionMcm: referralMetrics.referralProductionMcm,
                }),
                referralMetrics,
                sharedWithdrawalWalletAccounts,
                farm: farm
                    ? {
                        uid: farm.uid,
                        totalProduction: farmStats.totalProduction,
                        totalEnergyCost: farmStats.totalEnergyCost,
                        netDailyProduction: farmStats.netDailyProduction,
                        stats: farmStats,
                        asics: farm.asics.map((a) => ({
                            id: a.id,
                            type: a.type,
                            status: a.status,
                            production: a.production,
                            energyCost: a.energyCost,
                            mining: (0, energyCycle_1.isMachineMining)(a),
                            netDailyProduction: (0, energyCycle_1.isMachineMining)(a)
                                ? calcNetDailyProduction(a.production, a.energyCost)
                                : 0,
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
                        payoutNetwork: w.payoutNetwork ?? null,
                        payoutAddress: w.payoutAddress ?? null,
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
        const reasonRaw = String(data?.reason ?? '').trim().slice(0, 500);
        const allowedReasons = new Set(['multicuentas']);
        const reason = reasonRaw && allowedReasons.has(reasonRaw) ? reasonRaw : reasonRaw ? '' : '';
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
        return {
            success: true,
            data: { uid, blocked, blockedReason: blocked ? reason || null : null },
            message: blocked ? 'User access blocked' : 'User access restored',
        };
    });
});
exports.setUserWithdrawalAccess = (0, callable_1.legacyOnCall)(async (data, auth) => {
    return runAdmin('setUserWithdrawalAccess', auth, async () => {
        const uid = String(data?.uid ?? '').trim();
        const hasBlocked = typeof data?.withdrawalsBlocked === 'boolean';
        const hasBypass = typeof data?.bypassNewAccountLock === 'boolean';
        const hasPayoutPaused = typeof data?.withdrawalsPayoutPaused === 'boolean';
        if (!uid) {
            throw new callable_1.HttpsError('invalid-argument', 'uid required');
        }
        if (!hasBlocked && !hasBypass && !hasPayoutPaused) {
            throw new callable_1.HttpsError('invalid-argument', 'withdrawalsBlocked, bypassNewAccountLock or withdrawalsPayoutPaused required');
        }
        const userSnap = await firebaseAdmin_1.db.collection('users').doc(uid).get();
        if (!userSnap.exists) {
            throw new callable_1.HttpsError('not-found', 'User not found');
        }
        const now = Date.now();
        const update = { updatedAt: now };
        if (hasBlocked) {
            const withdrawalsBlocked = data.withdrawalsBlocked === true;
            update.withdrawalsBlocked = withdrawalsBlocked;
            if (withdrawalsBlocked) {
                update.withdrawalsBlockedAt = now;
                update.withdrawalsBlockedBy = auth.uid;
            }
            else {
                update.withdrawalsBlockedAt = firebaseAdmin_1.admin.firestore.FieldValue.delete();
                update.withdrawalsBlockedBy = firebaseAdmin_1.admin.firestore.FieldValue.delete();
            }
        }
        if (hasPayoutPaused) {
            const withdrawalsPayoutPaused = data.withdrawalsPayoutPaused === true;
            update.withdrawalsPayoutPaused = withdrawalsPayoutPaused;
            if (withdrawalsPayoutPaused) {
                update.withdrawalsPayoutPausedAt = now;
                update.withdrawalsPayoutPausedBy = auth.uid;
            }
            else {
                update.withdrawalsPayoutPausedAt = firebaseAdmin_1.admin.firestore.FieldValue.delete();
                update.withdrawalsPayoutPausedBy = firebaseAdmin_1.admin.firestore.FieldValue.delete();
            }
        }
        if (hasBypass) {
            const bypassNewAccountLock = data.bypassNewAccountLock === true;
            update.withdrawBypassNewAccountLock = bypassNewAccountLock;
            if (bypassNewAccountLock) {
                update.withdrawBypassNewAccountLockAt = now;
                update.withdrawBypassNewAccountLockBy = auth.uid;
            }
            else {
                update.withdrawBypassNewAccountLockAt = firebaseAdmin_1.admin.firestore.FieldValue.delete();
                update.withdrawBypassNewAccountLockBy = firebaseAdmin_1.admin.firestore.FieldValue.delete();
            }
        }
        await firebaseAdmin_1.db.collection('users').doc(uid).update(update);
        let syncedWithdrawals = 0;
        if (hasPayoutPaused) {
            syncedWithdrawals = await (0, withdrawals_1.syncUserWithdrawalsPayoutPause)(uid, data.withdrawalsPayoutPaused === true);
        }
        return {
            success: true,
            data: {
                uid,
                ...(hasBlocked ? { withdrawalsBlocked: data.withdrawalsBlocked === true } : {}),
                ...(hasPayoutPaused
                    ? { withdrawalsPayoutPaused: data.withdrawalsPayoutPaused === true, syncedWithdrawals }
                    : {}),
                ...(hasBypass ? { bypassNewAccountLock: data.bypassNewAccountLock === true } : {}),
            },
            message: 'Withdrawal access updated',
        };
    });
});
exports.setUserMcmTransferAccess = (0, callable_1.legacyOnCall)(async (data, auth) => {
    return runAdmin('setUserMcmTransferAccess', auth, async () => {
        const uid = String(data?.uid ?? '').trim();
        const hasBypass = typeof data?.bypassAgeLock === 'boolean';
        if (!uid) {
            throw new callable_1.HttpsError('invalid-argument', 'uid required');
        }
        if (!hasBypass) {
            throw new callable_1.HttpsError('invalid-argument', 'bypassAgeLock required');
        }
        const userSnap = await firebaseAdmin_1.db.collection('users').doc(uid).get();
        if (!userSnap.exists) {
            throw new callable_1.HttpsError('not-found', 'User not found');
        }
        const now = Date.now();
        const bypassAgeLock = data.bypassAgeLock === true;
        const update = {
            updatedAt: now,
            mcmTransferBypassAgeLock: bypassAgeLock,
        };
        if (bypassAgeLock) {
            update.mcmTransferBypassAgeLockAt = now;
            update.mcmTransferBypassAgeLockBy = auth.uid;
        }
        else {
            update.mcmTransferBypassAgeLockAt = firebaseAdmin_1.admin.firestore.FieldValue.delete();
            update.mcmTransferBypassAgeLockBy = firebaseAdmin_1.admin.firestore.FieldValue.delete();
        }
        await firebaseAdmin_1.db.collection('users').doc(uid).update(update);
        await firebaseAdmin_1.db.collection('admin_logs').add({
            action: 'setUserMcmTransferAccess',
            adminUid: auth.uid,
            targetUid: uid,
            bypassAgeLock,
            createdAt: now,
        });
        return {
            success: true,
            data: { uid, bypassAgeLock },
            message: bypassAgeLock
                ? 'MCM transfer age lock bypass enabled'
                : 'MCM transfer age lock bypass removed',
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
        (0, telegramNotifications_1.fireTelegramNotify)(() => (0, telegramNotifications_1.notifyDepositCredited)({
            depositId: `admin-recharge-${now}`,
            uid,
            amountMcm: rounded,
            amountUsd: rounded,
            asset: 'USDT_BSC',
            simulated: true,
        }), 'admin-recharge');
        return {
            success: true,
            data: { uid, amount: rounded, newBalance: balances.newBalance },
            message: 'MCM recharged',
        };
    });
}, { secrets: [...telegramNotifications_1.TELEGRAM_NOTIFY_SECRETS], vpcEgress: true });
const MAX_ADMIN_BALANCE_MCM = 10000000;
exports.adminSetUserBalance = (0, callable_1.legacyOnCall)(async (data, auth) => {
    return runAdmin('adminSetUserBalance', auth, async () => {
        const uid = String(data?.uid ?? '').trim();
        const balance = Number(data?.balance);
        const note = String(data?.note ?? '').trim().slice(0, 200);
        if (!uid) {
            throw new callable_1.HttpsError('invalid-argument', 'uid required');
        }
        if (!Number.isFinite(balance) || balance < 0 || balance > MAX_ADMIN_BALANCE_MCM) {
            throw new callable_1.HttpsError('invalid-argument', 'Invalid balance');
        }
        const newBalance = Math.round(balance * 100) / 100;
        const userRef = firebaseAdmin_1.db.collection('users').doc(uid);
        const now = Date.now();
        const balances = await firebaseAdmin_1.db.runTransaction(async (tx) => {
            const snap = await tx.get(userRef);
            if (!snap.exists) {
                throw new callable_1.HttpsError('not-found', 'User not found');
            }
            const user = snap.data();
            const previousBalance = user.balance ?? 0;
            const updates = {
                balance: newBalance,
                updatedAt: now,
            };
            if (newBalance > 0) {
                updates.hasRecharged = true;
            }
            tx.update(userRef, updates);
            return { previousBalance, newBalance };
        });
        const delta = Math.round((balances.newBalance - balances.previousBalance) * 100) / 100;
        await firebaseAdmin_1.db.collection('admin_logs').add({
            action: 'set_balance_mcm',
            adminUid: auth.uid,
            targetUid: uid,
            previousBalance: balances.previousBalance,
            newBalance: balances.newBalance,
            delta,
            note: note || null,
            createdAt: now,
        });
        logger_1.logger.info('adminSetUserBalance', {
            adminUid: auth.uid,
            targetUid: uid,
            previousBalance: balances.previousBalance,
            newBalance: balances.newBalance,
            delta,
        });
        return {
            success: true,
            data: {
                uid,
                previousBalance: balances.previousBalance,
                newBalance: balances.newBalance,
                delta,
            },
            message: 'Balance updated',
        };
    });
});
const MAX_ADMIN_COUPONS_ADD = 1000;
const MAX_ADMIN_COUPONS_SET = 10000;
exports.adminAdjustUserCoupons = (0, callable_1.legacyOnCall)(async (data, auth) => {
    return runAdmin('adminAdjustUserCoupons', auth, async () => {
        const uid = String(data?.uid ?? '').trim();
        const mode = String(data?.mode ?? '').trim();
        const amount = Number(data?.amount);
        const note = String(data?.note ?? '').trim().slice(0, 200);
        if (!uid) {
            throw new callable_1.HttpsError('invalid-argument', 'uid required');
        }
        if (mode !== 'add' && mode !== 'set') {
            throw new callable_1.HttpsError('invalid-argument', 'Invalid mode');
        }
        if (!Number.isInteger(amount)) {
            throw new callable_1.HttpsError('invalid-argument', 'Invalid coupon amount');
        }
        if (mode === 'add') {
            if (amount <= 0 || amount > MAX_ADMIN_COUPONS_ADD) {
                throw new callable_1.HttpsError('invalid-argument', 'Invalid coupon amount');
            }
        }
        else if (amount < 0 || amount > MAX_ADMIN_COUPONS_SET) {
            throw new callable_1.HttpsError('invalid-argument', 'Invalid coupon amount');
        }
        const userRef = firebaseAdmin_1.db.collection('users').doc(uid);
        const now = Date.now();
        const couponState = await firebaseAdmin_1.db.runTransaction(async (tx) => {
            const snap = await tx.get(userRef);
            if (!snap.exists) {
                throw new callable_1.HttpsError('not-found', 'User not found');
            }
            const user = snap.data();
            const previousCoupons = user.coupons ?? 0;
            const newCoupons = mode === 'add' ? previousCoupons + amount : amount;
            tx.update(userRef, {
                coupons: newCoupons,
                updatedAt: now,
            });
            return { previousCoupons, newCoupons };
        });
        const delta = couponState.newCoupons - couponState.previousCoupons;
        await firebaseAdmin_1.db.collection('admin_logs').add({
            action: 'adjust_coupons',
            adminUid: auth.uid,
            targetUid: uid,
            mode,
            amount,
            previousCoupons: couponState.previousCoupons,
            newCoupons: couponState.newCoupons,
            delta,
            note: note || null,
            createdAt: now,
        });
        logger_1.logger.info('adminAdjustUserCoupons', {
            adminUid: auth.uid,
            targetUid: uid,
            mode,
            amount,
            previousCoupons: couponState.previousCoupons,
            newCoupons: couponState.newCoupons,
            delta,
        });
        return {
            success: true,
            data: {
                uid,
                previousCoupons: couponState.previousCoupons,
                newCoupons: couponState.newCoupons,
                delta,
            },
            message: 'Coupons updated',
        };
    });
});
const MAX_SIMULATE_TELEGRAM_MCM = 100000;
exports.adminSimulateTelegramDeposit = (0, callable_1.legacyOnCall)(async (data, auth) => {
    return runAdmin('adminSimulateTelegramDeposit', auth, async () => {
        const uid = String(data?.uid ?? '').trim();
        const amountUsd = Number(data?.amountUsd ?? data?.amountMcm ?? 50);
        const amountMcm = Number(data?.amountMcm ?? amountUsd);
        const asset = String(data?.asset ?? 'USDT_BSC').trim();
        if (!uid) {
            throw new callable_1.HttpsError('invalid-argument', 'uid required');
        }
        if (!Number.isFinite(amountMcm) ||
            amountMcm <= 0 ||
            amountMcm > MAX_SIMULATE_TELEGRAM_MCM) {
            throw new callable_1.HttpsError('invalid-argument', 'Invalid amount');
        }
        const userSnap = await firebaseAdmin_1.db.collection('users').doc(uid).get();
        if (!userSnap.exists) {
            throw new callable_1.HttpsError('not-found', 'User not found');
        }
        await (0, telegramNotifications_1.notifyDepositCredited)({
            depositId: `sim-dep-${Date.now()}`,
            uid,
            amountMcm: Math.round(amountMcm * 100) / 100,
            amountUsd: Math.round(amountUsd * 100) / 100,
            asset,
            simulated: true,
        });
        return {
            success: true,
            message: 'Telegram deposit simulation sent',
        };
    });
}, { secrets: [...telegramNotifications_1.TELEGRAM_NOTIFY_SECRETS], vpcEgress: true });
exports.adminSimulateTelegramWithdrawal = (0, callable_1.legacyOnCall)(async (data, auth) => {
    return runAdmin('adminSimulateTelegramWithdrawal', auth, async () => {
        const uid = String(data?.uid ?? '').trim();
        const amountMcm = Number(data?.amountMcm ?? 50);
        const network = String(data?.network ?? 'BEP20').trim();
        if (!uid) {
            throw new callable_1.HttpsError('invalid-argument', 'uid required');
        }
        if (!Number.isFinite(amountMcm) ||
            amountMcm <= 0 ||
            amountMcm > MAX_SIMULATE_TELEGRAM_MCM) {
            throw new callable_1.HttpsError('invalid-argument', 'Invalid amount');
        }
        const userSnap = await firebaseAdmin_1.db.collection('users').doc(uid).get();
        if (!userSnap.exists) {
            throw new callable_1.HttpsError('not-found', 'User not found');
        }
        const user = userSnap.data();
        const feeMcm = (0, withdrawConfig_1.calcWithdrawFee)(amountMcm);
        const netMcm = (0, withdrawConfig_1.calcWithdrawNet)(amountMcm);
        const withdrawalId = `sim-wd-${Date.now()}`;
        await (0, telegramNotifications_1.notifyWithdrawalCompleted)(withdrawalId, {
            uid,
            amountMcm: Math.round(amountMcm * 100) / 100,
            feeMcm,
            netMcm,
            feeRate: 0.1,
            status: 'completed',
            balanceAfter: user.balance ?? 0,
            requestedAt: Date.now(),
            processAt: Date.now(),
            completedAt: Date.now(),
            payoutNetwork: network,
            payoutAddress: user.withdrawalAddress ?? '0x0000000000000000000000000000000000000000',
            payoutStatus: 'completed',
            payoutTxHash: 'sim-tx-hash',
            createdAt: Date.now(),
            updatedAt: Date.now(),
        }, { simulated: true });
        return {
            success: true,
            message: 'Telegram withdrawal simulation sent',
        };
    });
}, { secrets: [...telegramNotifications_1.TELEGRAM_NOTIFY_SECRETS], vpcEgress: true });
exports.getLiquidityDeferredWithdrawalsAdmin = (0, callable_1.legacyOnCall)(async (_data, auth) => {
    return runAdmin('getLiquidityDeferredWithdrawalsAdmin', auth, async () => {
        const snap = await firebaseAdmin_1.db
            .collection('withdrawals')
            .where('liquidityDeferred', '==', true)
            .limit(100)
            .get();
        const rows = [];
        const userCache = new Map();
        for (const doc of snap.docs) {
            const w = doc.data();
            if (w.status !== 'pending' && w.status !== 'processing')
                continue;
            if (w.payoutItemId)
                continue;
            let userInfo = userCache.get(w.uid);
            if (!userInfo) {
                const userSnap = await firebaseAdmin_1.db.collection('users').doc(w.uid).get();
                const user = userSnap.data();
                userInfo = {
                    email: user?.email ?? '—',
                    nickname: user?.nickname?.trim() || null,
                    blocked: user?.blocked === true,
                    blockedReason: user?.blockedReason?.trim() || null,
                    withdrawalsPayoutPaused: user?.withdrawalsPayoutPaused === true,
                };
                userCache.set(w.uid, userInfo);
            }
            rows.push({
                id: doc.id,
                uid: w.uid,
                email: userInfo.email,
                nickname: userInfo.nickname,
                amountMcm: w.amountMcm,
                feeMcm: w.feeMcm,
                netMcm: w.netMcm,
                status: w.status,
                payoutNetwork: w.payoutNetwork ?? null,
                payoutAddress: w.payoutAddress ?? null,
                requestedAt: w.requestedAt,
                payoutRetryAt: w.payoutRetryAt ?? null,
                payoutRetryCount: w.payoutRetryCount ?? 0,
                payoutDeferredReason: w.payoutDeferredReason ?? null,
                systemPaused: w.payoutSystemPaused === true,
                userPaused: w.payoutUserPaused === true || userInfo.withdrawalsPayoutPaused,
                blocked: userInfo.blocked,
                blockedReason: userInfo.blockedReason,
            });
        }
        rows.sort((a, b) => b.requestedAt - a.requestedAt);
        const totalNetMcm = Math.round(rows.reduce((sum, row) => sum + row.netMcm, 0) * 100) / 100;
        return {
            success: true,
            data: {
                withdrawals: rows,
                totalNetMcm,
                count: rows.length,
            },
        };
    });
});
exports.cancelLiquidityDeferredWithdrawalAdmin = (0, callable_1.legacyOnCall)(async (data, auth) => {
    return runAdmin('cancelLiquidityDeferredWithdrawalAdmin', auth, async () => {
        const withdrawalId = String(data?.withdrawalId ?? '').trim();
        if (!withdrawalId) {
            throw new callable_1.HttpsError('invalid-argument', 'withdrawalId required');
        }
        const ref = firebaseAdmin_1.db.collection('withdrawals').doc(withdrawalId);
        const snap = await ref.get();
        if (!snap.exists) {
            throw new callable_1.HttpsError('not-found', 'Withdrawal not found');
        }
        const withdrawal = snap.data();
        if (withdrawal.liquidityDeferred !== true) {
            throw new callable_1.HttpsError('failed-precondition', 'Withdrawal is not deferred for liquidity');
        }
        if (withdrawal.status === 'completed' || withdrawal.status === 'failed') {
            throw new callable_1.HttpsError('failed-precondition', 'Withdrawal already finished');
        }
        if (withdrawal.payoutItemId) {
            throw new callable_1.HttpsError('failed-precondition', 'Withdrawal already submitted to payout provider');
        }
        const reason = 'Cancelado por el operador: liquidez insuficiente en custodia. El saldo MCM ha sido devuelto.';
        const refunded = await (0, withdrawalPayouts_2.refundFailedWithdrawal)(ref, reason, 'admin_cancelled');
        if (!refunded) {
            throw new callable_1.HttpsError('failed-precondition', 'Could not cancel withdrawal');
        }
        await ref.update({
            liquidityDeferred: firebaseAdmin_1.admin.firestore.FieldValue.delete(),
            payoutRetryAt: firebaseAdmin_1.admin.firestore.FieldValue.delete(),
            payoutDeferredReason: firebaseAdmin_1.admin.firestore.FieldValue.delete(),
            liquidityNotifySent: firebaseAdmin_1.admin.firestore.FieldValue.delete(),
            updatedAt: Date.now(),
        });
        return {
            success: true,
            data: { withdrawalId, uid: withdrawal.uid, amountMcm: withdrawal.amountMcm },
            message: 'Withdrawal cancelled and balance refunded',
        };
    });
});
exports.setLiquidityWithdrawalSystemPauseAdmin = (0, callable_1.legacyOnCall)(async (data, auth) => {
    return runAdmin('setLiquidityWithdrawalSystemPauseAdmin', auth, async () => {
        const withdrawalId = String(data?.withdrawalId ?? '').trim();
        const paused = data?.paused === true;
        if (!withdrawalId) {
            throw new callable_1.HttpsError('invalid-argument', 'withdrawalId required');
        }
        const ref = firebaseAdmin_1.db.collection('withdrawals').doc(withdrawalId);
        const snap = await ref.get();
        if (!snap.exists) {
            throw new callable_1.HttpsError('not-found', 'Withdrawal not found');
        }
        const withdrawal = snap.data();
        if (withdrawal.liquidityDeferred !== true) {
            throw new callable_1.HttpsError('failed-precondition', 'Withdrawal is not deferred for liquidity');
        }
        if (withdrawal.status === 'completed' || withdrawal.status === 'failed') {
            throw new callable_1.HttpsError('failed-precondition', 'Withdrawal already finished');
        }
        if (withdrawal.payoutItemId) {
            throw new callable_1.HttpsError('failed-precondition', 'Withdrawal already submitted to payout provider');
        }
        const now = Date.now();
        if (paused) {
            if (withdrawal.payoutSystemPaused === true) {
                return {
                    success: true,
                    data: { withdrawalId, paused: true },
                    message: 'Withdrawal already paused',
                };
            }
            const reason = String(data?.reason ?? '').trim() || 'Pausado por operador a nivel de sistema';
            await ref.update({
                status: 'processing',
                payoutSystemPaused: true,
                payoutSystemPausedAt: now,
                payoutSystemPausedBy: auth.uid,
                payoutSystemPauseReason: reason.slice(0, 500),
                updatedAt: now,
            });
        }
        else {
            if (withdrawal.payoutSystemPaused !== true) {
                return {
                    success: true,
                    data: { withdrawalId, paused: false },
                    message: 'Withdrawal was not paused',
                };
            }
            await ref.update({
                payoutSystemPaused: firebaseAdmin_1.admin.firestore.FieldValue.delete(),
                payoutSystemPausedAt: firebaseAdmin_1.admin.firestore.FieldValue.delete(),
                payoutSystemPausedBy: firebaseAdmin_1.admin.firestore.FieldValue.delete(),
                payoutSystemPauseReason: firebaseAdmin_1.admin.firestore.FieldValue.delete(),
                payoutRetryAt: now,
                updatedAt: now,
            });
        }
        return {
            success: true,
            data: { withdrawalId, paused },
            message: paused ? 'Withdrawal paused by operator' : 'Withdrawal resumed by operator',
        };
    });
});
exports.adminSetUserWithdrawPin = (0, callable_1.legacyOnCall)(async (data, auth) => {
    return runAdmin('adminSetUserWithdrawPin', auth, async () => {
        const uid = String(data?.uid ?? '').trim();
        const pin = (0, withdrawPin_1.normalizeWithdrawPin)(data?.pin);
        if (!uid)
            throw new callable_1.HttpsError('invalid-argument', 'uid required');
        if (!pin)
            throw new callable_1.HttpsError('invalid-argument', 'Valid 6-digit PIN required');
        const userRef = firebaseAdmin_1.db.collection('users').doc(uid);
        const userSnap = await userRef.get();
        if (!userSnap.exists)
            throw new callable_1.HttpsError('not-found', 'User not found');
        const now = Date.now();
        await userRef.update({
            withdrawPinHash: (0, withdrawPin_1.hashWithdrawPin)(pin),
            withdrawPinSetAt: now,
            updatedAt: now,
        });
        await firebaseAdmin_1.db.collection('admin_logs').add({
            action: 'adminSetUserWithdrawPin',
            adminUid: auth.uid,
            targetUid: uid,
            createdAt: now,
        });
        return {
            success: true,
            data: { uid, hasWithdrawPin: true, withdrawPinSetAt: now },
            message: 'Withdraw PIN updated',
        };
    });
});
exports.adminResetUserWithdrawPin = (0, callable_1.legacyOnCall)(async (data, auth) => {
    return runAdmin('adminResetUserWithdrawPin', auth, async () => {
        const uid = String(data?.uid ?? '').trim();
        if (!uid)
            throw new callable_1.HttpsError('invalid-argument', 'uid required');
        const userRef = firebaseAdmin_1.db.collection('users').doc(uid);
        const userSnap = await userRef.get();
        if (!userSnap.exists)
            throw new callable_1.HttpsError('not-found', 'User not found');
        const now = Date.now();
        await userRef.update({
            withdrawPinHash: firebaseAdmin_1.admin.firestore.FieldValue.delete(),
            withdrawPinSetAt: firebaseAdmin_1.admin.firestore.FieldValue.delete(),
            updatedAt: now,
        });
        await firebaseAdmin_1.db.collection('admin_logs').add({
            action: 'adminResetUserWithdrawPin',
            adminUid: auth.uid,
            targetUid: uid,
            createdAt: now,
        });
        return {
            success: true,
            data: { uid, hasWithdrawPin: false },
            message: 'Withdraw PIN removed',
        };
    });
});
exports.adminSetUserWithdrawalPayout = (0, callable_1.legacyOnCall)(async (data, auth) => {
    return runAdmin('adminSetUserWithdrawalPayout', auth, async () => {
        const uid = String(data?.uid ?? '').trim();
        const network = String(data?.network ?? '').trim();
        const address = String(data?.address ?? '').trim();
        if (!uid)
            throw new callable_1.HttpsError('invalid-argument', 'uid required');
        if (!(0, withdrawalPayout_1.isWithdrawalNetworkId)(network)) {
            throw new callable_1.HttpsError('invalid-argument', 'Invalid withdrawal network');
        }
        if (!(0, withdrawalPayout_1.validateWithdrawalAddress)(network, address)) {
            throw new callable_1.HttpsError('invalid-argument', 'Invalid withdrawal address');
        }
        const userRef = firebaseAdmin_1.db.collection('users').doc(uid);
        const userSnap = await userRef.get();
        if (!userSnap.exists)
            throw new callable_1.HttpsError('not-found', 'User not found');
        const now = Date.now();
        await userRef.update({
            withdrawalNetwork: network,
            withdrawalAddress: address,
            updatedAt: now,
        });
        await firebaseAdmin_1.db.collection('admin_logs').add({
            action: 'adminSetUserWithdrawalPayout',
            adminUid: auth.uid,
            targetUid: uid,
            network,
            address,
            createdAt: now,
        });
        return {
            success: true,
            data: { uid, network, address },
            message: 'Withdrawal wallet updated',
        };
    });
});
exports.getDuplicateWithdrawalWalletsAdmin = (0, callable_1.legacyOnCall)(async (_data, auth) => {
    return runAdmin('getDuplicateWithdrawalWalletsAdmin', auth, async () => {
        const groups = await (0, withdrawalWalletDuplicates_1.findDuplicateWithdrawalWalletGroups)();
        const duplicateAccountCount = groups.reduce((sum, group) => sum + group.accountCount, 0);
        return {
            success: true,
            data: {
                groups,
                groupCount: groups.length,
                duplicateAccountCount,
            },
        };
    });
});
exports.getWithdrawalsHistoryAdmin = (0, callable_1.legacyOnCall)(async (data, auth) => {
    return runAdmin('getWithdrawalsHistoryAdmin', auth, async () => {
        const limit = Math.min(200, Math.max(1, Number(data?.limit ?? 120)));
        const snap = await firebaseAdmin_1.db
            .collection('withdrawals')
            .orderBy('requestedAt', 'desc')
            .limit(limit)
            .get();
        const userCache = new Map();
        const withdrawals = await Promise.all(snap.docs.map(async (doc) => {
            const w = doc.data();
            let userInfo = userCache.get(w.uid);
            if (!userInfo) {
                const userSnap = await firebaseAdmin_1.db.collection('users').doc(w.uid).get();
                const user = userSnap.data();
                userInfo = {
                    email: user?.email ?? '—',
                    nickname: user?.nickname?.trim() || null,
                };
                userCache.set(w.uid, userInfo);
            }
            return {
                id: doc.id,
                uid: w.uid,
                email: userInfo.email,
                nickname: userInfo.nickname,
                amountMcm: w.amountMcm,
                feeMcm: w.feeMcm,
                netMcm: w.netMcm,
                balanceAfter: w.balanceAfter,
                status: w.status,
                requestedAt: w.requestedAt,
                processAt: w.processAt,
                completedAt: w.completedAt ?? null,
                refundedAt: w.refundedAt ?? null,
                payoutNetwork: w.payoutNetwork ?? null,
                payoutAddress: w.payoutAddress ?? null,
                failureReason: w.failureReason ?? null,
            };
        }));
        return {
            success: true,
            data: {
                withdrawals,
                total: withdrawals.length,
            },
        };
    });
});
exports.updateWithdrawalAdmin = (0, callable_1.legacyOnCall)(async (data, auth) => {
    return runAdmin('updateWithdrawalAdmin', auth, async () => {
        const withdrawalId = String(data?.withdrawalId ?? '').trim();
        const amountMcm = round2(Number(data?.amountMcm));
        const requestedAt = Number(data?.requestedAt);
        if (!withdrawalId) {
            throw new callable_1.HttpsError('invalid-argument', 'withdrawalId required');
        }
        if (!Number.isFinite(amountMcm) || amountMcm < withdrawConfig_1.MIN_WITHDRAW_MCM) {
            throw new callable_1.HttpsError('invalid-argument', `El monto mínimo es ${withdrawConfig_1.MIN_WITHDRAW_MCM} MCM`);
        }
        if (!Number.isFinite(requestedAt) || requestedAt <= 0) {
            throw new callable_1.HttpsError('invalid-argument', 'requestedAt inválido');
        }
        const feeMcm = (0, withdrawConfig_1.calcWithdrawFee)(amountMcm);
        const netMcm = (0, withdrawConfig_1.calcWithdrawNet)(amountMcm);
        if (netMcm <= 0) {
            throw new callable_1.HttpsError('invalid-argument', 'Monto neto inválido tras comisión');
        }
        const now = Date.now();
        const withdrawalRef = firebaseAdmin_1.db.collection('withdrawals').doc(withdrawalId);
        const result = await firebaseAdmin_1.db.runTransaction(async (tx) => {
            const withdrawalSnap = await tx.get(withdrawalRef);
            if (!withdrawalSnap.exists) {
                throw new callable_1.HttpsError('not-found', 'Retiro no encontrado');
            }
            const withdrawal = withdrawalSnap.data();
            const amountDelta = round2(withdrawal.amountMcm - amountMcm);
            const timeDelta = requestedAt - withdrawal.requestedAt;
            const affectsBalance = (withdrawal.status === 'pending' || withdrawal.status === 'processing') &&
                withdrawal.refundedAt == null;
            const withdrawalUpdate = {
                amountMcm,
                feeMcm,
                netMcm,
                requestedAt,
                processAt: withdrawal.processAt + timeDelta,
                balanceAfter: round2(withdrawal.balanceAfter + amountDelta),
                updatedAt: now,
                adminEditedAt: now,
                adminEditedBy: auth.uid,
            };
            if (withdrawal.completedAt != null) {
                withdrawalUpdate.completedAt = withdrawal.completedAt + timeDelta;
            }
            if (withdrawal.refundedAt != null) {
                withdrawalUpdate.refundedAt = withdrawal.refundedAt + timeDelta;
            }
            if (withdrawal.payoutRetryAt != null) {
                withdrawalUpdate.payoutRetryAt = withdrawal.payoutRetryAt + timeDelta;
            }
            tx.update(withdrawalRef, withdrawalUpdate);
            let newBalance = null;
            if (affectsBalance && amountDelta !== 0) {
                const userRef = firebaseAdmin_1.db.collection('users').doc(withdrawal.uid);
                const userSnap = await tx.get(userRef);
                if (!userSnap.exists) {
                    throw new callable_1.HttpsError('not-found', 'Usuario no encontrado');
                }
                const user = userSnap.data();
                const balance = user.balance ?? 0;
                if (amountDelta < 0 && balance < Math.abs(amountDelta)) {
                    throw new callable_1.HttpsError('failed-precondition', 'Saldo insuficiente para aumentar el monto del retiro');
                }
                newBalance = round2(balance + amountDelta);
                tx.update(userRef, { balance: newBalance, updatedAt: now });
            }
            return {
                uid: withdrawal.uid,
                newBalance,
                balanceAdjusted: affectsBalance && amountDelta !== 0,
            };
        });
        return {
            success: true,
            message: 'Retiro actualizado',
            data: {
                withdrawalId,
                amountMcm,
                requestedAt,
                ...result,
            },
        };
    });
});
//# sourceMappingURL=admin.js.map