"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.updateBugReportStatus = exports.getBugReportsAdmin = exports.submitBugReport = void 0;
const v2_1 = require("firebase-functions/v2");
const callable_1 = require("./callable");
const admin_1 = require("./admin");
const security_1 = require("./security");
const firebaseAdmin_1 = require("./firebaseAdmin");
const MIN_DESCRIPTION = 10;
const MAX_DESCRIPTION = 2000;
const MAX_TELEGRAM = 64;
function trim(value, max) {
    return String(value ?? '')
        .trim()
        .slice(0, max);
}
function validateSubmitPayload(data) {
    if (data.website?.trim()) {
        throw new callable_1.HttpsError('invalid-argument', 'Invalid submission');
    }
    const description = trim(data.description, MAX_DESCRIPTION);
    const telegram = trim(data.telegram ?? data.email, MAX_TELEGRAM);
    const locale = trim(data.locale, 8).toLowerCase() || 'es';
    const page = trim(data.page, 64) || 'login';
    const userAgent = trim(data.userAgent, 512);
    if (description.length < MIN_DESCRIPTION) {
        throw new callable_1.HttpsError('invalid-argument', 'Description too short');
    }
    return { description, telegram, locale, page, userAgent };
}
exports.submitBugReport = (0, callable_1.openOnCall)('submitBugReport', async (data) => {
    const payload = validateSubmitPayload(data ?? {});
    const now = Date.now();
    const docRef = await firebaseAdmin_1.db.collection('bug_reports').add({
        ...payload,
        status: 'pending',
        source: 'login',
        createdAt: now,
        updatedAt: now,
    });
    v2_1.logger.info('submitBugReport', { id: docRef.id, page: payload.page });
    return {
        success: true,
        message: 'Bug report received',
        data: { reportId: docRef.id },
    };
});
function mapBugReport(id, data) {
    return {
        id,
        description: data.description,
        telegram: data.telegram?.trim() || data.email?.trim() || '',
        locale: data.locale ?? 'es',
        page: data.page ?? 'login',
        userAgent: data.userAgent ?? '',
        source: data.source ?? 'login',
        status: data.status ?? 'pending',
        createdAt: data.createdAt,
        updatedAt: data.updatedAt,
    };
}
exports.getBugReportsAdmin = (0, callable_1.legacyOnCall)(async (data, auth) => {
    await (0, admin_1.assertIsAdmin)(auth);
    await (0, security_1.enforceAdminRateLimit)(auth.uid, 'getBugReportsAdmin');
    const limit = Math.min(200, Math.max(10, Number(data?.limit) || 100));
    const snap = await firebaseAdmin_1.db
        .collection('bug_reports')
        .orderBy('createdAt', 'desc')
        .limit(limit)
        .get();
    const reports = snap.docs.map((doc) => mapBugReport(doc.id, doc.data()));
    const pendingCount = reports.filter((item) => item.status === 'pending').length;
    return {
        success: true,
        data: {
            reports,
            total: reports.length,
            pendingCount,
        },
    };
});
exports.updateBugReportStatus = (0, callable_1.legacyOnCall)(async (data, auth) => {
    await (0, admin_1.assertIsAdmin)(auth);
    await (0, security_1.enforceAdminRateLimit)(auth.uid, 'updateBugReportStatus');
    const reportId = String(data?.reportId ?? '').trim();
    const status = String(data?.status ?? '').trim();
    const allowed = ['pending', 'reviewed', 'resolved', 'dismissed'];
    if (!reportId) {
        throw new callable_1.HttpsError('invalid-argument', 'Report id required');
    }
    if (!allowed.includes(status)) {
        throw new callable_1.HttpsError('invalid-argument', 'Invalid status');
    }
    const ref = firebaseAdmin_1.db.collection('bug_reports').doc(reportId);
    const docSnap = await ref.get();
    if (!docSnap.exists) {
        throw new callable_1.HttpsError('not-found', 'Report not found');
    }
    const now = Date.now();
    await ref.update({ status, updatedAt: now });
    return {
        success: true,
        data: mapBugReport(reportId, {
            ...docSnap.data(),
            status,
            updatedAt: now,
        }),
    };
});
//# sourceMappingURL=bugReports.js.map