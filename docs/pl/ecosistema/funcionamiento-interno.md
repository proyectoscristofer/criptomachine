# Wewnętrzne działanie systemu

Cripto Machine to **symulator farmy ASIC** z ekonomią walidowaną na serwerze. Za interfejsem gry stoi **wtórny projekt realnego kopania krypto**, który wspiera ekosystem MCM: skarbiec, infrastruktura, pool i powrót płynności do gry.

Ten rozdział wyjaśnia **jak działa ten wewnętrzny silnik** i rolę partnerów operacyjnych.

---

## Przegląd: cykl produkcji

![Cykl produkcji MCM](https://criptomachine.com/docs/gitbook/ecosistema/ciclo-produccion.png)

Model opiera się na **cyklu obiegowym** zapewniającym trwałość gry:

| Faza | Co się dzieje | W grze |
|------|---------------|--------|
| **1. Skarbiec gry** | Depozyty i aktywność ekonomiczna zasilają rezerwę MCM | Bank, depozyty krypto, saldo MCM |
| **2. Zakup sprzętu** | Część środków idzie na realną moc kopania (sprzęt + hosting) | Maszyny i produkcja |
| **3. Operacja kopania** | Hashrate pracuje w poolu i generuje kryptoaktywa | Produkcja MCM, nagrody, energia |
| **4. Wstrzyknięcie płynności** | Zysk wraca do skarbca gry | Wypłaty, nagrody, stabilność puli MCM |

```
Gracze → Skarbiec MCM → Sprzęt + hosting → Pool 2Miners → Krypto → Uzupełnienie MCM → Gracze
```

Diagram tego cyklu widać też na **ekranach ładowania** po wyborze serwera.

---

## Wtórny projekt kopania

![Warstwy ekosystemu](https://criptomachine.com/docs/gitbook/ecosistema/capas-ecosistema.png)

Gra **nie jest odizolowaną aplikacją**: współistnieje z operacją kopania krypto jako **projekt wtórny** ekosystemu Cripto Machine.

- **Cel:** powiązanie realnego kopania z fikcyjną ekonomią protokołu MCM.
- **Zakres:** infrastruktura fizyczna, pool, konwersja zysku do skarbca gry.
- **Podział:** UI gry (farma, ASIC, fuzja) to warstwa doświadczenia; backend ekonomiczny i kopanie to warstwa trwałości.

---

## Partnerzy operacyjni

![Partnerzy: 2Miners, BitRiver i UltraMining](https://criptomachine.com/docs/gitbook/ecosistema/socios-operativos.png)

### 2Miners (pool kopania)

| Pole | Szczegół |
|------|----------|
| **Rola** | Pool, do którego kierowany jest hashrate projektu |
| **Funkcja** | Nagrody za bloki, statystyki poolu, stabilność |
| **W cyklu** | Faza 3 — **realna operacja kopania** |

Hashrate projektu jest kopany przez **pool 2Miners**, co umożliwia monitorowanie produkcji i przepływu ekonomicznego.

---

### BitRiver (hosting i infrastruktura)

| Pole | Szczegół |
|------|----------|
| **Rola** | Dostawca **hostingu i infrastruktury** dla koparek |
| **Funkcja** | Energia, chłodzenie, lokalizacja w centrach danych |
| **W cyklu** | Faza 2 — **zakup i eksploatacja sprzętu** |

Środki ze skarbca mogą być przeznaczone na **moc hostowaną w BitRiver**: podłączone urządzenia, energia i utrzymanie.

---

### UltraMining (mniejsza współpraca)

| Pole | Szczegół |
|------|----------|
| **Rola** | **Uzupełniająca współpraca** w stacku kopania |
| **Funkcja** | Wsparcie operacyjne, know-how lub zasoby według umów |
| **W cyklu** | Wsparcie poprzeczne (konsulting, optymalizacja) |

Udział **UltraMining** jest **mniejszy** niż 2Miners i BitRiver, ale dodaje elastyczność projektowi wtórnemu.

---

## Co widzi gracz vs. backend

![Warstwa gracza vs warstwa wewnętrzna](https://criptomachine.com/docs/gitbook/ecosistema/jugador-vs-backend.png)

| Gracz widzi | System wewnętrzny |
|-------------|-------------------|
| Zakup ASIC w sklepie | Odjęcie MCM na serwerze |
| Produkcja i odbiór nagród | Reguły ekonomii protokołu |
| Depozyt TRX / USDT / BTC | Wpływ do skarbca przez NOWPayments |
| Wypłata MCM | Wypłata z audytowanych rezerw |
| Ekran ładowania «Cykl produkcji» | Rzeczywisty przepływ: skarbiec → sprzęt → pool → uzupełnienie |

Gra **nie pokazuje** paneli poolu ani faktur hostingu — to warstwa operacyjna. Gracz operuje na **MCM**, energii, maszynach i marketplace; most do realnego kopania to skarbiec.

---

## Trwałość i przejrzystość

- Ekonomia gry jest **centralizowana na serwerze** (Firestore + Cloud Functions).
- Depozyty i wypłaty przez **NOWPayments** z webhookami i logami audytu.
- Cykl skarbiec → sprzęt → pool → uzupełnienie ma zapewnić **płynność MCM** opartą na operacjach, nie tylko inflacji w grze.

Dokładny hashrate, alokacja funduszy i harmonogram uzupełnień mogą się zmieniać w zależności od fazy projektu i rynku krypto.

---

## FAQ

**Czy kopę bezpośrednio telefonem?**  
Nie. Twoja farma jest symulacją; realne kopanie jest agregowane na poziomie **projektu wtórnego** (pool + hosting).

**Czy mogę wybrać pool lub hosting?**  
Nie z poziomu gry. Operacje zarządza zespół Cripto Machine z wymienionymi partnerami.

**Czy MCM to moneta on-chain?**  
MCM to **waluta w grze**, audytowana na serwerze. Jej wartość w ekosystemie wiąże się ze skarbcem protokołu, a nie domyślnie z publicznym tokenem.

---

Poprzedni: [Sponsorzy i partnerzy](patrocinadores-y-alianzas.md) · Następny: [FAQ](../faq/preguntas-frecuentes.md)
