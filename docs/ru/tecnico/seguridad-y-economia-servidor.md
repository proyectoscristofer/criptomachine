# Безопасность и серверная экономика

## Модель доверия

Cripto Machine — игра с **серверным авторитетом**:

- Клиент **отображает** состояние  
- Cloud Functions **проверяют и записывают** изменения  
- Правила Firestore **блокируют** прямую запись экономики  

## Firebase App Check

- reCAPTCHA v3 в продакшене  
- `ENFORCE_APP_CHECK=true` в functions при активации  
- Снижает злоупотребления callable  

## Rate limiting

У каждого экономического действия лимит на окно (напр. `buyAsic` 30/мин, `getPublicFarmByNickname` 30/мин). Конфиг: `functions/src/security.ts`

## Только серверные действия

Включая, но не ограничиваясь:

`buyAsic`, `repairAsic`, `payEnergy`, `claimRewards`, `fuseMachines`, `buySurpriseBox`, маркетплейс, депозиты, выводы, Meta Bot, рефералы, admin.

## Целостность машин

Сервер проверяет характеристики ASIC по `MACHINE_CONFIGS` — не принимает произвольную добычу/энергию от клиента.

## Аудит

События в `economy_ledger` для ключевых действий (рефералы, admin recharge и т.д.).

## Admin

- Доступ по email/UID/конфигу Firestore  
- Функции: dashboard, детали пользователя, блокировка, пополнение MCM  
- Логи в `admin_logs`  

## Правила Firestore (кратко)

| Коллекция | Чтение | Запись клиента |
|-----------|--------|----------------|
| `users/{uid}` | Владелец | Ограниченные неэкономические поля |
| `users/.../asics` | Владелец | **Запрещено** |
| `user_transactions` | Владелец | **Запрещено** |
| `withdrawals` | Владелец | **Запрещено** |

## Блокировка пользователя

`setUserAccessBlocked` — блокирует экономические callable и может отключить Auth.

---

Далее: [Часто задаваемые вопросы](../faq/preguntas-frecuentes.md)
