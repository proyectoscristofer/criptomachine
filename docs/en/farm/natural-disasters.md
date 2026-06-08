# Natural disasters

> **Status:** Full logic in client/dev. Global production scheduler may not be active yet.

## Blizzard

| Effect | Detail |
|--------|--------|
| Freeze | Active machines → offline, `disasterPaused` |
| Re-freeze | Every **8 hours** |
| Energy | Cost × **2** |
| Recovery | **Resume mining** after paying energy |

## Electrical storm

Production **−50%** (`STORM_PRODUCTION_MULTIPLIER = 0.5`).

## Sandstorm

On activate: durability → **20%** max. Every **3h** forces **maintenance** on mining units.

## Tornado

Instant **−30%** durability on active/maintenance units.

## Comparison

| Disaster | Production | Energy | Durability |
|----------|------------|--------|------------|
| Blizzard | Paused | ×2 | — |
| Storm | −50% | Normal | — |
| Sandstorm | Normal | Normal | 20% + repair 3h |
| Tornado | Normal | Normal | −30% instant |

---

Next: [Farm slots and visits](slots-and-visits.md)
