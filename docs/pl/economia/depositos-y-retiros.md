# Wpłaty i wypłaty

## Wpłaty krypto (NOWPayments)

### Limity

| Parametr | Wartość |
|----------|---------|
| Minimum | 3 USD (fallback providera 10 USD) |
| Maximum | 5 000 USD |
| Wygaśnięcie faktury | 1 godzina |
| Oczekujące wpłaty | Maks. 1 aktywna |

### Obsługiwane aktywa
- TRX  
- USDT (TRC20)  
- USDT (BSC)  
- BTC  

### Przebieg
1. Bank → Wpłata  
2. Wybierz aktywo i kwotę  
3. Opłać fakturę NOWPayments  
4. `syncCryptoDeposit` uznaje MCM po potwierdzeniu (`finished`)  
5. Pojawia się w historii  

### Polecenie przy pierwszej wpłacie
Jeśli masz `referrerId`, po **pierwszej wpłacie** polecający otrzymuje **+2 kupony**.

## Wypłaty

### Limity

| Parametr | Wartość |
|----------|---------|
| Minimum | 20 MCM |
| Maximum | 50 000 MCM |
| Prowizja | **10%** |
| Czas przetwarzania | ~2 h (prod) / 15 s (dev) |

### Sieci wypłat
TRC20, BEP20, BTC, TRX — skonfiguruj adres i sieć w panelu wypłat.

### Przebieg
1. Bank → Wypłata  
2. Wprowadź kwotę (netto po prowizji)  
3. Złóż wniosek → status oczekujący  
4. `syncWithdrawals` / webhook aktualizuje status  
5. Historia w panelu  

## Depozyt (admin)

Panel admin porównuje MCM w obiegu z saldem NOWPayments (depozyt). Alerty przy niskiej płynności.

## Bezpieczeństwo

- Wpłaty/wypłaty **tylko serwer**  
- Firestore nie pozwala na bezpośredni zapis salda  
- App Check opcjonalnie na callable  

---

Dalej: [Marketplace graczy](marketplace.md)
