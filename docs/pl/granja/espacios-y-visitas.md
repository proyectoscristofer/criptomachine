# Sloty farmy i wizyty

## Sloty farmy

Każda maszyna zajmuje **1 slot**. Bez wolnego miejsca nie możesz:

- Kupować w sklepie  
- Otrzymać nagrody polecenia (Spark)  
- Kupować na marketplace  
- Otrzymywać transferów  

### Bazowa pojemność

| Pojęcie | Wartość |
|---------|---------|
| Początkowe sloty | **4** |
| Dodatkowy zakup | Callable `purchaseFarmSlot` |

### Cena następnego slotu

```
price = 10 × 2^(extra_slots_already_purchased) MCM
```

Przykłady:

| Dodatkowy slot # | Cena MCM |
|------------------|----------|
| 1. | 10 |
| 2. | 20 |
| 3. | 40 |
| 4. | 80 |
| 5. | 160 |

## Odwiedzanie farm (nick)

Funkcja **Visit farm** na zakładce Farma:

### Co widać (publiczne)
- Nick gracza  
- Maszyny: typ, tier, stan, trwałość, produkcja, energia  
- Wykorzystana pojemność slotów  
- Meta Bot aktywny/nieaktywny  
- Sumy produkcji i energii  

### Czego NIE widać
- E-mail, UID, saldo MCM  
- Kupony, fragmenty, wypłaty  
- Zablokowane konta (ogólna odpowiedź)  

### Wyszukiwanie
- Bez rozróżniania wielkości liter po nicku  
- Limit: ~30 wyszukiwań/minutę  

## Transfer gracz–gracz

Możesz przekazać ASIC innemu użytkownikowi (callable `transferAsic`):

- Prowizja: **10%** ceny katalogowej  
- Wymaga wolnego miejsca u odbiorcy  

---

Dalej: [Katalog serii i generacji](../maquinas/catalogo-de-series.md)
