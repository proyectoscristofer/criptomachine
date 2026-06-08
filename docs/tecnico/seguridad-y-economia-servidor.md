# Seguridad y economía en servidor

## Modelo de confianza

Cripto Machine es un juego **server-authoritative**:

- El cliente **muestra** estado  
- Cloud Functions **validan y escriben** cambios  
- Firestore rules **bloquean** escritura directa de economía  

## Firebase App Check

- reCAPTCHA v3 en producción  
- `ENFORCE_APP_CHECK=true` en functions cuando está activo  
- Reduce abuso de callables  

## Rate limiting

Cada acción económica tiene límite por ventana (ej. `buyAsic` 30/min, `getPublicFarmByNickname` 30/min). Config: `functions/src/security.ts`

## Acciones solo servidor

Incluye pero no limita a:

`buyAsic`, `repairAsic`, `payEnergy`, `claimRewards`, `fuseMachines`, `buySurpriseBox`, marketplace, depósitos, retiros, Meta Bot, referidos, admin.

## Integridad de máquinas

El servidor valida stats de ASIC contra `MACHINE_CONFIGS` — no acepta producción/energía arbitraria del cliente.

## Auditoría

Eventos en `economy_ledger` para acciones clave (referidos, admin recharge, etc.).

## Admin

- Acceso por email/UID/config Firestore  
- Funciones: dashboard, detalle usuario, block, recarga MCM  
- Logs en `admin_logs`  

## Reglas Firestore (resumen)

| Colección | Lectura | Escritura cliente |
|-----------|---------|-------------------|
| `users/{uid}` | Propietario | Campos no económicos limitados |
| `users/.../asics` | Propietario | **Denegado** |
| `user_transactions` | Propietario | **Denegado** |
| `withdrawals` | Propietario | **Denegado** |

## Bloqueo de usuarios

`setUserAccessBlocked` — impide callables de economía y puede deshabilitar Auth.

---

Siguiente: [Preguntas frecuentes](../faq/preguntas-frecuentes.md)
