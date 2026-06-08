# Ewolucja, fuzja i kombinacje

## Podstawowa reguła

Aby ewoluować potrzebujesz:

1. **2 aktywne maszyny tego samego tieru** (ta sama seria i ten sam V)  
2. Wystarczającego **MCM** (koszt fuzji)  
3. **10 fragmentów** na odpowiedni krok (walidowane po stronie klienta; patrz uwaga serwera)  
4. **Miejsca:** wynik zajmuje 1 slot (2 zużyte, 1 utworzony)

## Wzór produkcji

```
new_production = 1.05 × (2 × previous_production)
               = 2.1 × previous_production
```

**Energia** skaluje się tak samo jak produkcja. **Naprawa** = 1 dzień produkcji nowego tieru.

## Koszt fuzji w MCM

```
fusion_cost = 50% × new_tier_daily_production
```

Stała: `EVOLUTION_FUSE_COST_RATE = 0.5`

## Cena katalogowa per tier

```
tier_n_price = base_price × 1.2^n
```

Stała: `EVOLUTION_COST_MULTIPLIER = 1.2`

## Mapa kombinacji (przykłady)

### SPARK
```
V1 + V1 → V2
V2 + V2 → V3
V3 + V3 → V4
V4 + V4 → V5 (maksimum)
```

### ANDROMEDA
```
V0 + V0 → V1
V1 + V1 → V2
…
V4 + V4 → V5
```

### Wszystkie serie
Ta sama logika: `getEvolutionTarget(tier)` w konfiguracji serii.

## Wymagane fragmenty

| Cel fuzji | ID fragmentu |
|-----------|--------------|
| Spark V2 | `spark-evo-1` |
| Spark V3 | `spark-evo-2` |
| … | … |
| Genesis V5 | `genesisprime-evo-5` |

**Ilość:** 10 na fuzję (`FRAGMENTS_REQUIRED_FOR_EVOLUTION`)

> **Uwaga serwera:** `fuseMachines` w Cloud Functions waliduje saldo i maszyny; **zużycie fragmentów na serwerze** może być w trakcie wdrożenia. Klient i tryb dev wymagają ich.

## Nieprawidłowe kombinacje

| Próba | Wynik |
|-------|-------|
| 2 różne tiery | Odrzucone |
| 2 różne serie | Odrzucone |
| Tylko 1 maszyna | Odrzucone |
| Maszyna offline/broken | Odrzucone (musi być active) |
| Maksymalny tier (V5) | Brak dalszej ewolucji |

## Strategia

1. **Kup 2× tier wejściowy** → fuzja wcześnie dla skoku produkcji  
2. **Farm fragmenty** pudełkami przed fuzjami wysokich tierów  
3. **Porównaj koszt fuzji** z kupnem kolejnej jednostki na marketplace  
4. Po fuzji **cooldown sprzedaży systemowej:** 24 h przed odsprzedażą do systemu  

## Legacy → nowoczesne

| Legacy | Znormalizowana fuzja |
|--------|-------------------|
| AntMiner-Alpha | Andromeda-V0 |
| WhatsMiner-Beta | Nebula-V1 |

---

Dalej: [Fragmenty i pudełka niespodzianki](fragmentos-y-cajas-sorpresa.md)
