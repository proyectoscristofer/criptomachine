# Energia, naprawa i trwałość

## Energia

### Koszt
Każda maszyna ma **dzienny koszt energii** zależny od tieru (skaluje się z ewolucją). Koszty serii wejściowych są dopasowane do ceny zakupu.

### Płatność
- Pokrywa **24 godziny** pracy  
- **Kupony** stosowane najpierw (1 kupon = 1 MCM rabatu)  
- Reszta pobierana z salda MCM  

### Mnożniki
- **Blizzard:** energia × **2** na czas trwania zdarzenia  
- Burza elektryczna: nie zmienia energii, tylko produkcji  

## Naprawa

| Pojęcie | Wartość |
|---------|---------|
| Koszt | **1 dzień produkcji** bieżącego tieru |
| Kiedy | Trwałość < 5 (konserwacja) lub stan broken |
| Efekt uboczny | −5% skumulowanego zysku netto; −5% maks. trwałości |

### Brudny sprite
Gdy pozostało **≤2 dni** do naprawy, maszyna pokazuje **brudny** sprite (wizualne zużycie).

## Trwałość

| Parametr | Wartość |
|----------|---------|
| Początkowe maksimum | 100 |
| Zużycie na odbiór | ~100/7 na cykl |
| Cykl naprawy | 7 dni (referencja projektowa) |
| Próg konserwacji | < 5 |

## Reaktywacja maszyny offline

Jeśli maszyna jest **offline** tylko z braku energii:

1. Opłać energię → wraca do **active**  
2. Jeśli zamrożona przez **blizzard** (`disasterPaused`), użyj **Resume mining** po opłaceniu  

## Wzory zysku netto (tier wejściowy)

```
daily_net ≈ purchase_price / 35 days
production = f(net, energy, repair)
repair = production (1 day)
```

Stałe: `ENTRY_TIER_PAYBACK_DAYS = 35`, `REPAIR_CYCLE_DAYS = 7`.

## Wskazówki operacyjne

1. Opłać energię **przed** wygaśnięciem przedpłaty  
2. Naprawiaj, zanim trwałość mocno spadnie  
3. Używaj **kuponów** w drogie dni (blizzard ×2)  
4. Meta Bot automatyzuje, jeśli nie logujesz się co 24 h  

---

Dalej: [Katastrofy naturalne](desastres-naturales.md)
