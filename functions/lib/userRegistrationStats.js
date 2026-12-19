"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.USER_REGISTRATION_STATS_PATH = void 0;
exports.incrementRegistrationNationality = incrementRegistrationNationality;
exports.getRegistrationCountryCounts = getRegistrationCountryCounts;
exports.getTotalUserCount = getTotalUserCount;
exports.nationalityLabelEs = nationalityLabelEs;
exports.formatRegistrationCountryLines = formatRegistrationCountryLines;
const firestore_1 = require("firebase-admin/firestore");
const firebaseAdmin_1 = require("./firebaseAdmin");
const nationalities_1 = require("./config/nationalities");
exports.USER_REGISTRATION_STATS_PATH = 'stats/userRegistrationsByNationality';
function incrementRegistrationNationality(transaction, nationality, now = Date.now()) {
    const ref = firebaseAdmin_1.db.doc(exports.USER_REGISTRATION_STATS_PATH);
    transaction.set(ref, {
        [`counts.${nationality}`]: firestore_1.FieldValue.increment(1),
        total: firestore_1.FieldValue.increment(1),
        updatedAt: now,
    }, { merge: true });
}
async function backfillRegistrationStatsFromUsers() {
    const counts = {};
    let total = 0;
    const usersSnap = await firebaseAdmin_1.db.collection('users').where('profileComplete', '==', true).get();
    for (const doc of usersSnap.docs) {
        const nationality = (0, nationalities_1.normalizeNationality)(String(doc.data().nationality ?? ''));
        if (!nationality)
            continue;
        counts[nationality] = (counts[nationality] ?? 0) + 1;
        total += 1;
    }
    await firebaseAdmin_1.db.doc(exports.USER_REGISTRATION_STATS_PATH).set({ counts, total, updatedAt: Date.now() }, { merge: true });
    return { counts, total };
}
async function getRegistrationCountryCounts() {
    const snap = await firebaseAdmin_1.db.doc(exports.USER_REGISTRATION_STATS_PATH).get();
    const data = snap.data();
    if (snap.exists && typeof data?.total === 'number' && data.total > 0) {
        const counts = (data.counts ?? {});
        return { counts, total: data.total };
    }
    return backfillRegistrationStatsFromUsers();
}
async function getTotalUserCount() {
    const snap = await firebaseAdmin_1.db.collection('users').count().get();
    return snap.data().count;
}
function nationalityLabelEs(id) {
    return nationalities_1.NATIONALITY_LABELS_ES[id] ?? id;
}
function formatRegistrationCountryLines(stats, escapeHtml) {
    const entries = Object.entries(stats.counts)
        .filter((entry) => {
        const [, count] = entry;
        return typeof count === 'number' && count > 0;
    })
        .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
    if (entries.length === 0) {
        return ['', '🌍 <b>Registrados por país</b>: <i>sin datos aún</i>'];
    }
    const lines = [
        '',
        `🌍 <b>Registrados por país</b> (${stats.total} total):`,
    ];
    for (const [id, count] of entries) {
        const label = nationalities_1.NATIONALITY_LABELS_ES[id] ?? id;
        lines.push(`• ${escapeHtml(label)}: <b>${count}</b>`);
    }
    return lines;
}
//# sourceMappingURL=userRegistrationStats.js.map