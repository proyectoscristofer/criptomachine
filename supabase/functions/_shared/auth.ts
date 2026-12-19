/// <reference lib="deno.ns" />
// Helper de autenticación para Edge Functions.
// Valida el JWT de Supabase Auth y extrae el uid del usuario.

export interface AuthUser {
  uid: string;
  email: string | null;
  role: string;
}

/** Extrae el token Bearer del header Authorization. */
export function getBearerToken(req: Request): string | null {
  const header = req.headers.get('authorization');
  if (!header) return null;
  const match = header.match(/^Bearer\s+(.+)$/i);
  return match ? match[1] : null;
}

/** Decodifica el payload de un JWT sin verificar firma (para obtener uid). */
export function decodeJwtPayload(token: string): Record<string, unknown> | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const payload = parts[1];
    const padded = payload.padEnd(Math.ceil(payload.length / 4) * 4, '=');
    const json = atob(padded.replace(/-/g, '+').replace(/_/g, '/'));
    return JSON.parse(json);
  } catch {
    return null;
  }
}

/**
 * Obtiene el usuario autenticado desde el request.
 * Nota: con verify_jwt=true en config.toml, Supabase ya valida el JWT
 * antes de llegar a la función. Este helper solo extrae el uid.
 */
export function getUser(req: Request): AuthUser | null {
  const token = getBearerToken(req);
  if (!token) return null;
  const payload = decodeJwtPayload(token);
  if (!payload) return null;
  const uid = String(payload.sub ?? '');
  if (!uid) return null;
  return {
    uid,
    email: payload.email ? String(payload.email) : null,
    role: String(payload.role ?? 'authenticated'),
  };
}

/** Requiere autenticación; devuelve Response de error si no hay usuario. */
export function requireUser(req: Request): AuthUser | Response {
  const user = getUser(req);
  if (!user) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' },
    });
  }
  return user;
}

/** CORS headers para respuestas. */
export function corsHeaders(): Record<string, string> {
  return {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
  };
}

/** Maneja preflight OPTIONS. */
export function handleCors(req: Request): Response | null {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders() });
  }
  return null;
}

/** Envuelve un handler con CORS + manejo de errores. */
export function withCors(
  handler: (req: Request) => Promise<Response> | Response
): (req: Request) => Promise<Response> {
  return async (req) => {
    const preflight = handleCors(req);
    if (preflight) return preflight;
    try {
      const res = await handler(req);
      const headers = new Headers(res.headers);
      Object.entries(corsHeaders()).forEach(([k, v]) => headers.set(k, v));
      return new Response(res.body, { status: res.status, headers });
    } catch (err) {
      console.error('Edge Function error:', err);
      return new Response(
        JSON.stringify({ error: err instanceof Error ? err.message : 'Internal error' }),
        { status: 500, headers: { 'Content-Type': 'application/json', ...corsHeaders() } }
      );
    }
  };
}
