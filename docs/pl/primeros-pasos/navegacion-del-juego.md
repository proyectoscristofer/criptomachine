# Nawigacja i interfejs gry

![Cripto Machine main UI](https://criptomachine.com/docs/gitbook/ui/tab-farm.png)


Główny widok gry: pasek zakładek, HUD salda i aktywny panel.

## Główne zakładki

| Zakładka | Funkcja | Zrzut ekranu |
|----------|---------|--------------|
| **Farma** | Maszyny, energia, odbiór, naprawa, Meta Bot, wizyty | ![Farm](https://criptomachine.com/docs/gitbook/ui/tab-farm.png) |
| **Sklep** | Kupno maszyn i pudełek niespodzianki | ![Shop](https://criptomachine.com/docs/gitbook/ui/tab-shop.png) |
| **Fuzja** | Ewolucja dwóch jednostek + fragmenty | ![Fusion](https://criptomachine.com/docs/gitbook/ui/tab-fusion.png) |
| **Marketplace** | Wystawianie, kupno, sprzedaż ASIC | ![Marketplace](https://criptomachine.com/docs/gitbook/ui/tab-marketplace.png) |
| **Bank** | Saldo, wpłaty, wypłaty, polecenia, historia | ![Bank](https://criptomachine.com/docs/gitbook/ui/tab-bank.png) |

{% hint style="info" %}
Na **mobile** te same zakładki są na dolnym pasku. Na **tablecie/desktopie** — poziomo pod nagłówkiem.
{% endhint %}

## Górny pasek (Farma)

- **COLUMNS** — układ siatki  
- **Claim** — odbiór skumulowanego MCM  
- **Pay energy** — przedpłata na 24 h  
- **Meta Bot** — włącz/wyłącz automatyzację  

![Farm action bar](https://criptomachine.com/docs/gitbook/ui/tab-farm.png)


Szybkie akcje farmy: odbiór, energia i kolumny siatki.

## Panel profilu

Z awatara masz dostęp do:

- Nicku i podsumowania salda  
- **Programu poleceń** (link, punkty, odbiór Spark)  
- Ustawień (audio, język, grafika)  
- Wylogowania  

## Ustawienia

### Audio
Głośność główna + kanały: muzyka tła, gra, alerty.

### Język
ES / EN / PL / RU / ZH.

### Grafika
- **Karty farmy:** normalne lub kompaktowe (−30% rozmiaru)

## Tryby urządzenia

| Tryb | Doświadczenie |
|------|---------------|
| Tablet | Pełny UI, szeroka siatka |
| Smartphone | Skalowany UI (72%), mniejsze napisy |

## Wskaźniki karty maszyny

| Element | Znaczenie |
|---------|-----------|
| Zielona LED | Aktywna i wydobywa |
| Migająca czerwona LED | Offline lub konserwacja |
| Paski trwałości | Zużycie; poniżej 5 → konserwacja |
| Nakładka prod./energia | Statystyki bieżącego tieru |
| Skumulowany hash | MCM do odbioru |

## Skróty akcji na maszynę

- **Details** — modal ze statystykami  
- **Repair** — w konserwacji  
- **Resume** — po zamieci lub offline z energią  
- **Sell / Transfer** — marketplace lub system  

---

Dalej: [Zarządzanie farmą](../granja/gestion-de-la-granja.md)
