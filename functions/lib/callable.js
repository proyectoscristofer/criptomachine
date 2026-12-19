"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.HttpsError = void 0;
exports.getCallableClientIp = getCallableClientIp;
exports.legacyOnCall = legacyOnCall;
exports.userOnCall = userOnCall;
exports.userOnCallWithRequest = userOnCallWithRequest;
exports.openOnCall = openOnCall;
exports.publicOnCall = publicOnCall;
exports.economyOnCall = economyOnCall;
const https_1 = require("firebase-functions/v2/https");
Object.defineProperty(exports, "HttpsError", { enumerable: true, get: function () { return https_1.HttpsError; } });
const security_1 = require("./security");
const userAccess_1 = require("./userAccess");
const vpcEgress_1 = require("./config/vpcEgress");
/** IP del cliente en callables HTTPS (respeta x-forwarded-for). */
function getCallableClientIp(request) {
    const raw = request.rawRequest;
    const forwarded = raw.headers?.['x-forwarded-for'];
    if (typeof forwarded === 'string') {
        const first = forwarded.split(',')[0]?.trim();
        if (first)
            return first;
    }
    if (Array.isArray(forwarded)) {
        const first = forwarded[0]?.trim();
        if (first)
            return first;
    }
    return raw.ip?.trim() || 'unknown';
}
const ENFORCE_APP_CHECK = process.env.ENFORCE_APP_CHECK === 'true';
function callableOptions(extra) {
    return {
        region: 'us-central1',
        enforceAppCheck: ENFORCE_APP_CHECK,
        ...(extra?.timeoutSeconds ? { timeoutSeconds: extra.timeoutSeconds } : {}),
        ...(extra?.memory ? { memory: extra.memory } : {}),
        ...(extra?.secrets?.length ? { secrets: extra.secrets } : {}),
        ...(extra?.vpcEgress ? (0, vpcEgress_1.getVpcEgressOptions)() : {}),
    };
}
/** Adapta handlers (data, auth) al formato CallableRequest de firebase-functions v7 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function legacyOnCall(handler, options) {
    return (0, https_1.onCall)(callableOptions(options), async (request) => {
        if (!request.auth) {
            throw new https_1.HttpsError('unauthenticated', 'Must be authenticated');
        }
        return handler(request.data, request.auth);
    });
}
/** Callable de jugador: verifica que la cuenta no esté bloqueada */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function userOnCall(handler, options) {
    return (0, https_1.onCall)(callableOptions(options), async (request) => {
        if (!request.auth) {
            throw new https_1.HttpsError('unauthenticated', 'Must be authenticated');
        }
        await (0, userAccess_1.assertUserNotBlocked)(request.auth.uid);
        return handler(request.data, request.auth);
    });
}
/** Callable de jugador con acceso al request (p. ej. IP). */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function userOnCallWithRequest(handler, options) {
    return (0, https_1.onCall)(callableOptions(options), async (request) => {
        if (!request.auth) {
            throw new https_1.HttpsError('unauthenticated', 'Must be authenticated');
        }
        await (0, userAccess_1.assertUserNotBlocked)(request.auth.uid);
        return handler(request.data, request.auth, request);
    });
}
/** Callable abierto: sin auth, rate limit por IP */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function openOnCall(action, handler, options) {
    return (0, https_1.onCall)(callableOptions(options), async (request) => {
        const ip = getCallableClientIp(request);
        await (0, security_1.enforceOpenRateLimit)(ip, action);
        return handler(request.data);
    });
}
/** Callable de lectura pública: rate limit sin bitácora económica */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function publicOnCall(action, handler, options) {
    return (0, https_1.onCall)(callableOptions(options), async (request) => {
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
    return (0, https_1.onCall)(callableOptions(options), async (request) => {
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