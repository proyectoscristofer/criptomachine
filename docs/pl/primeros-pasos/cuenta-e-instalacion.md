# Konto, rejestracja i instalacja

![Cripto Machine PWA](https://criptomachine.com/docs/gitbook/app-icon.png)

Zainstaluj **Cripto Machine** na mobile jako PWA w stylu natywnej aplikacji.

## Utwórz konto

1. Otwórz **https://criptomachine.com**
2. Wybierz język (pierwsza wizyta)
3. Wybierz tryb urządzenia: **tablet** (pełny interfejs) lub **smartphone** (kompaktowy)
5. Uzupełnij **nick** (3–16 znaków: litery, cyfry, podkreślenie)

Twój nick jest publiczny: inni gracze mogą odwiedzić Twoją farmę i użyć go jako kodu polecającego.

## Instalacja na mobile (PWA)

Cripto Machine **nie ma w App Store ani Google Play**. Na telefonie instalujesz ją jako **PWA**: ikona na ekranie głównym otwiera grę na pełnym ekranie jak natywna aplikacja.

{% hint style="warning" %}
**Ważne:** używaj **Chrome** na Androidzie i **Safari** na iPhone/iPad. Inne przeglądarki (Instagram, Telegram…) mogą nie pokazać instalacji.
{% endhint %}

**Orientacja:** gra mobilna jest zoptymalizowana pod **landscape (poziomo)**.

---

### Android (Chrome)

#### Krok 1 — Otwórz grę w Chrome

1. Otwórz **Google Chrome** na Androidzie.
2. Wejdź na **https://criptomachine.com**
3. Poczekaj na ekran logowania.

![Android krok 1](https://criptomachine.com/docs/gitbook/install/android-01-open.png)

#### Krok 2 — Menu przeglądarki

1. Stuknij **trzy kropki (⋮)** u góry po prawej.
2. Wybierz **«Zainstaluj aplikację»** lub **«Dodaj do ekranu głównego»**.

![Android krok 2](https://criptomachine.com/docs/gitbook/install/android-02-menu.png)

#### Krok 3 — Potwierdź instalację

1. Stuknij **Zainstaluj aplikację**.
2. W oknie dialogowym stuknij **Zainstaluj**.

![Android krok 3](https://criptomachine.com/docs/gitbook/install/android-03-confirm.png)

#### Krok 4 — Uruchom z ikony

1. Przejdź na **ekran główny**.
2. Znajdź ikonę **Cripto Machine** (⛏️).
3. Otwieraj grę **z ikony**, nie ze starej karty Chrome.

![Android krok 4](https://criptomachine.com/docs/gitbook/install/android-04-home.png)

---

### iPhone / iPad (Safari)

#### Krok 1 — Otwórz w Safari

1. Otwórz **Safari** (nie Chrome).
2. Wejdź na **https://criptomachine.com**.

![iOS krok 1](https://criptomachine.com/docs/gitbook/install/ios-01-open.png)

#### Krok 2 — Udostępnij

1. Stuknij **Udostępnij** (kwadrat ze strzałką w górę) na **dolnym pasku** Safari.

![iOS krok 2](https://criptomachine.com/docs/gitbook/install/ios-02-share.png)

#### Krok 3 — Dodaj do ekranu głównego

1. Przewiń listę opcji.
2. Stuknij **«Dodaj do ekranu początkowego»** (➕).

![iOS krok 3](https://criptomachine.com/docs/gitbook/install/ios-03-add-home.png)

#### Krok 4 — Potwierdź

1. Sprawdź nazwę **Cripto Machine**.
2. Stuknij **Dodaj** u góry po prawej.

![iOS krok 4](https://criptomachine.com/docs/gitbook/install/ios-04-confirm.png)

#### Krok 5 — Uruchom z ikony

1. Wróć na **ekran główny**.
2. Stuknij ikonę **Cripto Machine**.

![iOS krok 5](https://criptomachine.com/docs/gitbook/install/ios-05-home.png)

{% hint style="success" %}
**Gotowe:** zawsze uruchamiaj grę z ikony na ekranie głównym.
{% endhint %}

### Typowe problemy

| Problem | Rozwiązanie |
|---------|-------------|
| Brak «Zainstaluj» | Chrome (Android) lub Safari (iOS). Zamknij przeglądarki w aplikacjach. |
| Ikona nie działa | Usuń skrót i zainstaluj ponownie z criptomachine.com. |
| Ucięty widok pionowy | Obróć telefon na **poziomo**. |

### Wyjątki (development)

- **Środowisko lokalne:** obejście bramki PWA przez zmienne środowiskowe.

## Kod polecający przy rejestracji

Jeśli wchodzisz przez `?ref=NICK`, przy zakupie **pierwszej maszyny** polecający otrzymuje:

- **+1 punkt polecenia**
- **+3 kupony energii**

Nick polecającego jest walidowany na serwerze; nie możesz polecić samego siebie.

## Profil i konto

| Pole | Opis |
|------|------|
| Nick | Unikalny publiczny identyfikator |
| Saldo MCM | Główna waluta |
| Kupony | Rabat 1:1 na koszt energii |
| Punkty poleceń | Kumulowane; 4 punkty = darmowy Spark |
| Sloty farmy | 4 bazowe + do kupienia |

## Pierwszy tutorial

Po rejestracji gra prowadzi przez obszary:

1. **Bank** — saldo i ekonomia  
2. **Sklep** — pierwszy zakup  
3. **Farma** — energia i odbiór  
4. **Fuzja** — ewolucja  
5. **Marketplace** — kupno i sprzedaż  

### Podgląd zakładek

| Obszar | Zrzut ekranu |
|--------|--------------|
| Bank | ![Bank tab](https://criptomachine.com/docs/gitbook/ui/tab-bank.png) |
| Sklep | ![Shop tab](https://criptomachine.com/docs/gitbook/ui/tab-shop.png) |
| Farma | ![Farm tab](https://criptomachine.com/docs/gitbook/ui/tab-farm.png) |
| Fuzja | ![Fusion tab](https://criptomachine.com/docs/gitbook/ui/tab-fusion.png) |
| Marketplace | ![Marketplace tab](https://criptomachine.com/docs/gitbook/ui/tab-marketplace.png) |

{% hint style="success" %}
**Wskazówka:** zacznij w **Sklepie** od **Spark-V1** (18 MCM), potem **Farma** → **Opłać energię** → **Odbierz**.
{% endhint %}

---

Dalej: [Nawigacja i interfejs gry](navegacion-del-juego.md)
