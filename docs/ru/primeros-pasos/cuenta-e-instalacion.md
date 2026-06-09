# Аккаунт, регистрация и установка

![Cripto Machine PWA](https://criptomachine.com/docs/gitbook/app-icon.png)

Установите **Cripto Machine** на мобильном как PWA в стиле нативного приложения.

## Создание аккаунта

1. Откройте **https://criptomachine.com**
2. Выберите язык (первый визит)
3. Выберите режим устройства: **планшет** (полный интерфейс) или **смартфон** (компактный)
5. Укажите **ник** (3–16 символов: буквы, цифры, подчёркивание)

Ник публичный: другие игроки могут посетить вашу ферму и использовать его как реферальный код.

## Установка на мобильном (PWA)

**Cripto Machine нет в App Store и Google Play.** На телефоне установите игру как **PWA**: иконка на главном экране открывает игру на весь экран, как нативное приложение.

{% hint style="warning" %}
**Важно:** используйте **Chrome** на Android и **Safari** на iPhone/iPad. Встроенные браузеры (Instagram, Telegram…) могут не предложить установку.
{% endhint %}

**Ориентация:** мобильная версия рассчитана на **горизонтальный (landscape)** режим.

---

### Android (Chrome)

#### Шаг 1 — Откройте игру в Chrome

1. Откройте **Google Chrome** на Android.
2. Перейдите на **https://criptomachine.com**
3. Дождитесь экрана входа.

![Android шаг 1](https://criptomachine.com/docs/gitbook/install/android-01-open.png)

#### Шаг 2 — Меню браузера

1. Нажмите **три точки (⋮)** справа вверху.
2. Выберите **«Установить приложение»** или **«Добавить на главный экран»**.

![Android шаг 2](https://criptomachine.com/docs/gitbook/install/android-02-menu.png)

#### Шаг 3 — Подтвердите установку

1. Нажмите **Установить приложение**.
2. В диалоге нажмите **Установить**.

![Android шаг 3](https://criptomachine.com/docs/gitbook/install/android-03-confirm.png)

#### Шаг 4 — Запуск с иконки

1. Перейдите на **главный экран**.
2. Найдите иконку **Cripto Machine** (⛏️).
3. Запускайте игру **с иконки**, а не из старой вкладки Chrome.

![Android шаг 4](https://criptomachine.com/docs/gitbook/install/android-04-home.png)

---

### iPhone / iPad (Safari)

#### Шаг 1 — Откройте в Safari

1. Откройте **Safari** (не Chrome).
2. Перейдите на **https://criptomachine.com**.

![iOS шаг 1](https://criptomachine.com/docs/gitbook/install/ios-01-open.png)

#### Шаг 2 — Поделиться

1. Нажмите **Поделиться** (квадрат со стрелкой вверх) на **нижней панели** Safari.

![iOS шаг 2](https://criptomachine.com/docs/gitbook/install/ios-02-share.png)

#### Шаг 3 — На экран «Домой»

1. Прокрутите список действий.
2. Нажмите **«На экран "Домой"»** (➕).

![iOS шаг 3](https://criptomachine.com/docs/gitbook/install/ios-03-add-home.png)

#### Шаг 4 — Подтвердите

1. Проверьте имя **Cripto Machine**.
2. Нажмите **Добавить** справа вверху.

![iOS шаг 4](https://criptomachine.com/docs/gitbook/install/ios-04-confirm.png)

#### Шаг 5 — Запуск с иконки

1. Вернитесь на **главный экран**.
2. Нажмите иконку **Cripto Machine**.

![iOS шаг 5](https://criptomachine.com/docs/gitbook/install/ios-05-home.png)

{% hint style="success" %}
**Готово:** всегда запускайте игру с иконки на главном экране.
{% endhint %}

### Частые проблемы

| Проблема | Решение |
|----------|---------|
| Нет «Установить» | Chrome (Android) или Safari (iOS). Закройте встроенные браузеры. |
| Иконка не работает | Удалите ярлык и установите заново с criptomachine.com. |
| Обрезанный портрет | Поверните телефон **горизонтально**. |

### Исключения (development)

- **Локальная среда:** обход PWA-гейта через переменные окружения.

## Реферальный код при регистрации

При входе через `?ref=NICK`, при покупке **первой машины** реферер получает:

- **+1 реферальный балл**
- **+3 купона энергии**

Ник реферера проверяется на сервере; нельзя пригласить самого себя.

## Профиль и аккаунт

| Поле | Описание |
|------|----------|
| Ник | Уникальный публичный ID |
| Баланс MCM | Основная валюта |
| Купоны | Скидка 1:1 на стоимость энергии |
| Реферальные баллы | Накапливаются; 4 балла = бесплатный Spark |
| Слоты фермы | 4 базовых + покупаемые |

## Первый туториал

После регистрации игра проводит по разделам:

1. **Банк** — баланс и экономика  
2. **Магазин** — первая покупка  
3. **Ферма** — энергия и сбор  
4. **Слияние** — эволюция  
5. **Marketplace** — покупка и продажа  

### Превью вкладок

| Раздел | Скриншот |
|--------|----------|
| Банк | ![Bank tab](https://criptomachine.com/docs/gitbook/ui/tab-bank.png) |
| Магазин | ![Shop tab](https://criptomachine.com/docs/gitbook/ui/tab-shop.png) |
| Ферма | ![Farm tab](https://criptomachine.com/docs/gitbook/ui/tab-farm.png) |
| Слияние | ![Fusion tab](https://criptomachine.com/docs/gitbook/ui/tab-fusion.png) |
| Marketplace | ![Marketplace tab](https://criptomachine.com/docs/gitbook/ui/tab-marketplace.png) |

{% hint style="success" %}
**Совет:** начните в **Магазине** с **Spark-V1** (18 MCM), затем **Ферма** → **Оплатить энергию** → **Забрать**.
{% endhint %}

---

Далее: [Навигация и интерфейс](navegacion-del-juego.md)
