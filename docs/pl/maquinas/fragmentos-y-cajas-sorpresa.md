# Fragmenty i pudełka niespodzianki

![SPARK box](https://criptomachine.com/docs/gitbook/box/spark-box.png)


**Pudełko niespodzianki SPARK** — 3 losowe fragmenty na otwarcie.

## Fragmenty ewolucji

![Spark fragment](https://criptomachine.com/docs/gitbook/fragments/spark.png)
![Andromeda fragment](https://criptomachine.com/docs/gitbook/fragments/andromeda.png)
![Nebula fragment](https://criptomachine.com/docs/gitbook/fragments/nebula.png)
![Titan-Grid fragment](https://criptomachine.com/docs/gitbook/fragments/titangrid.png)
![Void-Runner fragment](https://criptomachine.com/docs/gitbook/fragments/voidrunner.png)
![Genesis-Prime fragment](https://criptomachine.com/docs/gitbook/fragments/genesisprime.png)

Każda seria ma **5 typów** fragmentów (kroki 1–5):

```
{series}-evo-{1|2|3|4|5}
```

Przykłady: `spark-evo-1`, `andromeda-evo-3`, `genesisprime-evo-5`

### Zastosowanie
- **10 fragmentów** właściwego kroku do fuzji na wyższy tier  
- Przechowywane w profilu (`user.fragments`)  

## Pudełka niespodzianki

Zakup w **Sklep → Pudełka niespodzianki**. Każde pudełko daje **3 losowe fragmenty** z danej serii.

### Katalog

| Pudełko | Cena MCM | Wagi evo 1→5 |
|---------|----------|--------------|
| SPARK Box | 1 | 40, 28, 18, 10, 4 |
| ANDROMEDA Box | 1.5 | 38, 28, 18, 11, 5 |
| NEBULA Box | 2.5 | 35, 27, 20, 12, 6 |
| TITAN-GRID Box | 4 | 34, 26, 21, 13, 6 |
| VOID-RUNNER Box | 6 | 32, 25, 22, 14, 7 |
| GENESIS-PRIME Box | 9 | 30, 24, 23, 15, 8 |

Wyższa waga = **częstszy** fragment. Evo-5 jest najrzadszy.

### Zakup hurtowy

Dozwolone ilości: **1, 3, 5, 10** pudełek na transakcję.

### Przebieg
1. Wybierz serię i ilość  
2. MCM jest pobierane  
3. Modal pokazuje 3×N uzyskanych fragmentów  
4. Ekwipunek aktualizowany na serwerze  

## Prawdopodobieństwo (koncepcja)

Dla SPARK evo-1: `40 / (40+28+18+10+4) ≈ 40%` na slot fragmentu.

Każde losowanie jest niezależne; 10 pudełek ≠ gwarantowane evo-5.

## Callable

`buySurpriseBox` — limit ~30/min.

## Wskazówki

1. Kupuj pudełka dla **serii, którą ewoluujesz**  
2. Gromadź **≥10** przed fuzją  
3. Genesis to najdroższe pudełko, ale karmi serię końcową  
4. Hurt ×10 na eventy sklepu lub rebalans ekwipunku  

---

Dalej: [MCM, bank i kupony energii](../economia/mcm-banco-y-cupones.md)
