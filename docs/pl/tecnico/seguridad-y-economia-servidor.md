# Bezpieczeństwo i ekonomia po stronie serwera

## Model zaufania

Cripto Machine to gra **autorytatywna po stronie serwera**:

- Klient **wyświetla** stan  
- Cloud Functions **walidują i zapisują** zmiany  
- Reguły Firestore **blokują** bezpośrednie zapisy ekonomii  

## Firebase App Check

- reCAPTCHA v3 w produkcji  
- `ENFORCE_APP_CHECK=true` w funkcjach gdy aktywne  
- Ogranicza nadużycia callable  

## Rate limiting

Każda akcja ekonomiczna ma limit na okno (np. `buyAsic` 30/min, `getPublicFarmByNickname` 30/min). Konfiguracja: `functions/src/security.ts`

## Akcje tylko serwerowe

Obejmuje m.in.:

`buyAsic`, `repairAsic`, `payEnergy`, `claimRewards`, `fuseMachines`, `buySurpriseBox`, marketplace, wpłaty, wypłaty, Meta Bot, polecenia, admin.

## Integralność maszyn

Serwer waliduje statystyki ASIC względem `MACHINE_CONFIGS` — nie akceptuje arbitralnej produkcji/energii od klienta.

## Audyt

Zdarzenia w `economy_ledger` dla kluczowych akcji (polecenia, doładowanie admin itp.).

## Admin

- Dostęp po email/UID/konfiguracji Firestore  
- Funkcje: dashboard, szczegóły użytkownika, blokada, doładowanie MCM  
- Logi w `admin_logs`  

## Reguły Firestore (podsumowanie)

| Kolekcja | Odczyt | Zapis klienta |
|----------|--------|---------------|
| `users/{uid}` | Właściciel | Ograniczone pola nieekonomiczne |
| `users/.../asics` | Właściciel | **Zabroniony** |
| `user_transactions` | Właściciel | **Zabroniony** |
| `withdrawals` | Właściciel | **Zabroniony** |

## Blokada użytkownika

`setUserAccessBlocked` — blokuje callable ekonomii i może wyłączyć Auth.

---

Dalej: [Najczęściej zadawane pytania](../faq/preguntas-frecuentes.md)
