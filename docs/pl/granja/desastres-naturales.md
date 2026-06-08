# Katastrofy naturalne

**Katastrofy naturalne** to zdarzenia zmieniające warunki na farmie. Są częścią lore ryzyka operacyjnego protokołu MCM.

> **Aktualny status:** Pełna logika działa w trybie klienta/development. W **produkcji** globalny harmonogram może jeszcze nie być aktywny. Opisane efekty to te zdefiniowane w kodzie gry.

## Typy katastrof

### Blizzard (zamieć)

| Efekt | Szczegół |
|-------|----------|
| Zamrożenie | Maszyny **aktywne** przechodzą offline z flagą `disasterPaused` |
| Ponowne zamrożenie | Co **8 godzin** ponownie zamraża aktywne maszyny |
| Energia | Koszt × **2** (`BLIZZARD_ENERGY_MULTIPLIER`) |
| Odzyskanie | **Resume mining** po opłaceniu energii |

### Burza elektryczna (Storm)

| Efekt | Szczegół |
|-------|----------|
| Produkcja | **−50%** (`STORM_PRODUCTION_MULTIPLIER = 0.5`) |
| Trwałość | Bez bezpośredniej zmiany |

### Burza piaskowa (Sandstorm)

| Efekt przy aktywacji | Trwałość → **20%** maksimum (zasilony sprzęt) |
| Efekt okresowy | Co **3 h** wymusza **konserwację** na wydobywającym sprzęcie |
| Odzyskanie | Wielokrotne naprawy |

### Tornado

| Efekt | Szczegół |
|-------|----------|
| Natychmiastowy | **−30%** trwałości na aktywnym/sprzęcie w konserwacji |
| Konsekwencja | Może wymusić konserwację, jeśli trwałość < 5 |

## Tabela porównawcza

| Katastrofa | Produkcja | Energia | Trwałość | Częstotliwość |
|------------|-----------|---------|----------|---------------|
| Blizzard | Pauza (offline) | ×2 | — | Ponowne zamrożenie 8 h |
| Storm | −50% | Normalna | — | Ciągła |
| Sandstorm | Normalna | Normalna | 20% + naprawa 3 h | Okresowa |
| Tornado | Normalna | Normalna | −30% natychmiast | Jednorazowo |

## Jak chronić farmę

1. **Rezerwa kuponów** na blizzard (podwójna energia)  
2. **Szybka naprawa** po burzy piaskowej lub tornadzie  
3. **Meta Bot** może wznawiać i naprawiać w Twojej nieobecności  
4. **Nie ignoruj** maszyn w `disasterPaused`: wymagają ręcznego lub botowego wznowienia  

## Wyłączenie (tryb development)

W środowisku dev może być opcja wyłączenia aktywnej katastrofy do testów.

---

Dalej: [Sloty farmy i wizyty](espacios-y-visitas.md)
