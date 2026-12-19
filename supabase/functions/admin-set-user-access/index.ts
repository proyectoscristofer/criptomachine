/// <reference lib="deno.ns" />
// setUserAccessBlocked — bloquea/desbloquea un usuario (solo admin).
// Equivalente a la Cloud Function setUserAccessBlocked de Firebase.

import { withCors, requireUser, type AuthUser } from '../_shared/auth.ts';
import { requireAdmin } from '../_shared/admin.ts';
import { transaction } from '../_shared/db.ts';

interface UserDoc {
  uid: string;
  blocked?: boolean;
  blockedAt?: number;
  blockedReason?: string;
  blockedBy?: string;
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
    const targetUid = String(body.uid ?? '');
    const blocked = body.blocked === true;
    const reason = String(body.reason ?? '').trim();

    if (!targetUid) {
      return new Response(JSON.stringify({ error: 'uid requerido' }), {
        status: 400, headers: { 'Content-Type': 'application/json' },
      });
    }

    try {
      const result = await transaction(async (exec) => {
        const rows = await exec('SELECT data FROM public.users WHERE id = $1', [targetUid]);
        if (rows.length === 0) throw new Error('Usuario no encontrado');
        const target = rows[0].data as unknown as UserDoc;

        const now = Date.now();
        const updates: Record<string, unknown> = { ...target, updatedAt: now };
        if (blocked) {
          updates.blocked = true;
          updates.blockedAt = now;
          updates.blockedReason = reason || 'Bloqueado por administración';
          updates.blockedBy = user.email ?? user.uid;
        } else {
          updates.blocked = false;
          updates.blockedAt = undefined;
          updates.blockedReason = undefined;
          updates.blockedBy = undefined;
        }

        await exec(
          `INSERT INTO public.users (id, data) VALUES ($1, $2::jsonb)
           ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = extract(epoch from now()) * 1000`,
          [targetUid, JSON.stringify(updates)]
        );

        return { success: true, message: blocked ? 'Usuario bloqueado' : 'Usuario desbloqueado', data: { uid: targetUid, blocked } };
      });

      return new Response(JSON.stringify(result), {
        status: 200, headers: { 'Content-Type': 'application/json' },
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Internal error';
      return new Response(JSON.stringify({ error: msg }), {
        status: 400, headers: { 'Content-Type': 'application/json' },
      });
    }
  })
);
