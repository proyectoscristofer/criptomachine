# Energy, repair and durability

## Energy

- Daily cost per machine scales with tier  
- **Coupons** applied first (1 coupon = 1 MCM discount)  
- **Blizzard:** energy × **2** while active  

## Repair

| Concept | Value |
|---------|-------|
| Cost | **1 day production** of current tier |
| Side effect | −5% net profit penalty; −5% max durability |

## Durability

| Parameter | Value |
|-----------|-------|
| Max initial | 100 |
| Wear per claim | ~100/7 |
| Maintenance threshold | < 5 |

## Entry tier net profit

```
net_daily ≈ purchase_price / 35 days
```

Constants: `ENTRY_TIER_PAYBACK_DAYS = 35`, `REPAIR_CYCLE_DAYS = 7`.

---

Next: [Natural disasters](natural-disasters.md)
