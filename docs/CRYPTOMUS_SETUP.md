# Cryptomus — depósitos y retiros automáticos

Meta Crypto Machine usa [Cryptomus](https://cryptomus.com) para depósitos crypto y retiros automáticos (payouts).

## 1. Cuenta Cryptomus

1. Crea una cuenta de comercio en Cryptomus.
2. Genera en el panel:
   - **Merchant ID**
   - **Payment API key** (depósitos)
   - **Payout API key** (retiros)
3. Mantén USDT en la wallet de negocio para cubrir retiros.

## 2. Webhooks

Configura en Cryptomus (o deja que la app los envíe en cada petición):

| Tipo | URL por defecto |
|------|-----------------|
| Pagos | `https://us-central1-studio-504420323-4ac72.cloudfunctions.net/cryptomusPaymentWebhook` |
| Payouts | `https://us-central1-studio-504420323-4ac72.cloudfunctions.net/cryptomusPayoutWebhook` |

**IP whitelist:** Cryptomus permite restringir webhooks a `91.227.144.54`. Para las Cloud Functions **no actives** whitelist de IP en las API keys de salida — Firebase usa IPs dinámicas (el problema que teníamos con NOWPayments).

## 3. Firebase Secrets

```bash
firebase functions:secrets:set CRYPTOMUS_MERCHANT_ID
firebase functions:secrets:set CRYPTOMUS_PAYMENT_API_KEY
firebase functions:secrets:set CRYPTOMUS_PAYOUT_API_KEY
```

Opcional (sobrescribir URLs):

```bash
firebase functions:secrets:set CRYPTOMUS_PAYMENT_WEBHOOK_URL
firebase functions:secrets:set CRYPTOMUS_PAYOUT_WEBHOOK_URL
```

## 4. Despliegue

```bash
cd functions && npm run build && cd ..
firebase deploy --only functions:createCryptoDeposit,functions:regenerateCryptoDeposit,functions:syncCryptoDeposit,functions:getCryptoPaymentConfig,functions:cryptomusPaymentWebhook,functions:requestWithdrawal,functions:syncWithdrawals,functions:getWithdrawalConfig,functions:processPendingWithdrawals,functions:cryptomusPayoutWebhook,functions:getAdminDashboard
npx vite build
firebase deploy --only hosting
```

## 5. Activos soportados

| Juego | Cryptomus `to_currency` | Red |
|-------|-------------------------|-----|
| TRX | TRX | TRON |
| USDT TRC20 | USDT | TRON |
| USDT BSC | USDT | BSC |
| BTC | BTC | BTC |

Retiros: mismas redes; el payout sale en USDT desde la wallet de negocio (`from_currency: USDT`, `is_subtract: true`).

## 6. Verificación

1. Panel admin → custodia Cryptomus y banner de payout automation en verde.
2. Depósito de prueba pequeño → estado `paid` → MCM acreditados.
3. Retiro de prueba → estado `processing` → `completed` con txid.

## Migración desde NOWPayments

Los secrets de NOWPayments ya no se usan. Tras validar Cryptomus en producción, puedes eliminar los webhooks antiguos (`nowPaymentsWebhook`, `nowPaymentsPayoutWebhook`) del despliegue.
