/// <reference lib="deno.ns" />
// setUserMcmTransferAccess — admin bloquea/desbloquea transferencias MCM de un usuario.
// Equivalente a la Cloud Function setUserMcmTransferAccess de Firebase.

import { withCors, requireUser, type AuthUser } from '../_shared/auth.ts';
import { requireAdmin } from '../_shared/admin.ts';
import { transaction } from '../_shared/db.ts';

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
    const hasBypass = typeof body.bypassAgeLock === 'boolean';

    if (!uid) {
      return new Response(JSON.stringify({ error: 'uid required' }), {
        status: 400, headers: { 'Content-Type': 'application/json' },
      });
    }
    if (!hasBypass) {
      return new Response(JSON.stringify({ error: 'bypassAgeLock required' }), {
        status: 400, headers: { 'Content-Type': 'application/json' },
      });
    }

    try {
      const result = await transaction(async (exec) => {
        const rows = await exec('SELECT data FROM public.users WHERE id = $1', [uid]);
        if (rows.length === 0) throw new Error('User not found');
        const userData = rows[0].data as unknown as UserDoc;

        const now = Date.now();
        const bypassAgeLock = body.bypassAgeLock === true;
        const updates: Record<string, unknown> = {
          ...userData,
          mcmTransferBypassAgeLock: bypassAgeLock,
          updatedAt: now,
        };
        if (bypassAgeLock) {
          updates.mcmTransferBypassAgeLockAt = now;
          updates.mcmTransferBypassAgeLockBy = user.uid;
        } else {
          delete updates.mcmTransferBypassAgeLockAt;
          delete updates.mcmTransferBypassAgeLockBy;
        }

        await exec(
          `SELECT public.upsert_user($1, $2::jsonb)`,
          [uid, JSON.stringify(updates)]
        );

        return {
          success: true,
          data: { uid, bypassAgeLock },
          message: bypassAgeLock
            ? 'MCM transfer age lock bypass enabled'
            : 'MCM transfer age lock bypass removed',
        };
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