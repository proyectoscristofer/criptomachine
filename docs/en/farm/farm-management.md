# Farm management

## Machine states

| State | Description | Typical action |
|-------|-------------|----------------|
| **active** | Mining; energy prepaid | Claim MCM |
| **offline** | No prepaid energy | Pay energy |
| **maintenance** | Low durability (< 5) | Repair |
| **broken** | Severe failure | Repair (cost = 1 day production) |

## Reward cycle (24h)

Hash/MCM accumulates on active machines. **Claim** transfers it to balance. Each claim wears durability (~14.29 points; 7-day repair cycle reference).

## Energy cycle (24h)

Each payment covers **24 hours** per selected machine. No energy → **offline**, no production.

## Visit other farms

Enter **nickname** in Visit farm panel — read-only view (machines, Meta Bot). No balance or private data exposed.

## Farm slots

**4** base slots; extra slots purchasable (10 × 2^n MCM). Need free slot to buy or receive machines.

---

Next: [Energy, repair and durability](energy-repair-durability.md)
