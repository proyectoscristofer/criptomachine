# NOWPayments Sandbox — pruebas sin dinero real

## 1. Cuenta sandbox (claves distintas a producción)

1. Entra en **https://account-sandbox.nowpayments.io** (no uses el dashboard de producción).
2. Crea cuenta o inicia sesión.
3. **Store → API Keys** → genera **API Key sandbox**.
4. **Store → IPN** → genera **IPN Secret sandbox**.
5. IPN Callback URL (misma URL que producción):
   ```
   https://us-central1-studio-504420323-4ac72.cloudfunctions.net/nowPaymentsWebhook
   ```

## 2. Secrets en Firebase (modo prueba)

Sustituye temporalmente las claves de producción por las de sandbox:

```bash
echo "TU_API_KEY_SANDBOX" | firebase functions:secrets:set NOWPAYMENTS_API_KEY
echo "TU_IPN_SECRET_SANDBOX" | firebase functions:secrets:set NOWPAYMENTS_IPN_SECRET
echo "true" | firebase functions:secrets:set NOWPAYMENTS_SANDBOX
```

Opcional: guardar claves de producción aparte antes de cambiarlas.

## 3. Desplegar

```bash
cd functions && npm run build && cd ..
firebase deploy --only functions:createCryptoDeposit,functions:syncCryptoDeposit,functions:nowPaymentsWebhook,functions:getCryptoPaymentConfig,hosting
```

## 4. Probar en la app

1. https://criptomachine.com → **Banco**
2. Debe aparecer banner **Modo Sandbox**
3. Crear depósito $10 USDT (TRC20)
4. Pagar con el **faucet / testnet** del dashboard sandbox
5. Esperar IPN o pulsar **Verificar pago**
6. Comprobar que sube el saldo MCM

## 5. Volver a producción

```bash
echo "API_KEY_PRODUCCION" | firebase functions:secrets:set NOWPAYMENTS_API_KEY
echo "IPN_SECRET_PRODUCCION" | firebase functions:secrets:set NOWPAYMENTS_IPN_SECRET
echo "false" | firebase functions:secrets:set NOWPAYMENTS_SANDBOX
```

Redeploy las mismas functions.

## Notas

- Las claves de producción **no funcionan** en `api-sandbox.nowpayments.io`.
- El IPN sandbox usa **otro** IPN Secret; si mezclas claves, la firma del webhook falla.
- Los depósitos sandbox quedan marcados con `sandbox: true` en Firestore.
