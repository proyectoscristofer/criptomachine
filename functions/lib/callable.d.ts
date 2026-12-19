import { HttpsError, type CallableRequest } from 'firebase-functions/v2/https';
import { type EconomyAction, type OpenAction, type PublicAction } from './security';
export { HttpsError };
type AuthData = NonNullable<CallableRequest['auth']>;
/** IP del cliente en callables HTTPS (respeta x-forwarded-for). */
export declare function getCallableClientIp(request: CallableRequest): string;
type LegacyCallableHandler<T = any> = (data: T, auth: AuthData) => Promise<unknown>;
/** Adapta handlers (data, auth) al formato CallableRequest de firebase-functions v7 */
export declare function legacyOnCall<T = any>(handler: LegacyCallableHandler<T>, options?: {
    secrets?: string[];
    timeoutSeconds?: number;
    memory?: '256MiB' | '512MiB' | '1GiB';
    vpcEgress?: boolean;
}): import("firebase-functions/v2/https").CallableFunction<any, Promise<unknown>, unknown>;
/** Callable de jugador: verifica que la cuenta no esté bloqueada */
export declare function userOnCall<T = any>(handler: LegacyCallableHandler<T>, options?: {
    secrets?: string[];
    timeoutSeconds?: number;
    memory?: '256MiB' | '512MiB' | '1GiB';
    vpcEgress?: boolean;
}): import("firebase-functions/v2/https").CallableFunction<any, Promise<unknown>, unknown>;
/** Callable de jugador con acceso al request (p. ej. IP). */
export declare function userOnCallWithRequest<T = any>(handler: (data: T, auth: AuthData, request: CallableRequest) => Promise<unknown>, options?: {
    secrets?: string[];
    timeoutSeconds?: number;
    memory?: '256MiB' | '512MiB' | '1GiB';
    vpcEgress?: boolean;
}): import("firebase-functions/v2/https").CallableFunction<any, Promise<unknown>, unknown>;
/** Callable abierto: sin auth, rate limit por IP */
export declare function openOnCall<T = any>(action: OpenAction, handler: (data: T) => Promise<unknown>, options?: {
    secrets?: string[];
    timeoutSeconds?: number;
    memory?: '256MiB' | '512MiB' | '1GiB';
    vpcEgress?: boolean;
}): import("firebase-functions/v2/https").CallableFunction<any, Promise<unknown>, unknown>;
/** Callable de lectura pública: rate limit sin bitácora económica */
export declare function publicOnCall<T = any>(action: PublicAction, handler: LegacyCallableHandler<T>, options?: {
    secrets?: string[];
    timeoutSeconds?: number;
    memory?: '256MiB' | '512MiB' | '1GiB';
    vpcEgress?: boolean;
}): import("firebase-functions/v2/https").CallableFunction<any, Promise<unknown>, unknown>;
/** Callable económica: rate limit + bitácora de auditoría */
export declare function economyOnCall<T = any>(action: EconomyAction, handler: LegacyCallableHandler<T>, options?: {
    secrets?: string[];
    timeoutSeconds?: number;
    memory?: '256MiB' | '512MiB' | '1GiB';
    vpcEgress?: boolean;
}): import("firebase-functions/v2/https").CallableFunction<any, Promise<{
    success?: boolean;
    data?: Record<string, unknown>;
}>, unknown>;
//# sourceMappingURL=callable.d.ts.map