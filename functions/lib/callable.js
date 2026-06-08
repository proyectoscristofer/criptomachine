"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.HttpsError = void 0;
exports.legacyOnCall = legacyOnCall;
exports.userOnCall = userOnCall;
exports.publicOnCall = publicOnCall;
exports.economyOnCall = economyOnCall;
const https_1 = require("firebase-functions/v2/https");
Object.defineProperty(exports, "HttpsError", { enumerable: true, get: function () { return https_1.HttpsError; } });
const security_1 = require("./security");
const userAccess_1 = require("./userAccess");
const ENFORCE_APP_CHECK = process.env.ENFORCE_APP_CHECK === 'true';
function callableOptions() {
    return {
        region: 'us-central1',
        enforceAppCheck: ENFORCE_APP_CHECK,
    };
}
/** Adapta handlers (data, auth) al formato CallableRequest de firebase-functions v7 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function legacyOnCall(handler, options) {
    const opts = options?.secrets?.length
        ? { ...callableOptions(), secrets: options.secrets }
        : callableOptions();
    return (0, https_1.onCall)(opts, async (request) => {
        if (!request.auth) {
            throw new https_1.HttpsError('unauthenticated', 'Must be authenticated');
        }
        return handler(request.data, request.auth);
    });
}
/** Callable de jugador: verifica que la cuenta no esté bloqueada */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function userOnCall(handler, options) {
    const opts = options?.secrets?.length
        ? { ...callableOptions(), secrets: options.secrets }
        : callableOptions();
    return (0, https_1.onCall)(opts, async (request) => {
        if (!request.auth) {
            throw new https_1.HttpsError('unauthenticated', 'Must be authenticated');
        }
        await (0, userAccess_1.assertUserNotBlocked)(request.auth.uid);
        return handler(request.data, request.auth);
    });
}
/** Callable de lectura pública: rate limit sin bitácora económica */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function publicOnCall(action, handler, options) {
    const opts = options?.secrets?.length
        ? { ...callableOptions(), secrets: options.secrets }
        : callableOptions();
    return (0, https_1.onCall)(opts, async (request) => {
        if (!request.auth) {
            throw new https_1.HttpsError('unauthenticated', 'Must be authenticated');
        }
        const auth = request.auth;
        await (0, userAccess_1.assertUserNotBlocked)(auth.uid);
        await (0, security_1.enforcePublicRateLimit)(auth.uid, action);
        return handler(request.data, auth);
    });
}
/** Callable económica: rate limit + bitácora de auditoría */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function economyOnCall(action, handler, options) {
    const opts = options?.secrets?.length
        ? { ...callableOptions(), secrets: options.secrets }
        : callableOptions();
    return (0, https_1.onCall)(opts, async (request) => {
        if (!request.auth) {
            throw new https_1.HttpsError('unauthenticated', 'Must be authenticated');
        }
        const auth = request.auth;
        await (0, userAccess_1.assertUserNotBlocked)(auth.uid);
        await (0, security_1.enforceRateLimit)(auth.uid, action);
        const result = (await handler(request.data, auth));
        if (result?.success) {
            try {
                await (0, security_1.logEconomyEvent)(auth.uid, action, result, request.data);
            }
            catch {
                /* no bloquear la acción si falla el log */
            }
        }
        return result;
    });
}
//# sourceMappingURL=callable.js.map