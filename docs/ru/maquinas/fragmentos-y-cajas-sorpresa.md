# Фрагменты и сюрприз-боксы

![SPARK box](https://criptomachine.com/docs/gitbook/box/spark-box.png)


**Сюрприз-бокс SPARK** — 3 случайных фрагмента за открытие.

## Фрагменты эволюции

![Spark fragment](https://criptomachine.com/docs/gitbook/fragments/spark.png)
![Andromeda fragment](https://criptomachine.com/docs/gitbook/fragments/andromeda.png)
![Nebula fragment](https://criptomachine.com/docs/gitbook/fragments/nebula.png)
![Titan-Grid fragment](https://criptomachine.com/docs/gitbook/fragments/titangrid.png)
![Void-Runner fragment](https://criptomachine.com/docs/gitbook/fragments/voidrunner.png)
![Genesis-Prime fragment](https://criptomachine.com/docs/gitbook/fragments/genesisprime.png)

У каждой серии **5 типов** фрагментов (шаги 1–5):

```
{series}-evo-{1|2|3|4|5}
```

Примеры: `spark-evo-1`, `andromeda-evo-3`, `genesisprime-evo-5`

### Использование
- **10 фрагментов** нужного шага для слияния на следующий тир  
- Хранятся в профиле (`user.fragments`)  

## Сюрприз-боксы

Покупка в **Магазин → Сюрприз-боксы**. Каждый бокс даёт **3 случайных фрагмента** своей серии.

### Каталог

| Бокс | Цена MCM | Веса evo 1→5 |
|------|----------|--------------|
| SPARK Box | 1 | 40, 28, 18, 10, 4 |
| ANDROMEDA Box | 1.5 | 38, 28, 18, 11, 5 |
| NEBULA Box | 2.5 | 35, 27, 20, 12, 6 |
| TITAN-GRID Box | 4 | 34, 26, 21, 13, 6 |
| VOID-RUNNER Box | 6 | 32, 25, 22, 14, 7 |
| GENESIS-PRIME Box | 9 | 30, 24, 23, 15, 8 |

Больший вес = **более частый** фрагмент. Evo-5 — самый редкий.

### Оптовая покупка

Допустимые количества: **1, 3, 5, 10** боксов за транзакцию.

### Процесс
1. Выберите серию и количество  
2. Списывается MCM  
3. Модал показывает 3×N полученных фрагментов  
4. Инвентарь обновляется на сервере  

## Вероятность (концепция)

Для SPARK evo-1: `40 / (40+28+18+10+4) ≈ 40%` на слот фрагмента.

Каждый roll независим; 10 боксов ≠ гарантированный evo-5.

## Callable

`buySurpriseBox` — лимит ~30/мин.

## Советы

1. Покупайте боксы **серии, которую эволюционируете**  
2. Накапливайте **≥10** перед слиянием  
3. Genesis — самый дорогой бокс, но питает финальную серию  
4. Опт ×10 на ивенты магазина или ребаланс инвентаря  

---

Далее: [MCM, банк и купоны энергии](../economia/mcm-banco-y-cupones.md)
