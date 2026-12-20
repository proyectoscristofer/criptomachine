/// <reference lib="deno.ns" />
// getCryptoPaymentConfig — configuración de pagos crypto.
// Equivalente a la Cloud Function getCryptoPaymentConfig de Firebase.

import { withCors, requireUser, type AuthUser } from '../_shared/auth.ts';
import { getDoc } from '../_shared/db.ts';
import { isPaykassaConfigured } from '../_shared/paykassa.ts';

const MIN_DEPOSIT_USD = 4;
const MAX_DEPOSIT_USD = 5000;
const DEFAULT_MIN_PER_ASSET: Record<string, number> = {
  USDT_BSC: MIN_DEPOSIT_USD,
  BTC: MIN_DEPOSIT_USD,
};

Deno.serve(
  withCors(async (req) => {
    if (req.method !== 'POST' && req.method !== 'GET') {
      return new Response('Method not allowed', { status: 405 });
    }

    const userOrRes = requireUser(req);
    if (userOrRes instanceof Response) return userOrRes;
    const user = userOrRes as AuthUser;
    void user;

    try {
      const config = await getDoc<{
        enabledAssets?: string[];
        minDepositUsd?: number;
        minPerAsset?: Record<string, number>;
        maxDepositUsd?: number;
      }>('public.config', 'cryptoPaymentConfig');

      const assets = Object.keys(DEFAULT_MIN_PER_ASSET);
      const configured = isPaykassaConfigured();
      const enabledAssets = configured
        ? (config?.enabledAssets?.length ? config.enabledAssets : assets)
        : [];

      const minPerAsset: Record<string, number> = {};
      for (const asset of assets) {
        minPerAsset[asset] = Number(config?.minPerAsset?.[asset] ?? DEFAULT_MIN_PER_ASSET[asset]);
      }
      const minValues = Object.values(minPerAsset);
      const minDepositUsd = config?.minDepositUsd ?? (minValues.length ? Math.max(...minValues) : MIN_DEPOSIT_USD);

      return new Response(
        JSON.stringify({
          success: true,
          data: {
            provider: 'paykassa',
            enabledAssets,
            minDepositUsd,
            minPerAsset,
            maxDepositUsd: config?.maxDepositUsd ?? MAX_DEPOSIT_USD,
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