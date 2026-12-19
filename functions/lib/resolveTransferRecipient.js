"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.resolveTransferRecipient = resolveTransferRecipient;
const callable_1 = require("./callable");
const firebaseAdmin_1 = require("./firebaseAdmin");
const publicFarm_1 = require("./publicFarm");
const TRANSFER_NICKNAME_RE = /^[a-zA-Z0-9_]{3,16}$/;
async function resolveTransferRecipient(input) {
    const trimmed = input.trim();
    if (!trimmed) {
        throw new callable_1.HttpsError('invalid-argument', 'Indica un correo o nickname válido del destinatario');
    }
    if (trimmed.includes('@')) {
        const email = trimmed.toLowerCase();
        const snap = await firebaseAdmin_1.db.collection('users').where('email', '==', email).limit(1).get();
        if (snap.empty) {
            throw new callable_1.HttpsError('not-found', 'No hay ninguna cuenta con ese correo o nickname');
        }
        const doc = snap.docs[0];
        return {
            uid: doc.id,
            email: String(doc.data().email ?? email),
            label: email,
        };
    }
    if (!TRANSFER_NICKNAME_RE.test(trimmed)) {
        throw new callable_1.HttpsError('invalid-argument', 'Indica un correo o nickname válido del destinatario');
    }
    const user = await (0, publicFarm_1.findUserByNickname)(trimmed);
    if (!user?.uid) {
        throw new callable_1.HttpsError('not-found', 'No hay ninguna cuenta con ese correo o nickname');
    }
    const userSnap = await firebaseAdmin_1.db.collection('users').doc(user.uid).get();
    if (!userSnap.exists) {
        throw new callable_1.HttpsError('not-found', 'No hay ninguna cuenta con ese correo o nickname');
    }
    const data = userSnap.data();
    return {
        uid: user.uid,
        email: String(data.email ?? ''),
        label: String(user.nickname ?? trimmed),
    };
}
//# sourceMappingURL=resolveTransferRecipient.js.map