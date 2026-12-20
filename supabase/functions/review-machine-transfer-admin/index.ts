/// <reference lib="deno.ns" />
// reviewMachineTransferAdmin — admin aprueba/rechaza una transferencia de máquina.
// Equivalente a la Cloud Function reviewMachineTransferAdmin de Firebase.

import { withCors, requireUser, type AuthUser } from '../_shared/auth.ts';
import { requireAdmin } from '../_shared/admin.ts';
import { transaction } from '../_shared/db.ts';
import { round2, recalcFarmTotalsFromAsics } from '../_shared/economy.ts';

const BASE_FARM_SLOTS = 4;

interface MachineTransferRequestDoc {
  id: string;
  senderUid: string;
  recipientUid: string;
  originalAsicId: string;
  asicType: string;
  fee: number;
  asic: {
    id: string;
    type: string;
    status: string;
    production: number;
    energyCost: number;
    level?: number;
    [key: string]: unknown;
  };
  status: string;
  createdAt: number;
  updatedAt: number;
  reviewedAt?: number;
  reviewedBy?: string;
  [key: string]: unknown;
}

interface UserDoc {
  uid: string;
  balance: number;
  farmExtraSlots?: number;
  [key: string]: unknown;
}

interface FarmDoc {
  uid: string;
  asics: Array<Record<string, unknown> & { id: string; type: string; status: string; production: number; energyCost: number }>;
  totalProduction: number;
  totalEnergyCost: number;
  [key: string]: unknown;
}

function mapRequest(id: string, data: MachineTransferRequestDoc) {
  return {
    id,
    senderUid: data.senderUid,
    senderEmail: data.senderEmail,
    recipientUid: data.recipientUid,
    recipientEmail: data.recipientEmail,
    recipientLabel: data.recipientLabel,
    originalAsicId: data.originalAsicId,
    asicType: data.asicType,
    asicLevel: data.asic?.level ?? 0,
    asicStatus: data.asic?.status ?? 'active',
    fee: data.fee,
    status: data.status ?? 'pending',
    createdAt: data.createdAt,
    updatedAt: data.updatedAt,
    reviewedAt: data.reviewedAt ?? null,
    reviewedBy: data.reviewedBy ?? null,
  };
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
    const requestId = String(body.requestId ?? '').trim();
    const decision = String(body.decision ?? '').trim();

    if (!requestId) {
      return new Response(JSON.stringify({ error: 'Request id required' }), {
        status: 400, headers: { 'Content-Type': 'application/json' },
      });
    }
    if (decision !== 'approved' && decision !== 'rejected') {
      return new Response(JSON.stringify({ error: 'Invalid decision' }), {
        status: 400, headers: { 'Content-Type': 'application/json' },
      });
    }

    try {
      const result = await transaction(async (exec) => {
        const rows = await exec('SELECT data FROM public.machine_transfer_requests WHERE id = $1', [requestId]);
        if (rows.length === 0) throw new Error('Transfer request not found');
        const request = rows[0].data as unknown as MachineTransferRequestDoc;
        if (request.status !== 'pending') {
          throw new Error('Transfer request already reviewed');
        }

        const now = Date.now();
        const senderUserRows = await exec('SELECT data FROM public.users WHERE id = $1', [request.senderUid]);
        const senderFarmRows = await exec('SELECT data FROM public.farms WHERE id = $1', [request.senderUid]);
        const recipientUserRows = await exec('SELECT data FROM public.users WHERE id = $1', [request.recipientUid]);
        const recipientFarmRows = await exec('SELECT data FROM public.farms WHERE id = $1', [request.recipientUid]);

        if (senderUserRows.length === 0 || senderFarmRows.length === 0) {
          throw new Error('Sender account not found');
        }
        if (recipientUserRows.length === 0 || recipientFarmRows.length === 0) {
          throw new Error('Recipient account not found');
        }

        const senderUser = senderUserRows[0].data as unknown as UserDoc;
        const senderFarm = senderFarmRows[0].data as unknown as FarmDoc;
        const recipientUser = recipientUserRows[0].data as unknown as UserDoc;
        const recipientFarm = recipientFarmRows[0].data as unknown as FarmDoc;

        if (decision === 'rejected') {
          const restoredAsic = { ...request.asic, id: request.originalAsicId };
          const senderAsics = [...senderFarm.asics, restoredAsic];
          const senderTotals = recalcFarmTotalsFromAsics(senderAsics);
          await exec(
            `SELECT public.upsert_user($1, $2::jsonb)`,
            [request.senderUid, JSON.stringify({
              ...senderUser,
              balance: round2((senderUser.balance ?? 0) + request.fee),
              updatedAt: now,
            })]
          );
          await exec(
            `INSERT INTO public.farms (id, data) VALUES ($1, $2::jsonb)
             ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = extract(epoch from now()) * 1000`,
            [request.senderUid, JSON.stringify({ ...senderFarm, asics: senderAsics, ...senderTotals, updatedAt: now })]
          );
        } else {
          const recipientSlots = BASE_FARM_SLOTS + (recipientUser.farmExtraSlots ?? 0);
          if (recipientFarm.asics.length >= recipientSlots) {
            throw new Error(`Farm slot limit reached (${recipientSlots}/${recipientSlots})`);
          }
          const transferred = {
            ...request.asic,
            id: `${request.asicType}-xfer-${now}`,
            boughtAt: now,
            lastClaim: now,
            lastEnergyPaid: now,
          };
          const recipientAsics = [...recipientFarm.asics, transferred];
          const recipientTotals = recalcFarmTotalsFromAsics(recipientAsics);
          await exec(
            `INSERT INTO public.farms (id, data) VALUES ($1, $2::jsonb)
             ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = extract(epoch from now()) * 1000`,
            [request.recipientUid, JSON.stringify({ ...recipientFarm, asics: recipientAsics, ...recipientTotals, updatedAt: now })]
          );
        }

        const updatedRequest: MachineTransferRequestDoc = {
          ...request,
          status: decision,
          updatedAt: now,
          reviewedAt: now,
          reviewedBy: user.uid,
        };
        await exec(
          `INSERT INTO public.machine_transfer_requests (id, data) VALUES ($1, $2::jsonb)
           ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = extract(epoch from now()) * 1000`,
          [requestId, JSON.stringify(updatedRequest)]
        );

        return mapRequest(requestId, updatedRequest);
      });

      return new Response(
        JSON.stringify({ success: true, message: decision === 'approved' ? 'Transfer approved' : 'Transfer rejected', data: result }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Internal error';
      const status = /not found/i.test(msg) ? 404 : /already reviewed/i.test(msg) ? 409 : 400;
      return new Response(JSON.stringify({ error: msg }), {
        status, headers: { 'Content-Type': 'application/json' },
      });
    }
  })
);