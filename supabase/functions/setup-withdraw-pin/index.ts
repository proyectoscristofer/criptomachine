/// <reference lib="deno.ns" />
// setupWithdrawPin — crea el PIN de retiro del usuario.
// Equivalente a la Cloud Function setupWithdrawPin de Firebase.

import { withCors, requireUser, type AuthUser } from '../_shared/auth.ts';
import { transaction } from '../_shared/db.ts';

function normalizeWithdrawPin(raw: unknown): string | null {
  const pin = String(raw ?? '').trim();
  if (!/^\d{6}$/.test(pin)) return null;
  return pin;
}

// Hash con SHA-256 + salt (usamos Web Crypto disponible en Deno)
async function computePinHash(pin: string): Promise<string> {
  const salt = crypto.randomUUID();
  const data = new TextEncoder().encode(`${salt}:${pin}`);
  const digest = await crypto.subtle.digest('SHA-256', data);
  const hex = Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  return `${salt}:${hex}`;
}

interface UserDoc {
  withdrawPinHash?: string;
  [key: string]: unknown;
}

Deno.serve(
  withCors(async (req) => {
    if (req.method !== 'POST') {
      return new Response('Method not allowed', { status: 405 });
    }

    const userOrRes = requireUser(req);
    if (userOrRes instanceof Response) return userOrRes;
    const user = userOrRes as AuthUser;

    const body = await req.json().catch(() => ({}));
    const pin = normalizeWithdrawPin(body.pin);
    if (!pin) {
      return new Response(JSON.stringify({ error: 'El PIN debe tener 6 dígitos numéricos.' }), {
        status: 400, headers: { 'Content-Type': 'application/json' },
      });
    }

    try {
      const result = await transaction(async (exec) => {
        const rows = await exec('SELECT data FROM public.users WHERE id = $1', [user.uid]);
        if (rows.length === 0) throw new Error('Usuario no encontrado');
        const userData = rows[0].data as unknown as UserDoc;

        if (userData.withdrawPinHash) {
          throw new Error('Ya tienes un PIN de retiro configurado.');
        }

        const now = Date.now();
        const withdrawPinHash = await computePinHash(pin);
        await exec(
          `SELECT public.upsert_user($1, $2::jsonb)`,
          [user.uid, JSON.stringify({
            ...userData,
            withdrawPinHash,
            withdrawPinSetAt: now,
            updatedAt: now,
          })]
        );

        return { success: true, message: 'PIN de retiro creado.', data: { hasWithdrawPin: true } };
      });

      return new Response(JSON.stringify(result), {
        status: 200, headers: { 'Content-Type': 'application/json' },
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Internal error';
      return new Response(JSON.stringify({ error: msg }), {
        status: msg.includes('no encontrado') ? 404 : msg.includes('ya tienes') ? 409 : 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }
  })
);