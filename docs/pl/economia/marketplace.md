# Marketplace graczy

**Marketplace** umożliwia kupno i sprzedaż ASIC **między graczami** w tym samym formacie wizualnym co Sklep.

## Wystaw na sprzedaż

1. Wybierz maszynę ze swojej farmy  
2. Maszyna **opuszcza farmę** do sprzedaży lub anulowania  
3. Ustaw cenę w **sugerowanym zakresie**  

### Sugerowana cena (serwer)

```
base = catalog_price × (0.55 + condition×0.25) + min(earned×0.08, catalog×0.35)
minimum = 0.5 × suggested
maximum = 2.5 × suggested
```

`condition` odzwierciedla zużycie/stan sprzętu.

## Kup ofertę

- Płacisz MCM sprzedającemu (serwer)  
- Maszyna trafia na Twoją farmę (wymaga miejsca)  
- Zapis w historii (zakup/sprzedaż)  

## Sprzedaż systemowa (wykup)

Sprzedaj bezpośrednio protokołowi bez czekania na kupca:

| Parametr | Wartość |
|----------|---------|
| Bazowy rabat | 30% od obliczonej wartości |
| Limit katalogowy | 85% ceny katalogowej |
| Cooldown | 24 h po zakupie/fuzji przed odsprzedażą |

## Anuluj ofertę

Odzyskaj maszynę na farmie bez dodatkowego kosztu.

## Transfer bezpośredni

`transferAsic` — wyślij do innego UID/nicku z prowizją **10%** ceny katalogowej.

## Opłaty za wystawienie

Przy wystawieniu może obowiązywać prowizja **fee %** ceny katalogowej (patrz UI przy wystawianiu).

## Wskazówki

1. Porównaj **ROI** i tier przed kupnem używanego  
2. Wystawienie po ewolucji może uchwycić premię tieru  
3. Sprawdź **cooldown** przed flipowaniem do systemu  
4. Historia pomaga audytować przepływy  

---

Dalej: [Program poleceń](programa-de-referidos.md)
