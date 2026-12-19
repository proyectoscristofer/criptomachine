/// <reference lib="deno.ns" />
// initializeUser — crea el perfil del usuario al primer login.
// Equivalente a la Cloud Function initializeUser de Firebase.

import { withCors, requireUser, type AuthUser } from '../_shared/auth.ts';
import { transaction } from '../_shared/db.ts';

Deno.serve(
  withCors(async (req) => {
    if (req.method !== 'POST') {
      return new Response('Method not allowed', { status: 405 });
    }

    const userOrRes = requireUser(req);
    if (userOrRes instanceof Response) return userOrRes;
    const user = userOrRes as AuthUser;

    try {
      const result = await transaction(async (exec) => {
        const userRows = await exec('SELECT data FROM public.users WHERE id = $1', [user.uid]);
        if (userRows.length > 0) {
          return {
            success: true,
            message: 'Account already initialized',
            data: { alreadyExists: true },
          };
        }

        const now = Date.now();
        const userDoc = {
          uid: user.uid,
          email: user.email ?? '',
          balance: 0,
          coupons: 0,
          hasRecharged: false,
          welcomeBonusClaimed: false,
          profileComplete: false,
          tutorialCompleted: false,
          tutorialAreasSeen: {},
          createdAt: now,
          updatedAt: now,
        };
        const farmDoc = {
          uid: user.uid,
          asics: [],
          totalProduction: 0,
          totalEnergyCost: 0,
          createdAt: now,
          updatedAt: now,
        };

        await exec(
          `INSERT INTO public.users (id, data) VALUES ($1, $2::jsonb)
           ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = extract(epoch from now()) * 1000`,
          [user.uid, JSON.stringify(userDoc)]
        );
        await exec(
          `INSERT INTO public.farms (id, data) VALUES ($1, $2::jsonb)
           ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = extract(epoch from now()) * 1000`,
          [user.uid, JSON.stringify(farmDoc)]
        );

        return {
          success: true,
          message: 'Account created successfully',
          data: { alreadyExists: false, createdAt: now },
        };
      });

      return new Response(JSON.stringify(result), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Internal error';
      return new Response(JSON.stringify({ error: msg }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      });
    }
  })
);
