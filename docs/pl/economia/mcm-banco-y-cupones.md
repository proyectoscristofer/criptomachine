# MCM, bank i kupony energii

## Czym jest MCM?

**MCM** (Meta Crypto Machine) to natywna waluta gry.

| Właściwość | Wartość |
|------------|---------|
| Kurs wpłat/wypłat | **1 MCM = 1 USD** |
| Główne zastosowania | Kupno maszyn, energia, pudełka, sloty, marketplace |
| Pochodzenie | Produkcja wydobywcza (odbiór hash) |

## Zakładka Bank

![Bank tab](https://criptomachine.com/docs/gitbook/ui/tab-bank.png)


Saldo MCM, kupony, wpłaty, wypłaty i ujednolicona historia.

### Saldo
Pokazuje dostępne MCM. Wszystkie operacje przez Cloud Functions.

### Kupony energii
- **1 kupon = 1 MCM** rabatu przy opłacie energii  
- Zużywane **przed** saldem  
- Meta Bot też używa kuponów najpierw  

### Źródła kuponów

| Zdarzenie | Kupony dla polecającego |
|-----------|-------------------------|
| Polecony kupuje 1. maszynę | **+3** |
| Polecony kończy 1. wpłatę krypto | **+2** |

### Historia transakcji
Ujednolicony panel z filtrami:

- Wypłaty  
- Wpłaty  
- Zakupy na marketplace  
- Sprzedaże na marketplace  

## Operacje banku

| Akcja | Opis |
|-------|------|
| Wpłata krypto | NOWPayments → MCM uznane |
| Wypłata | MCM → portfel krypto (prowizja 10%) |
| Kopiuj link polecający | `?ref=nickname` |
| Odbierz Spark | 4 punkty polecenia → darmowy Spark-V1 |

## Tryb development

W dev może być przycisk testowego doładowania MCM (niedostępny w produkcji).

---

Dalej: [Wpłaty i wypłaty](depositos-y-retiros.md)
