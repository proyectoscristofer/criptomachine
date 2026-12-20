/// <reference lib="deno.ns" />
// setUserWithdrawalAccess — admin bloquea/desbloquea retiros de un usuario.
// Equivalente a la Cloud Function setUserWithdrawalAccess de Firebase.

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
    const hasBlocked = typeof body.withdrawalsBlocked === 'boolean';
    const hasBypass = typeof body.bypassNewAccountLock === 'boolean';
    const hasPayoutPaused = typeof body.withdrawalsPayoutPaused === 'boolean';

    if (!uid) {
      return new Response(JSON.stringify({ error: 'uid required' }), {
        status: 400, headers: { 'Content-Type': 'application/json' },
      });
    }
    if (!hasBlocked && !hasBypass && !hasPayoutPaused) {
      return new Response(
        JSON.stringify({ error: 'withdrawalsBlocked, bypassNewAccountLock or withdrawalsPayoutPaused required' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    try {
      const result = await transaction(async (exec) => {
        const rows = await exec('SELECT data FROM public.users WHERE id = $1', [uid]);
        if (rows.length === 0) throw new Error('User not found');
        const userData = rows[0].data as unknown as UserDoc;

        const now = Date.now();
        const updates: Record<string, unknown> = { ...userData, updatedAt: now };

        if (hasBlocked) {
          const withdrawalsBlocked = body.withdrawalsBlocked === true;
          updates.withdrawalsBlocked = withdrawalsBlocked;
          if (withdrawalsBlocked) {
            updates.withdrawalsBlockedAt = now;
            updates.withdrawalsBlockedBy = user.uid;
          } else {
            delete updates.withdrawalsBlockedAt;
            delete updates.withdrawalsBlockedBy;
          }
        }

        if (hasPayoutPaused) {
          const withdrawalsPayoutPaused = body.withdrawalsPayoutPaused === true;
          updates.withdrawalsPayoutPaused = withdrawalsPayoutPaused;
          if (withdrawalsPayoutPaused) {
            updates.withdrawalsPayoutPausedAt = now;
            updates.withdrawalsPayoutPausedBy = user.uid;
          } else {
            delete updates.withdrawalsPayoutPausedAt;
            delete updates.withdrawalsPayoutPausedBy;
          }
        }

        if (hasBypass) {
          const bypassNewAccountLock = body.bypassNewAccountLock === true;
          updates.withdrawBypassNewAccountLock = bypassNewAccountLock;
          if (bypassNewAccountLock) {
            updates.withdrawBypassNewAccountLockAt = now;
            updates.withdrawBypassNewAccountLockBy = user.uid;
          } else {
            delete updates.withdrawBypassNewAccountLockAt;
            delete updates.withdrawBypassNewAccountLockBy;
          }
        }

        await exec(
          `SELECT public.upsert_user($1, $2::jsonb)`,
          [uid, JSON.stringify(updates)]
        );

        return {
          success: true,
          data: {
            uid,
            ...(hasBlocked ? { withdrawalsBlocked: body.withdrawalsBlocked === true } : {}),
            ...(hasPayoutPaused ? { withdrawalsPayoutPaused: body.withdrawalsPayoutPaused === true } : {}),
            ...(hasBypass ? { bypassNewAccountLock: body.bypassNewAccountLock === true } : {}),
          },
          message: 'Withdrawal access updated',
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