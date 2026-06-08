import {
  onCall,
  HttpsError,
  type CallableRequest,
} from 'firebase-functions/v2/https';
import {
  enforceOpenRateLimit,
  enforcePublicRateLimit,
  enforceRateLimit,
  logEconomyEvent,
  type EconomyAction,
  type OpenAction,
  type PublicAction,
} from './security';
import { assertUserNotBlocked } from './userAccess';

export { HttpsError };

type AuthData = NonNullable<CallableRequest['auth']>;

const ENFORCE_APP_CHECK = process.env.ENFORCE_APP_CHECK === 'true';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type LegacyCallableHandler<T = any> = (data: T, auth: AuthData) => Promise<unknown>;

function callableOptions() {
  return {
    region: 'us-central1' as const,
    enforceAppCheck: ENFORCE_APP_CHECK,
  };
}

/** Adapta handlers (data, auth) al formato CallableRequest de firebase-functions v7 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function legacyOnCall<T = any>(
  handler: LegacyCallableHandler<T>,
  options?: { secrets?: string[] }
) {
  const opts = options?.secrets?.length
    ? { ...callableOptions(), secrets: options.secrets }
    : callableOptions();
  return onCall(opts, async (request) => {
    if (!request.auth) {
      throw new HttpsError('unauthenticated', 'Must be authenticated');
    }
    return handler(request.data as T, request.auth);
  });
}

/** Callable de jugador: verifica que la cuenta no esté bloqueada */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function userOnCall<T = any>(
  handler: LegacyCallableHandler<T>,
  options?: { secrets?: string[] }
) {
  const opts = options?.secrets?.length
    ? { ...callableOptions(), secrets: options.secrets }
    : callableOptions();
  return onCall(opts, async (request) => {
    if (!request.auth) {
      throw new HttpsError('unauthenticated', 'Must be authenticated');
    }
    await assertUserNotBlocked(request.auth.uid);
    return handler(request.data as T, request.auth);
  });
}

/** Callable abierto: sin auth, rate limit por IP */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function openOnCall<T = any>(
  action: OpenAction,
  handler: (data: T) => Promise<unknown>,
  options?: { secrets?: string[] }
) {
  const opts = options?.secrets?.length
    ? { ...callableOptions(), secrets: options.secrets }
    : callableOptions();
  return onCall(opts, async (request) => {
    const raw = request.rawRequest as { ip?: string; headers?: Record<string, string | string[]> };
    const forwarded = raw.headers?.['x-forwarded-for'];
    const ip =
      (typeof forwarded === 'string' ? forwarded.split(',')[0]?.trim() : undefined) ||
      raw.ip ||
      'anonymous';
    await enforceOpenRateLimit(ip, action);
    return handler(request.data as T);
  });
}

/** Callable de lectura pública: rate limit sin bitácora económica */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function publicOnCall<T = any>(
  action: PublicAction,
  handler: LegacyCallableHandler<T>,
  options?: { secrets?: string[] }
) {
  const opts = options?.secrets?.length
    ? { ...callableOptions(), secrets: options.secrets }
    : callableOptions();
  return onCall(opts, async (request) => {
    if (!request.auth) {
      throw new HttpsError('unauthenticated', 'Must be authenticated');
    }
    const auth = request.auth;
    await assertUserNotBlocked(auth.uid);
    await enforcePublicRateLimit(auth.uid, action);
    return handler(request.data as T, auth);
  });
}

/** Callable económica: rate limit + bitácora de auditoría */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function economyOnCall<T = any>(
  action: EconomyAction,
  handler: LegacyCallableHandler<T>,
  options?: { secrets?: string[] }
) {
  const opts = options?.secrets?.length
    ? { ...callableOptions(), secrets: options.secrets }
    : callableOptions();
  return onCall(opts, async (request) => {
    if (!request.auth) {
      throw new HttpsError('unauthenticated', 'Must be authenticated');
    }
    const auth = request.auth;
    await assertUserNotBlocked(auth.uid);
    await enforceRateLimit(auth.uid, action);
    const result = (await handler(request.data as T, auth)) as {
      success?: boolean;
      data?: Record<string, unknown>;
    };
    if (result?.success) {
      try {
        await logEconomyEvent(auth.uid, action, result, request.data);
      } catch {
        /* no bloquear la acción si falla el log */
      }
    }
    return result;
  });
}
