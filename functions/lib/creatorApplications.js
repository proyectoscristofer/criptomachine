"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.updateCreatorApplicationStatus = exports.getCreatorApplicationsAdmin = exports.submitCreatorApplication = void 0;
const callable_1 = require("./callable");
const admin_1 = require("./admin");
const security_1 = require("./security");
const firebaseAdmin_1 = require("./firebaseAdmin");
const telegram_1 = require("./telegram");
const telegramNotifications_1 = require("./telegramNotifications");
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/i;
const MIN_PITCH = 20;
const MAX_PITCH = 2000;
const MAX_CHANNEL = 200;
const MAX_TELEGRAM = 64;
function trim(value, max) {
    return String(value ?? '')
        .trim()
        .slice(0, max);
}
function validatePayload(data) {
    if (data.website?.trim()) {
        throw new callable_1.HttpsError('invalid-argument', 'Invalid submission');
    }
    const email = trim(data.email, 120).toLowerCase();
    const telegram = trim(data.telegram, MAX_TELEGRAM);
    const youtubeChannel = trim(data.youtubeChannel, MAX_CHANNEL);
    const tiktokChannel = trim(data.tiktokChannel, MAX_CHANNEL);
    const pitch = trim(data.pitch, MAX_PITCH);
    const locale = trim(data.locale, 8).toLowerCase() || 'es';
    if (!email || !EMAIL_RE.test(email)) {
        throw new callable_1.HttpsError('invalid-argument', 'Invalid email');
    }
    if (!telegram || telegram.length < 3) {
        throw new callable_1.HttpsError('invalid-argument', 'Invalid telegram');
    }
    if (!youtubeChannel && !tiktokChannel) {
        throw new callable_1.HttpsError('invalid-argument', 'Channel required');
    }
    if (pitch.length < MIN_PITCH) {
        throw new callable_1.HttpsError('invalid-argument', 'Pitch too short');
    }
    return { email, telegram, youtubeChannel, tiktokChannel, pitch, locale };
}
exports.submitCreatorApplication = (0, callable_1.openOnCall)('submitCreatorApplication', async (data) => {
    const payload = validatePayload(data ?? {});
    const now = Date.now();
    const docRef = await firebaseAdmin_1.db.collection('creator_applications').add({
        ...payload,
        status: 'pending',
        createdAt: now,
        updatedAt: now,
    });
    (0, telegramNotifications_1.fireTelegramNotify)(() => (0, telegramNotifications_1.notifyCreatorApplication)({
        applicationId: docRef.id,
        ...payload,
    }), 'creatorApplication');
    return {
        success: true,
        message: 'Application received',
        data: { applicationId: docRef.id },
    };
}, { secrets: [...telegram_1.TELEGRAM_SECRETS] });
function mapApplication(id, data) {
    return {
        id,
        email: data.email,
        telegram: data.telegram,
        youtubeChannel: data.youtubeChannel ?? '',
        tiktokChannel: data.tiktokChannel ?? '',
        pitch: data.pitch,
        locale: data.locale ?? 'es',
        status: data.status ?? 'pending',
        createdAt: data.createdAt,
        updatedAt: data.updatedAt,
    };
}
exports.getCreatorApplicationsAdmin = (0, callable_1.legacyOnCall)(async (data, auth) => {
    await (0, admin_1.assertIsAdmin)(auth);
    await (0, security_1.enforceAdminRateLimit)(auth.uid, 'getCreatorApplicationsAdmin');
    const limit = Math.min(200, Math.max(10, Number(data?.limit) || 100));
    const snap = await firebaseAdmin_1.db
        .collection('creator_applications')
        .orderBy('createdAt', 'desc')
        .limit(limit)
        .get();
    const applications = snap.docs.map((doc) => mapApplication(doc.id, doc.data()));
    const pendingCount = applications.filter((item) => item.status === 'pending').length;
    return {
        success: true,
        data: {
            applications,
            total: applications.length,
            pendingCount,
        },
    };
});
exports.updateCreatorApplicationStatus = (0, callable_1.legacyOnCall)(async (data, auth) => {
    await (0, admin_1.assertIsAdmin)(auth);
    await (0, security_1.enforceAdminRateLimit)(auth.uid, 'updateCreatorApplicationStatus');
    const applicationId = String(data?.applicationId ?? '').trim();
    const status = String(data?.status ?? '').trim();
    const allowed = ['pending', 'reviewed', 'accepted', 'rejected'];
    if (!applicationId) {
        throw new callable_1.HttpsError('invalid-argument', 'Application id required');
    }
    if (!allowed.includes(status)) {
        throw new callable_1.HttpsError('invalid-argument', 'Invalid status');
    }
    const ref = firebaseAdmin_1.db.collection('creator_applications').doc(applicationId);
    const docSnap = await ref.get();
    if (!docSnap.exists) {
        throw new callable_1.HttpsError('not-found', 'Application not found');
    }
    const now = Date.now();
    await ref.update({ status, updatedAt: now });
    return {
        success: true,
        data: mapApplication(applicationId, {
            ...docSnap.data(),
            status,
            updatedAt: now,
        }),
    };
});
//# sourceMappingURL=creatorApplications.js.map