# Security and server-side economy

## Trust model

Cripto Machine is a **server-authoritative** game:

- The client **displays** state  
- Cloud Functions **validate and write** changes  
- Firestore rules **block** direct economy writes  

## Firebase App Check

- reCAPTCHA v3 in production  
- `ENFORCE_APP_CHECK=true` in functions when active  
- Reduces callable abuse  

## Rate limiting

Each economic action has a per-window limit (e.g. `buyAsic` 30/min, `getPublicFarmByNickname` 30/min). Config: `functions/src/security.ts`

## Server-only actions

Includes but is not limited to:

`buyAsic`, `repairAsic`, `payEnergy`, `claimRewards`, `fuseMachines`, `buySurpriseBox`, marketplace, deposits, withdrawals, Meta Bot, referrals, admin.

## Machine integrity

The server validates ASIC stats against `MACHINE_CONFIGS` — does not accept arbitrary production/energy from the client.

## Audit

Events in `economy_ledger` for key actions (referrals, admin recharge, etc.).

## Admin

- Access by email/UID/Firestore config  
- Functions: dashboard, user detail, block, MCM recharge  
- Logs in `admin_logs`  

## Firestore rules (summary)

| Collection | Read | Client write |
|------------|------|--------------|
| `users/{uid}` | Owner | Limited non-economic fields |
| `users/.../asics` | Owner | **Denied** |
| `user_transactions` | Owner | **Denied** |
| `withdrawals` | Owner | **Denied** |

## User blocking

`setUserAccessBlocked` — blocks economy callables and may disable Auth.

---

Next: [Frequently asked questions](../faq/preguntas-frecuentes.md)
