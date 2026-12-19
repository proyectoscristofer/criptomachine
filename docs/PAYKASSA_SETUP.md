# PayKassa — depósitos y retiros automáticos

## 1. Cuenta PayKassa

1. Regístrate en [paykassa.pro](https://paykassa.pro) (email + contraseña, sin KYC).
2. Confirma el email.
3. Crea una **tienda (shop)** desde el panel.
4. Copia los 4 valores de API:

| Secret | Dónde obtenerlo |
|--------|-----------------|
| `PAYKASSA_SCI_ID` | Panel → API → **SCI ID** (es el mismo Merchant ID) |
| `PAYKASSA_SCI_KEY` | Panel → API → **SCI Key** (password de SCI) |
| `PAYKASSA_API_ID` | Panel → API → **API ID** |
| `PAYKASSA_API_PASSWORD` | Panel → API → **API Password** |

## 2. Firebase Secrets

Cuatro secrets para depósitos y retiros:

```bash
firebase functions:secrets:set PAYKASSA_SCI_ID
firebase functions:secrets:set PAYKASSA_SCI_KEY
firebase functions:secrets:set PAYKASSA_API_ID
firebase functions:secrets:set PAYKASSA_API_PASSWORD
```

## 3. Webhook de pagos (IPN)

En PayKassa → API → **Notification URL** configura:

`https://criptomachine.com/paykassa-webhook`

(expuesto vía Firebase Hosting rewrite → `paykassaPaymentWebhook`)

PayKassa envía un POST con `private_hash`. La function lo confirma con `sci_confirm_transaction_notification` y responde `<order_id>|success` para que PayKassa no reintente.

## 4. Request IP (obligatorio para retiros automáticos)

PayKassa **exige** configurar **Request IP** en API settings para permitir retiros vía API (`api_payment`). Sin esto verás errores de IP no autorizada.

**Depósitos** (facturas + webhook) funcionan sin Request IP. **Retiros automáticos** no.

### Opción A — IP estática en Firebase/GCP **(recomendado si quieres todo en Firebase)**

Usa Cloud Shell en Google Cloud Console (no hace falta instalar nada en tu PC).

1. Crear VPC + connector `mcm-functions-egress` + Cloud NAT + IP estática (script: `node scripts/setup-static-egress.mjs`).
2. Copiar IP → PayKassa **Request IP**.
3. `firebase deploy --only functions`.

La function `requestWithdrawal` ya usa el VPC connector.

Coste: ~25–45 USD/mes.

### Opción B — Retiros manuales (gratis)

Procesa retiros desde el panel de PayKassa manualmente.

### Checklist API settings

| Campo | Valor |
|-------|--------|
| Request IP | IP de salida de tus Cloud Functions (estática si usas NAT) |
| Notification URL | `https://criptomachine.com/paykassa-webhook` |
| Monedas activas | USDT (BSC BEP20), BTC |

## 5. Despliegue

```bash
cd functions && npm run build && cd ..
firebase deploy --only functions
npx vite build && firebase deploy --only hosting
```

## 6. Activos

| Juego | PayKassa system ID |
|-------|--------------------|
| USDT BSC | 31 (BSC BEP20) |
| BTC | 11 |

Retiros usan los mismos IDs. USDT ≈ 1 USD; BTC se cotiza al momento del retiro (Binance public API).

## 7. Notificaciones Telegram (opcional)

Alertas de depósitos acreditados, retiros completados y saldo PayKassa.

1. Crea un bot con [@BotFather](https://t.me/BotFather) y copia el **token**.
2. Obtén el **chat id** (mensaje a [@userinfobot](https://t.me/userinfobot) o grupo + `getUpdates`).
3. Secrets en Firebase:

```bash
firebase functions:secrets:set TELEGRAM_BOT_TOKEN
firebase functions:secrets:set TELEGRAM_CHAT_ID
```

4. Despliega: `paykassaPaymentWebhook`, `syncCryptoDeposit`, funciones de retiro y `telegramPaykassaBalanceReport`.

Cada depósito/retiro incluye saldo PayKassa (USDT BSC + BTC). `telegramPaykassaBalanceReport` envía resumen cada **6 horas**.
