# Zarządzanie farmą

![Farm tab](https://criptomachine.com/docs/gitbook/ui/tab-farm.png)


**Farma** z aktywnymi ASIC, wolnymi slotami i paskiem akcji (odbiór / energia).

**Farma** to operacyjne centrum Cripto Machine. Tu odbywa się dzienny cykl wydobycia.

## Stany maszyn

| Stan | Opis | Typowa akcja |
|------|------|--------------|
| **active** | Wydobywa; energia opłacona z góry | Odbierz MCM |
| **offline** | Brak przedpłaconej energii | Opłać energię |
| **maintenance** | Krytyczna trwałość (< 5) | Napraw |
| **broken** | Poważna awaria | Napraw (koszt = 1 dzień produkcji) |

## Cykl nagród (24 h)

- **Hash / MCM** kumuluje się na każdej aktywnej maszynie  
- Naciśnij **Claim**, aby przenieść na saldo  
- Każdy odbiór zużywa **trwałość** (~14,29 pkt; cykl naprawy = 7 dni)

## Cykl energii (24 h)

- Każda opłata energii pokrywa **24 godziny** na wybraną maszynę  
- Bez energii → maszyna przechodzi w **offline** i przestaje produkować  
- Możesz zaznaczyć wiele maszyn i opłacić zbiorczo  

## Zaznaczanie wielokrotne

Na zakładce Farma możesz oznaczyć wiele ASIC do:

- Wspólnej opłaty energii  
- Zbiorczego odbioru  
- Operacji masowych  

## Meta Bot

Gdy Meta Bot jest aktywny, serwer może automatyzować (patrz rozdział Meta Bot):

1. Wznowienie sprzętu zamrożonego przez katastrofę  
2. Naprawę w konserwacji  
3. Opłatę energii (najpierw kupony)  
4. Odbiór nagród  
5. Pobranie prowizji usługi (5% aktywnej produkcji)

## Odwiedzanie innych farm

Panel **Visit farm** na zakładce Farma:

- Wpisz **nick** gracza  
- Zobacz jego farmę **tylko do odczytu** (maszyny, statystyki, Meta Bot)  
- Saldo, e-mail i dane prywatne nie są widoczne  

## Pojemność slotów

- **4 początkowe sloty**  
- Dodatkowe sloty do kupienia (cena wykładnicza: 10 × 2^n MCM)  
- Bez wolnego miejsca nie kupisz ani nie otrzymasz maszyn  

---

Dalej: [Energia, naprawa i trwałość](energia-reparacion-y-durabilidad.md)
