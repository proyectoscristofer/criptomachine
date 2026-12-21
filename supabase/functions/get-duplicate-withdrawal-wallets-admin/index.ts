/// <reference lib="deno.ns" />
// getDuplicateWithdrawalWalletsAdmin — detecta wallets de retiro compartidas (admin).
// Equivalente a la Cloud Function getDuplicateWithdrawalWalletsAdmin de Firebase.
// Agrupa por (network, address) usuarios que comparten la misma dirección de retiro.

import { withCors, requireUser, type AuthUser } from '../_shared/auth.ts';
import { requireAdmin } from '../_shared/admin.ts';
import { query } from '../_shared/db.ts';

interface UserDoc {
  uid?: string;
  email?: string;
  nickname?: string | null;
  blocked?: boolean;
  blockedReason?: string | null;
  createdAt?: number;
  withdrawalAddress?: string;
  withdrawalNetwork?: string;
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
      const rows = await query<{ id: string; data: UserDoc }>(
        "SELECT id, data FROM public.users WHERE data->>'withdrawalAddress' IS NOT NULL AND data->>'withdrawalAddress' <> ''"
      );

      const groupsMap = new Map<string, Array<{ id: string; data: UserDoc }>>();
      for (const r of rows) {
        const d = r.data;
        const address = String(d.withdrawalAddress ?? '').trim().toLowerCase();
        const network = String(d.withdrawalNetwork ?? '').trim().toLowerCase();
        if (!address) continue;
        const key = `${network}::${address}`;
        if (!groupsMap.has(key)) groupsMap.set(key, []);
        groupsMap.get(key)!.push(r);
      }

      const groups = [];
      let duplicateAccountCount = 0;
      for (const [key, members] of groupsMap.entries()) {
        if (members.length < 2) continue;
        const [network, address] = key.split('::');
        duplicateAccountCount += members.length;
        groups.push({
          network,
          address,
          walletKey: key,
          accountCount: members.length,
          accounts: members.map((m) => ({
            uid: String(m.data.uid ?? m.id),
            email: m.data.email ?? '',
            nickname: m.data.nickname ?? null,
            blocked: m.data.blocked === true,
            blockedReason: m.data.blockedReason ?? null,
            createdAt: m.data.createdAt ?? 0,
          })),
        });
      }

      // Ordenar por número de cuentas descendente.
      groups.sort((a, b) => b.accountCount - a.accountCount);

      return new Response(
        JSON.stringify({
          success: true,
          data: { groups, groupCount: groups.length, duplicateAccountCount },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Internal error';
      return new Response(JSON.stringify({ error: msg }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      });
    }
  })
);