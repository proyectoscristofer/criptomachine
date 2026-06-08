# Konto, rejestracja i instalacja

![Cripto Machine PWA](https://criptomachine.com/docs/gitbook/app-icon.png)


Zainstaluj **Cripto Machine** na mobile jako PWA w stylu natywnej aplikacji.

## Utwórz konto

1. Otwórz **https://criptomachine.com**
2. Wybierz język (pierwsza wizyta)
3. Wybierz tryb urządzenia: **tablet** (pełny interfejs) lub **smartphone** (kompaktowy)
4. Zaloguj się **e-mailem** (Firebase Auth) lub lokalnie w trybie deweloperskim
5. Uzupełnij **nick** (3–16 znaków: litery, cyfry, podkreślenie)

Twój nick jest publiczny: inni gracze mogą odwiedzić Twoją farmę i użyć go jako kodu polecającego.

## Instalacja PWA (mobile)

W produkcji gra mobilna musi być zainstalowana jako **PWA** (Progressive Web App):

| Krok | Działanie |
|------|-----------|
| 1 | Otwórz criptomachine.com w Chrome/Safari |
| 2 | Stuknij «Dodaj do ekranu głównego» / «Zainstaluj aplikację» |
| 3 | Uruchom grę z zainstalowanej ikony |

**Orientacja:** manifest jest ustawiony na **landscape** (poziomo) na mobile.

### Wyjątki

- **Desktop:** gra dozwolona bez PWA (oprócz `VITE_MOBILE_ONLY`)
- **Development:** obejście bramki PWA zmiennymi środowiskowymi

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
