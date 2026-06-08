# Evolution, fusion, and combinations

## Fundamental rule

To evolve you need:

1. **2 active machines of the same tier** (same series and same V)  
2. Sufficient **MCM** (fusion cost)  
3. **10 fragments** for the corresponding step (validated on client; see server note)  
4. **Space:** the result occupies 1 slot (2 consumed, 1 created)

## Production formula

```
new_production = 1.05 × (2 × previous_production)
               = 2.1 × previous_production
```

**Energy** scales the same as production. **Repair** = 1 day of production of the new tier.

## Fusion cost in MCM

```
fusion_cost = 50% × new_tier_daily_production
```

Constant: `EVOLUTION_FUSE_COST_RATE = 0.5`

## Catalog price per tier

```
tier_n_price = base_price × 1.2^n
```

Constant: `EVOLUTION_COST_MULTIPLIER = 1.2`

## Combination map (examples)

### SPARK
```
V1 + V1 → V2
V2 + V2 → V3
V3 + V3 → V4
V4 + V4 → V5 (maximum)
```

### ANDROMEDA
```
V0 + V0 → V1
V1 + V1 → V2
…
V4 + V4 → V5
```

### All series
Same logic: `getEvolutionTarget(tier)` in series configuration.

## Required fragments

| Fusion target | Fragment ID |
|---------------|-------------|
| Spark V2 | `spark-evo-1` |
| Spark V3 | `spark-evo-2` |
| … | … |
| Genesis V5 | `genesisprime-evo-5` |

**Quantity:** 10 per fusion (`FRAGMENTS_REQUIRED_FOR_EVOLUTION`)

> **Server note:** `fuseMachines` in Cloud Functions validates balance and machines; **fragment consumption on the server** may be pending deployment. Client and dev mode do require it.

## Invalid combinations

| Attempt | Result |
|---------|--------|
| 2 different tiers | Rejected |
| 2 different series | Rejected |
| 1 machine only | Rejected |
| Offline/broken machine | Rejected (must be active) |
| Maximum tier (V5) | No further evolution |

## Strategy

1. **Buy 2× entry tier** → fuse early to jump production  
2. **Farm fragments** with boxes before high-tier fusions  
3. **Calculate fusion cost** vs buying another unit on the marketplace  
4. After fusing, **system sale cooldown:** 24 h before reselling to the system  

## Legacy → modern

| Legacy | Normalized fusion |
|--------|-------------------|
| AntMiner-Alpha | Andromeda-V0 |
| WhatsMiner-Beta | Nebula-V1 |

---

Next: [Fragments and surprise boxes](fragmentos-y-cajas-sorpresa.md)
