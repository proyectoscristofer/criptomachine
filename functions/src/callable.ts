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
import { getVpcEgressOptions } from './config/vpcEgress';

export { HttpsError };

type AuthData = NonNullable<CallableRequest['auth']>;

/** IP del cliente en callables HTTPS (respeta x-forwarded-for). */
export function getCallableClientIp(request: CallableRequest): string {
  const raw = request.rawRequest as { ip?: string; headers?: Record<string, string | string[]> };
  const forwarded = raw.headers?.['x-forwarded-for'];
  if (typeof forwarded === 'string') {
    const first = forwarded.split(',')[0]?.trim();
    if (first) return first;
  }
  if (Array.isArray(forwarded)) {
    const first = forwarded[0]?.trim();
    if (first) return first;
  }
  return raw.ip?.trim() || 'unknown';
}

const ENFORCE_APP_CHECK = process.env.ENFORCE_APP_CHECK === 'true';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type LegacyCallableHandler<T = any> = (data: T, auth: AuthData) => Promise<unknown>;

function callableOptions(extra?: {
  secrets?: string[];
  timeoutSeconds?: number;
  memory?: '256MiB' | '512MiB' | '1GiB';
  vpcEgress?: boolean;
}) {
  return {
    region: 'us-central1' as const,
    enforceAppCheck: ENFORCE_APP_CHECK,
    ...(extra?.timeoutSeconds ? { timeoutSeconds: extra.timeoutSeconds } : {}),
    ...(extra?.memory ? { memory: extra.memory } : {}),
    ...(extra?.secrets?.length ? { secrets: extra.secrets } : {}),
    ...(extra?.vpcEgress ? getVpcEgressOptions() : {}),
  };
}

/** Adapta handlers (data, auth) al formato CallableRequest de firebase-functions v7 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function legacyOnCall<T = any>(
  handler: LegacyCallableHandler<T>,
  options?: {
    secrets?: string[];
    timeoutSeconds?: number;
    memory?: '256MiB' | '512MiB' | '1GiB';
    vpcEgress?: boolean;
  }
) {
  return onCall(callableOptions(options), async (request) => {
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
  options?: {
    secrets?: string[];
    timeoutSeconds?: number;
    memory?: '256MiB' | '512MiB' | '1GiB';
    vpcEgress?: boolean;
  }
) {
  return onCall(callableOptions(options), async (request) => {
    if (!request.auth) {
      throw new HttpsError('unauthenticated', 'Must be authenticated');
    }
    await assertUserNotBlocked(request.auth.uid);
    return handler(request.data as T, request.auth);
  });
}

/** Callable de jugador con acceso al request (p. ej. IP). */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function userOnCallWithRequest<T = any>(
  handler: (
    data: T,
    auth: AuthData,
    request: CallableRequest
  ) => Promise<unknown>,
  options?: {
    secrets?: string[];
    timeoutSeconds?: number;
    memory?: '256MiB' | '512MiB' | '1GiB';
    vpcEgress?: boolean;
  }
) {
  return onCall(callableOptions(options), async (request) => {
    if (!request.auth) {
      throw new HttpsError('unauthenticated', 'Must be authenticated');
    }
    await assertUserNotBlocked(request.auth.uid);
    return handler(request.data as T, request.auth, request);
  });
}

/** Callable abierto: sin auth, rate limit por IP */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function openOnCall<T = any>(
  action: OpenAction,
  handler: (data: T) => Promise<unknown>,
  options?: {
    secrets?: string[];
    timeoutSeconds?: number;
    memory?: '256MiB' | '512MiB' | '1GiB';
    vpcEgress?: boolean;
  }
) {
  return onCall(callableOptions(options), async (request) => {
    const ip = getCallableClientIp(request);
    await enforceOpenRateLimit(ip, action);
    return handler(request.data as T);
  });
}

/** Callable de lectura pública: rate limit sin bitácora económica */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function publicOnCall<T = any>(
  action: PublicAction,
  handler: LegacyCallableHandler<T>,
  options?: {
    secrets?: string[];
    timeoutSeconds?: number;
    memory?: '256MiB' | '512MiB' | '1GiB';
    vpcEgress?: boolean;
  }
) {
  return onCall(callableOptions(options), async (request) => {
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
  options?: {
    secrets?: string[];
    timeoutSeconds?: number;
    memory?: '256MiB' | '512MiB' | '1GiB';
    vpcEgress?: boolean;
  }
) {
  return onCall(callableOptions(options), async (request) => {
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
