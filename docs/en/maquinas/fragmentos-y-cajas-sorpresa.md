# Fragments and surprise boxes

<figure><img src="https://criptomachine.com/docs/gitbook/box/spark-box.png" alt="SPARK box" width="320"><figcaption>**SPARK surprise box** — 3 random fragments per open.</figcaption></figure>

## Evolution fragments

<p align="center">
<img src="https://criptomachine.com/docs/gitbook/fragments/spark.png" width="64" alt="Spark fragment">
<img src="https://criptomachine.com/docs/gitbook/fragments/andromeda.png" width="64" alt="Andromeda fragment">
<img src="https://criptomachine.com/docs/gitbook/fragments/nebula.png" width="64" alt="Nebula fragment">
<img src="https://criptomachine.com/docs/gitbook/fragments/titangrid.png" width="64" alt="Titan-Grid fragment">
<img src="https://criptomachine.com/docs/gitbook/fragments/voidrunner.png" width="64" alt="Void-Runner fragment">
<img src="https://criptomachine.com/docs/gitbook/fragments/genesisprime.png" width="64" alt="Genesis-Prime fragment">
</p>

Each series has **5 types** of fragment (steps 1–5):

```
{series}-evo-{1|2|3|4|5}
```

Examples: `spark-evo-1`, `andromeda-evo-3`, `genesisprime-evo-5`

### Usage
- **10 fragments** of the correct step to fuse to the next tier  
- Stored in your profile (`user.fragments`)  

## Surprise boxes

Purchase in **Shop → Surprise boxes**. Each box drops **3 random fragments** from its series.

### Catalog

| Box | Price MCM | Weights evo 1→5 |
|-----|-----------|-----------------|
| SPARK Box | 1 | 40, 28, 18, 10, 4 |
| ANDROMEDA Box | 1.5 | 38, 28, 18, 11, 5 |
| NEBULA Box | 2.5 | 35, 27, 20, 12, 6 |
| TITAN-GRID Box | 4 | 34, 26, 21, 13, 6 |
| VOID-RUNNER Box | 6 | 32, 25, 22, 14, 7 |
| GENESIS-PRIME Box | 9 | 30, 24, 23, 15, 8 |

Higher weight = **more common** fragment. Evo-5 is the rarest.

### Bulk purchase

Allowed quantities: **1, 3, 5, 10** boxes per transaction.

### Flow
1. Choose series and quantity  
2. MCM is deducted  
3. Modal shows the 3×N fragments obtained  
4. Inventory updated on server  

## Probability (concept)

For SPARK evo-1: `40 / (40+28+18+10+4) ≈ 40%` per fragment slot.

Each roll is independent; opening 10 boxes ≠ guaranteed evo-5.

## Callable

`buySurpriseBox` — rate limit ~30/min.

## Tips

1. Buy boxes for the **series you are evolving**  
2. Accumulate **≥10** before fusing  
3. Genesis is the most expensive box but feeds the final series  
4. Bulk ×10 for shop events or inventory rebalancing  

---

Next: [MCM, bank, and energy coupons](../economia/mcm-banco-y-cupones.md)
