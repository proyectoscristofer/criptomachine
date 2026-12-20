/// <reference lib="deno.ns" />
// setWithdrawalPayout — guarda la dirección de retiro del usuario.
// Equivalente a la Cloud Function setWithdrawalPayout de Firebase.

import { withCors, requireUser, type AuthUser } from '../_shared/auth.ts';
import { transaction } from '../_shared/db.ts';

function isWithdrawalNetworkId(network: string): boolean {
  return network === 'BEP20' || network === 'BTC';
}

function validateWithdrawalAddress(network: string, address: string): boolean {
  if (network === 'BEP20') return /^0x[a-fA-F0-9]{40}$/.test(address);
  if (network === 'BTC') return /^(bc1|[13])[a-zA-HJ-NP-Z0-9]{25,62}$/.test(address);
  return false;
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

    const body = await req.json().catch(() => ({}));
    const network = String(body.network ?? '').trim();
    const address = String(body.address ?? '').trim();

    if (!isWithdrawalNetworkId(network)) {
      return new Response(JSON.stringify({ error: 'Red de retiro no válida.' }), {
        status: 400, headers: { 'Content-Type': 'application/json' },
      });
    }
    if (!validateWithdrawalAddress(network, address)) {
      return new Response(JSON.stringify({ error: 'Dirección de retiro no válida para la red seleccionada.' }), {
        status: 400, headers: { 'Content-Type': 'application/json' },
      });
    }

    try {
      const result = await transaction(async (exec) => {
        const rows = await exec('SELECT data FROM public.users WHERE id = $1', [user.uid]);
        if (rows.length === 0) throw new Error('Usuario no encontrado');
        const userData = rows[0].data as unknown as UserDoc;

        const now = Date.now();
        await exec(
          `SELECT public.upsert_user($1, $2::jsonb)`,
          [user.uid, JSON.stringify({
            ...userData,
            withdrawalNetwork: network,
            withdrawalAddress: address,
            updatedAt: now,
          })]
        );

        return { success: true, message: 'Dirección de retiro guardada.', data: { network, address } };
      });

      return new Response(JSON.stringify(result), {
        status: 200, headers: { 'Content-Type': 'application/json' },
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Internal error';
      return new Response(JSON.stringify({ error: msg }), {
        status: msg.includes('no encontrado') ? 404 : 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }
  })
);