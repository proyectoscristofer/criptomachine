# Energy, repair, and durability

## Energy

### Cost
Each machine has a **daily energy cost** based on its tier (scales with evolution). Entry series costs are adjusted to purchase price.

### Payment
- Covers **24 hours** of operation  
- **Coupons** are applied first (1 coupon = 1 MCM discount)  
- The remainder is deducted from MCM balance  

### Multipliers
- **Blizzard:** energy × **2** while the event lasts  
- Electrical storm: does not alter energy, only production  

## Repair

| Concept | Value |
|---------|-------|
| Cost | **1 day of production** of the current tier |
| When | Durability < 5 (maintenance) or broken state |
| Side effect | −5% accumulated net profit; −5% max durability |

### Dirty sprite
When **≤2 days** remain before repair is needed, the machine shows a **dirty** sprite (visual wear).

## Durability

| Parameter | Value |
|-----------|-------|
| Initial maximum | 100 |
| Wear per claim | ~100/7 per cycle |
| Repair cycle | 7 days (design reference) |
| Maintenance threshold | < 5 |

## Reactivate offline machine

If a machine is **offline** only due to lack of energy:

1. Pay energy → returns to **active**  
2. If frozen by **blizzard** (`disasterPaused`), use **Resume mining** after paying  

## Net profit formulas (entry tier)

```
daily_net ≈ purchase_price / 35 days
production = f(net, energy, repair)
repair = production (1 day)
```

Constants: `ENTRY_TIER_PAYBACK_DAYS = 35`, `REPAIR_CYCLE_DAYS = 7`.

## Operational tips

1. Pay energy **before** prepay expires  
2. Repair before durability drops sharply  
3. Use **coupons** on high-cost days (blizzard ×2)  
4. Meta Bot automates if you cannot log in every 24 h  

---

Next: [Natural disasters](desastres-naturales.md)
