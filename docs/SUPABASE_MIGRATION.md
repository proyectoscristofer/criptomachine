# Migración a Supabase (Ruta A — cero Firebase)

Migración completa de Firebase (Firestore + Auth + Hosting + Cloud Functions) a
Supabase (Postgres + Auth + Edge Functions) + Vercel (Hosting).

## Estado actual

### ✅ Completado

**Base de datos (Supabase)**
- Proyecto: `hmtfrtxjybdygpciuzfs` (PostgreSQL 17, región us-west-2)
- Schema: 13 tablas + RLS + trigger de auth (`supabase/migrations/0001_initial_schema.sql`)
- Soporte adaptador: columna `data jsonb` + ids texto (`0002_adapter_support.sql`)
- Conexión verificada vía pooler IPv4

**Edge Functions (Deno) — 65 funciones compilando (backend completo)**

| Función | Equivalente Firebase | Estado |
|---|---|---|
| `health` | — | ✅ |
| `get-user-profile` | leer users/{uid} | ✅ |
| `initialize-user` | initializeUser | ✅ |
| `buy-asic` | buyAsic | ✅ |
| `repair-asic` | repairAsic | ✅ |
| `pay-energy` | payEnergy | ✅ |
| `claim-rewards` | claimRewards | ✅ |
| `fuse-machines` | fuseMachines | ✅ |
| `resume-mining` | resumeMining | ✅ |
| `purchase-farm-slot` | purchaseFarmSlot | ✅ |
| `deploy-machine` | deployMachineFromInventory | ✅ |
| `store-machine` | storeMachineInInventory | ✅ |
| `create-crypto-deposit` | createCryptoDeposit | ✅ |
| `paykassa-webhook` | paykassaPaymentWebhook | ✅ |
| `request-withdrawal` | requestWithdrawal | ✅ |
| `link-referral` | linkReferralNickname | ✅ |
| `get-my-referrals` | getMyReferrals | ✅ |
| `claim-referral-production` | claimReferralProductionEarnings | ✅ |
| `list-asic` | listAsicForSale | ✅ |
| `buy-listing` | buyMarketplaceListing | ✅ |
| `cancel-listing` | cancelMarketplaceListing | ✅ |
| `buy-surprise-box` | buySurpriseBox | ✅ |
| `open-surprise-box` | openSurpriseBox | ✅ |
| `buy-loot-roulette` | buyLootRouletteSpin | ✅ |
| `buy-shop-extra` | buyShopExtra | ✅ |
| `use-shield` | useStormShield/useTornadoShield/... | ✅ |
| `purchase-meta-bot` | purchaseMetaBot | ✅ |
| `set-meta-bot-enabled` | setMetaBotEnabled | ✅ |
| `set-worker-availability` | setWorkerAvailability | ✅ |
| `request-farm-job` | requestFarmJob | ✅ |
| `get-farm-jobs-state` | getFarmJobsState | ✅ |
| `send-mcm` | sendMcm | ✅ |
| `get-leaderboard` | getServerLeaderboard | ✅ |
| `check-admin-access` | checkAdminAccess | ✅ |
| `admin-recharge-mcm` | adminRechargeMcm | ✅ |
| `admin-set-user-balance` | adminSetUserBalance | ✅ |
| `admin-set-user-access` | setUserAccessBlocked | ✅ |
| `get-admin-dashboard` | getAdminDashboard | ✅ |
| `get-admin-custody-snapshot` | getAdminCustodySnapshot | ✅ |
| `admin-trigger-disaster` | adminTriggerNaturalDisaster | ✅ |
| `get-withdrawals-history-admin` | getWithdrawalsHistoryAdmin | ✅ |
| `respond-farm-job` | respondFarmJobRequest | ✅ |
| `cancel-farm-job` | cancelFarmJob | ✅ |
| `list-farm-job-players` | listFarmJobPlayers | ✅ |
| `telegram-bot-webhook` | telegramBotWebhook | ✅ |
| `process-meta-bot` | processMetaBot (cron) | ✅ |
| `process-pending-withdrawals` | processPendingWithdrawals (cron) | ✅ |
| `get-crypto-news` | getCryptoNews | ✅ |
| `sync-crypto-news` | syncCryptoNewsFeed (cron) | ✅ |
| `get-sim-players-admin` | getSimPlayersAdmin | ✅ |
| `create-sim-player` | createSimPlayer | ✅ |
| `claim-referral-reward` | claimReferralReward | ✅ |
| `get-public-farm` | getPublicFarmByNickname | ✅ |
| `sync-game-server` | syncGameServer (cron) | ✅ |
| `update-withdrawal-admin` | updateWithdrawalAdmin | ✅ |
| `get-nfts-news` | getNftsNews | ✅ |
| `sync-nfts-news` | syncNftsNewsFeedCron (cron) | ✅ |
| `delete-sim-player` | deleteSimPlayer | ✅ |
| `update-sim-player` | updateSimPlayer | ✅ |
| `telegram-balance-report` | telegramBalanceReportNow | ✅ |
| `telegram-notify` | telegramNotifications | ✅ |
| `bulk-create-sim-players` | bulkCreateSimPlayers | ✅ |
| `bulk-delete-sim-players` | bulkDeleteSimPlayers | ✅ |
| `translate-sim-player-nickname` | translateSimPlayerNickname | ✅ |
| `process-sim-players` | processSimPlayers (cron) | ✅ |

**Helpers compartidos**
- `_shared/db.ts` — Postgres (query, transaction, CRUD)
- `_shared/auth.ts` — JWT + CORS
- `_shared/economy.ts` — ciclo de energía, cupones, economía ASIC
- `_shared/paykassa.ts` — PayKassa SCI/API
- `_shared/admin.ts` — validación admin

### ✅ Completado (deploy)

**Edge Functions desplegadas (97)**
- `supabase functions deploy` — todas desplegadas en producción
- `health` responde 200 (GET)
- Webhooks sin JWT funcionan (`paykassa-webhook`, `telegram-bot-webhook`)
- Funciones de negocio protegidas con JWT (401 sin token)
- Funciones de cron protegidas con CRON_SECRET
- 30 funciones adicionales portadas (pagos, retiros, farm jobs, admin, reportes)
  — verificado: `get-crypto-payment-config`, `get-withdrawal-config`,
  `get-server-presence`, `buy-asic` responden correctamente

**Fix upsert_user**
- El patrón `INSERT INTO users (id, data) ON CONFLICT` fallaba por columnas
  NOT NULL sin default (email, created_at, updated_at). Se creó la función SQL
  `public.upsert_user(id, data)` y se aplicó en 32 funciones que escriben en users.

**Secrets configurados**
- `PAYKASSA_SCI_ID`, `PAYKASSA_SCI_KEY`, `PAYKASSA_API_ID`, `PAYKASSA_API_PASSWORD`, `PAYKASSA_TEST_MODE`
- `ADMIN_EMAILS`, `CRON_SECRET`, `DATABASE_URL`
- Pendiente (opcional): `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`

**Webhooks**
- PayKassa → `https://hmtfrtxjybdygpciuzfs.functions.supabase.co/paykassa-webhook` (verificado)
- Telegram → pendiente (faltan secrets)

**Frontend (Vercel)**
- ✅ Migrado (AuthContext, hooks, servicios → Supabase)
- ✅ Hosting en Vercel + dominio criptomachine.com (200 OK)

**Fix trigger de usuario**
- `0004_fix_user_trigger.sql`: el trigger `handle_new_user` insertaba `users`
  sin `id` (NOT NULL, sin default). Ahora usa `new.id::text` como id del perfil
  y rellena `data` jsonb. Verificado creando usuario de test.

### ✅ Frontend migrado a Supabase (cero Firebase en runtime)

- `AuthContext` → Supabase Auth (interfaz compatible con FirebaseUser)
- Hooks (`useUserData`, `useNotifications`, `useTransactionHistory`, `useCryptoDeposits`)
  → `supabaseDataService` + Realtime
- `useActiveDisaster` → lee `config/naturalDisaster` de la tabla `config`
- `userInitService`, `userProfileService`, `cloudFunctionsService.markAreaTutorialSeen`
  → sin Firestore
- Feeds (news/nfts) → leen `config` desde Supabase (`newsFeed` / `nftsNewsFeed`)
- `supabaseCallable.ts` → adaptador httpsCallable → Edge Functions (97 llamadas)
- Eliminados `emailAuth`, `googleAuth`, `SupabaseAuthContext`, `useFirestore`
  (quedan como `.bak`)

### ✅ Fix crítico: GRANTs RLS

El schema (0001/0002) creaba las políticas pero **no daba permisos a los roles**,
por lo que todo devolvía `permission denied`. Se agregó `0003_grants.sql`:
- `service_role`: full access (Edge Functions)
- `anon`: SELECT en todas las tablas (RLS restringe filas)
- `authenticated`: SELECT + INSERT/UPDATE en tablas de juego
- Realtime publication idempotente

## Credenciales

**Supabase**
- URL: `https://hmtfrtxjybdygpciuzfs.supabase.co`
- Anon key: `sb_publishable_bHeXpKE5WkXBMCS3XA5DRA_V3qJ9VGQ`
- DB host: `aws-0-us-west-2.pooler.supabase.com:6543`
- DB user: `postgres.hmtfrtxjybdygpciuzfs`
- DB password: (en Secret Manager / env vars)

**PayKassa** (se mantiene igual)
- SCI ID: `32692`, SCI Key: (secret)
- API ID: `34417`, API Password: (secret)

## Deploy de Edge Functions

Requisito: iniciar sesión con el CLI (`supabase login`) usando un
Personal Access Token de https://supabase.com/dashboard/account/tokens.
El CLI local está en `node_modules/@supabase/cli-windows-x64/bin/supabase.exe`.

```bash
# 0. Autenticarse
supabase login
# (o: export SUPABASE_ACCESS_TOKEN=...)

# 1. Configurar secrets (una vez)
supabase secrets set PAYKASSA_SCI_ID=32692 --project-ref hmtfrtxjybdygpciuzfs
supabase secrets set PAYKASSA_SCI_KEY='iUz4ZLSYwcYSf76QRytUtLW9nl3HRkuL' --project-ref hmtfrtxjybdygpciuzfs
supabase secrets set PAYKASSA_API_ID=34417 --project-ref hmtfrtxjybdygpciuzfs
supabase secrets set PAYKASSA_API_PASSWORD='XzTpulYWeMvAq2HiiTKftWt9iv1wVAYp' --project-ref hmtfrtxjybdygpciuzfs
supabase secrets set PAYKASSA_TEST_MODE=false --project-ref hmtfrtxjybdygpciuzfs
supabase secrets set ADMIN_EMAILS='admin@criptomachine.com' --project-ref hmtfrtxjybdygpciuzfs
supabase secrets set CRON_SECRET='<generar-un-secreto>' --project-ref hmtfrtxjybdygpciuzfs

# DATABASE_URL: cadena de conexión del pooler con la contraseña de la BD
# postgresql://postgres.hmtfrtxjybdygpciuzfs:CONTRA@aws-0-us-west-2.pooler.supabase.com:5432/postgres
supabase secrets set DATABASE_URL='postgresql://...' --project-ref hmtfrtxjybdygpciuzfs

# 2. Deploy de TODAS las funciones
supabase functions deploy --project-ref hmtfrtxjybdygpciuzfs

# 3. Verificar
curl -X POST https://hmtfrtxjybdygpciuzfs.functions.supabase.co/health
```

## Webhooks

- **PayKassa**: apuntar a `https://hmtfrtxjybdygpciuzfs.functions.supabase.co/paykassa-webhook`
- **Telegram**: apuntar a la función `telegram-bot-webhook` (pendiente)

## Notas

- El adaptador `functions/src/supabaseDb.ts` (Firestore→Postgres) queda como
  referencia para la Ruta B (mantener Cloud Functions con datos en Supabase).
- Los datos actuales de Firestore fueron reseteados; Supabase empieza vacío.
