# Program poleceń

## Link polecający

```
https://criptomachine.com?ref=TWÓJ_NICK
```

Udostępnij z Banku lub panelu profilu. Nick musi być **unikalny** i poprawny (`^[a-zA-Z0-9_]{3,16}$`).

## Nagrody dla polecającego

| Zdarzenie poleconego | Nagroda |
|----------------------|---------|
| Kupuje **1. maszynę** (z Twoim kodem) | +1 punkt + **3 kupony** |
| Kończy **1. wpłatę krypto** | **+2 kupony** |

Tylko **raz** na poleconego (flaga `referralFirstMachineCouponRewardGranted`).

## Wymiana punktów

| Pojęcie | Wartość |
|---------|---------|
| Punkty na poleconego | 1 |
| Punkty do odbioru | **4** |
| Nagroda | Darmowy **Spark-V1** |

Callable: `claimReferralReward` — wymaga miejsca na farmie.

## Reguły i limity

- Brak samopolecenia (ten sam nick/UID)  
- Polecający musi istnieć w bazie  
- Duplikat nicku → błąd  
- Rate limit na callable ekonomii  

## Odwiedź farmę polecającego

Możesz zobaczyć publiczną farmę dowolnego nicku (nie tylko poleconych).

## Strategia

1. Udostępniaj link w social z kontekstem (tutorial krok po kroku)  
2. Kupony pomagają w dni blizzard (energia ×2)  
3. 4 aktywnych poleconych = dodatkowy Spark bez kosztu  
4. Łącz z treścią Instagram / GitBook dla konwersji  

---

Dalej: [Meta Bot](../automatizacion/meta-bot.md)
