"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.assertUserNotBlocked = assertUserNotBlocked;
const callable_1 = require("./callable");
const firebaseAdmin_1 = require("./firebaseAdmin");
/** Rechaza acciones de jugadores con cuenta bloqueada (admins omitidos en sus propias funciones). */
async function assertUserNotBlocked(uid) {
    const snap = await firebaseAdmin_1.db.collection('users').doc(uid).get();
    if (!snap.exists)
        return;
    const data = snap.data();
    if (data?.blocked === true) {
        throw new callable_1.HttpsError('permission-denied', 'Account access blocked');
    }
}
//# sourceMappingURL=userAccess.js.map