/// <reference lib="deno.ns" />
// getAdminDashboard — estadísticas del dashboard admin.
// Equivalente a la Cloud Function getAdminDashboard de Firebase.

import { withCors, requireUser, type AuthUser } from '../_shared/auth.ts';
import { requireAdmin } from '../_shared/admin.ts';
import { query } from '../_shared/db.ts';

interface UserDoc {
  uid: string;
  balance: number;
  hasRecharged?: boolean;
  createdAt: number;
  [key: string]: unknown;
}

Deno.serve(
  withCors(async (req) => {
    if (req.method !== 'GET' && req.method !== 'POST') {
      return new Response('Method not allowed', { status: 405 });
    }

    const userOrRes = requireUser(req);
    if (userOrRes instanceof Response) return userOrRes;
    const user = userOrRes as AuthUser;

    const adminOrRes = await requireAdmin(user);
    if (adminOrRes instanceof Response) return adminOrRes;

    try {
      const [userRows, withdrawalRows, depositRows] = await Promise.all([
        query<{ data: UserDoc }>('SELECT data FROM public.users'),
        query<{ data: Record<string, unknown> }>('SELECT data FROM public.withdrawals'),
        query<{ data: Record<string, unknown> }>('SELECT data FROM public.crypto_deposits'),
      ]);

      const users = userRows.map((r) => r.data);
      const totalUsers = users.length;
      const totalBalance = users.reduce((s, u) => s + Number(u.balance ?? 0), 0);
      const rechargedUsers = users.filter((u) => u.hasRecharged === true).length;

      const totalWithdrawn = withdrawalRows.reduce(
        (s, r) => s + Number((r.data as { amountMcm?: number }).amountMcm ?? 0),
        0
      );
      const totalDeposited = depositRows.reduce(
        (s, r) => s + Number((r.data as { amountUsd?: number }).amountUsd ?? 0),
        0
      );

      return new Response(
        JSON.stringify({
          success: true,
          data: {
            stats: {
              totalUsers,
              totalBalance: Math.round(totalBalance * 100) / 100,
              rechargedUsers,
              totalWithdrawn: Math.round(totalWithdrawn * 100) / 100,
              totalDeposited: Math.round(totalDeposited * 100) / 100,
            },
          },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Internal error';
      return new Response(JSON.stringify({ error: msg }), {
        status: 500, headers: { 'Content-Type': 'application/json' },
      });
    }
  })
);
