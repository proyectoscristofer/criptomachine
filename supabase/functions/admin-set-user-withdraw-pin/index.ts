/// <reference lib="deno.ns" />
// adminSetUserWithdrawPin — admin establece el PIN de retiro de un usuario.
// Equivalente a la Cloud Function adminSetUserWithdrawPin de Firebase.

import { withCors, requireUser, type AuthUser } from '../_shared/auth.ts';
import { requireAdmin } from '../_shared/admin.ts';
import { transaction } from '../_shared/db.ts';

function normalizeWithdrawPin(raw: unknown): string | null {
  const pin = String(raw ?? '').trim();
  if (!/^\d{6}$/.test(pin)) return null;
  return pin;
}

async function hashWithdrawPin(pin: string): Promise<string> {
  const salt = crypto.randomUUID();
  const data = new TextEncoder().encode(`${salt}:${pin}`);
  const digest = await crypto.subtle.digest('SHA-256', data);
  const hex = Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  return `${salt}:${hex}`;
}

interface UserDoc {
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

    const adminOrRes = await requireAdmin(user);
    if (adminOrRes instanceof Response) return adminOrRes;

    const body = await req.json().catch(() => ({}));
    const uid = String(body.uid ?? '').trim();
    const pin = normalizeWithdrawPin(body.pin);

    if (!uid) {
      return new Response(JSON.stringify({ error: 'uid required' }), {
        status: 400, headers: { 'Content-Type': 'application/json' },
      });
    }
    if (!pin) {
      return new Response(JSON.stringify({ error: 'Valid 6-digit PIN required' }), {
        status: 400, headers: { 'Content-Type': 'application/json' },
      });
    }

    try {
      const result = await transaction(async (exec) => {
        const rows = await exec('SELECT data FROM public.users WHERE id = $1', [uid]);
        if (rows.length === 0) throw new Error('User not found');
        const userData = rows[0].data as unknown as UserDoc;

        const now = Date.now();
        const withdrawPinHash = await hashWithdrawPin(pin);
        await exec(
          `SELECT public.upsert_user($1, $2::jsonb)`,
          [uid, JSON.stringify({
            ...userData,
            withdrawPinHash,
            withdrawPinSetAt: now,
            updatedAt: now,
          })]
        );

        return { success: true, data: { uid, hasWithdrawPin: true, withdrawPinSetAt: now }, message: 'Withdraw PIN updated' };
      });

      return new Response(JSON.stringify(result), {
        status: 200, headers: { 'Content-Type': 'application/json' },
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Internal error';
      return new Response(JSON.stringify({ error: msg }), {
        status: msg.includes('not found') ? 404 : 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }
  })
);