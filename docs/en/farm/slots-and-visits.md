# Farm slots and visits

## Slot pricing

| Extra slot # | Price MCM |
|--------------|-----------|
| 1st | 10 |
| 2nd | 20 |
| 3rd | 40 |
| 4th | 80 |
| 5th | 160 |

Formula: `10 × 2^(extra_slots_purchased)`

## Public farm visit

Callable `getPublicFarmByNickname` — rate limit ~30/min. Case-insensitive nickname search.

## Transfer

`transferAsic` — **10%** catalog fee; destination needs free slot.

---

Next: [Series catalog](../machines/series-catalog.md)
