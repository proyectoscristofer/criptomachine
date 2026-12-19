# Configuración NOWPayments — Meta Crypto Machine

## 1. Dashboard NOWPayments

1. Inicia sesión en [NOWPayments](https://account.nowpayments.io/).
2. **API Key** → Store → API Keys → genera una clave de producción (o sandbox para pruebas).
3. **IPN Secret** → Store → Settings → IPN → genera el **IPN Secret**.
4. **Callback URL** (IPN):
   ```
   https://us-central1-studio-504420323-4ac72.cloudfunctions.net/nowPaymentsWebhook
   ```
5. Activa monedas de pago: **BTC**, **USDTTRC20** y **USDTBSC** (USDT en BSC/BEP20).

## 2. Secrets en Firebase Functions

Desde la raíz del proyecto:

```bash
firebase functions:secrets:set NOWPAYMENTS_API_KEY
firebase functions:secrets:set NOWPAYMENTS_IPN_SECRET
```

Opcional (sandbox / pruebas):

```bash
firebase functions:secrets:set NOWPAYMENTS_SANDBOX
# Valor: true
```

## 3. Desplegar

```bash
cd functions && npm run build && cd ..
firebase deploy --only functions:createCryptoDeposit,functions:syncCryptoDeposit,functions:nowPaymentsWebhook,firestore:rules,firestore:indexes,hosting
```

## 4. Flujo del jugador

1. Banco → **Depositar con crypto**
2. Elige USDT (TRC20) o BTC e ingresa monto USD (10–5000)
3. Se muestra dirección + QR + monto exacto en crypto
4. Al confirmar el pago (`finished`), el webhook acredita MCM (1 MCM = 1 USD)
5. Primer depósito marca `hasRecharged = true` (referidos)

## 5. Verificación manual

Si el IPN tarda, el jugador puede pulsar **Verificar pago** (llama a `syncCryptoDeposit`).

## 6. Retiros automáticos (payouts)

Secrets adicionales:

```bash
firebase functions:secrets:set NOWPAYMENTS_EMAIL
firebase functions:secrets:set NOWPAYMENTS_PASSWORD
firebase functions:secrets:set NOWPAYMENTS_PAYOUT_2FA_SECRET
```

Callback URL (payout IPN):

```
https://us-central1-studio-504420323-4ac72.cloudfunctions.net/nowPaymentsPayoutWebhook
```

### 2FA de payouts — secreto Base32

El retiro automático verifica cada payout con un código TOTP generado desde `NOWPAYMENTS_PAYOUT_2FA_SECRET`.

1. En NOWPayments activa **2FA para payouts** (Google Authenticator / similar).
2. Al configurar el autenticador, copia el **secreto Base32 completo** (letras A–Z y números 2–7, **26+ caracteres**).
3. **No** uses el código de 6 dígitos que cambia cada 30 s.
4. Guarda el secreto en Firebase:

```bash
echo "TU_SECRETO_BASE32_COMPLETO" | firebase functions:secrets:set NOWPAYMENTS_PAYOUT_2FA_SECRET
firebase deploy --only functions:requestWithdrawal
```

Si el secreto es demasiado corto verás errores como `Secret must be at least 16 bytes (128 bits), got 10 bytes`.

También necesitas **whitelist de IP** en NOWPayments para las Cloud Functions (ver panel Admin si falla con `Invalid IP`).

## 7. Seguridad

- Solo Cloud Functions escriben en `crypto_deposits` y acreditan balance.
- Webhook valida firma HMAC-SHA512 (`x-nowpayments-sig`).
- Idempotencia: un depósito no se acredita dos veces (`credited` flag + transacción).
