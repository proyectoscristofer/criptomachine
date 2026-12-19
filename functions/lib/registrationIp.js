"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.REGISTRATION_IPS_COLLECTION = void 0;
exports.normalizeRegistrationIp = normalizeRegistrationIp;
exports.registrationIpDocId = registrationIpDocId;
exports.readRegistrationIpCount = readRegistrationIpCount;
exports.recordRegistrationIp = recordRegistrationIp;
const firestore_1 = require("firebase-admin/firestore");
const firebaseAdmin_1 = require("./firebaseAdmin");
exports.REGISTRATION_IPS_COLLECTION = 'registrationIps';
function normalizeRegistrationIp(raw) {
    const trimmed = String(raw ?? '').trim();
    return trimmed || 'unknown';
}
/** Doc id seguro para IPv4/IPv6 en Firestore. */
function registrationIpDocId(ip) {
    return Buffer.from(normalizeRegistrationIp(ip)).toString('base64url');
}
async function readRegistrationIpCount(transaction, ip) {
    const normalized = normalizeRegistrationIp(ip);
    const ref = firebaseAdmin_1.db.collection(exports.REGISTRATION_IPS_COLLECTION).doc(registrationIpDocId(normalized));
    const snap = await transaction.get(ref);
    if (!snap.exists)
        return 0;
    const count = snap.data()?.count;
    return typeof count === 'number' && count > 0 ? count : 0;
}
/** Registra IP en el usuario e incrementa el índice por IP (solo primer perfil). */
function recordRegistrationIp(transaction, uid, ip, previousAccountCount, now) {
    const registrationIp = normalizeRegistrationIp(ip);
    const totalAccountCount = previousAccountCount + 1;
    const ref = firebaseAdmin_1.db.collection(exports.REGISTRATION_IPS_COLLECTION).doc(registrationIpDocId(registrationIp));
    transaction.set(ref, {
        ip: registrationIp,
        count: totalAccountCount,
        uids: firestore_1.FieldValue.arrayUnion(uid),
        updatedAt: now,
        ...(previousAccountCount === 0 ? { firstRegisteredAt: now } : {}),
    }, { merge: true });
    return { registrationIp, previousAccountCount, totalAccountCount };
}
//# sourceMappingURL=registrationIp.js.map