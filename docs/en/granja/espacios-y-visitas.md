# Farm slots and visits

## Farm slots

Each machine occupies **1 slot**. Without free space you cannot:

- Buy from the shop  
- Receive referral reward (Spark)  
- Buy on the marketplace  
- Receive transfers  

### Base capacity

| Concept | Value |
|---------|-------|
| Initial slots | **4** |
| Additional purchase | Callable `purchaseFarmSlot` |

### Price of the next slot

```
price = 10 × 2^(extra_slots_already_purchased) MCM
```

Examples:

| Extra slot # | Price MCM |
|--------------|-----------|
| 1st | 10 |
| 2nd | 20 |
| 3rd | 40 |
| 4th | 80 |
| 5th | 160 |

## Visit farms (nickname)

**Visit farm** feature on the Farm tab:

### What you can see (public)
- Player nickname  
- Machines: type, tier, state, durability, production, energy  
- Used slot capacity  
- Meta Bot active/inactive  
- Production and energy totals  

### What is NOT exposed
- Email, UID, MCM balance  
- Coupons, fragments, withdrawals  
- Blocked accounts (generic response)  

### Search
- Case-insensitive by nickname  
- Rate limit: ~30 searches/minute  

## Player-to-player transfer

You can transfer an ASIC to another user (callable `transferAsic`):

- Commission: **10%** of catalog price  
- Requires free space at destination  

---

Next: [Series and generation catalog](../maquinas/catalogo-de-series.md)
