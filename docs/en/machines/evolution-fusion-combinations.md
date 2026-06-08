# Evolution, fusion and combinations

## Requirements

1. **2 active machines same tier** (same series)  
2. Sufficient **MCM** (fusion cost = **50%** of new tier daily production)  
3. **10 fragments** of matching step (client/dev; server consumption may be pending)  
4. Result uses 1 slot (2 consumed, 1 created)

## Production formula

```
new_production = 1.05 × (2 × previous) = 2.1 × previous
```

Energy scales equally. Repair = 1 day new tier production.

## Invalid combinations

Different tiers, different series, single machine, offline/broken units, max tier V5.

## Fragment IDs

`{line}-evo-{1..5}` — e.g. `spark-evo-1`, `genesisprime-evo-5`

---

Next: [Fragments and surprise boxes](fragments-and-surprise-boxes.md)
