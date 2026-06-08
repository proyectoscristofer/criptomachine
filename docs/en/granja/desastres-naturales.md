# Natural disasters

**Natural disasters** are events that alter your farm's conditions. They are part of the MCM protocol's operational risk lore.

> **Current status:** Full logic is implemented in client/development mode. In **production** the global scheduler may not be active yet. The effects described are those defined in the game code.

## Disaster types

### Blizzard

| Effect | Detail |
|--------|--------|
| Freeze | **Active** machines go offline with `disasterPaused` flag |
| Re-freeze | Every **8 hours** re-freezes active machines |
| Energy | Cost × **2** (`BLIZZARD_ENERGY_MULTIPLIER`) |
| Recovery | **Resume mining** after paying energy |

### Electrical storm (Storm)

| Effect | Detail |
|--------|--------|
| Production | **−50%** (`STORM_PRODUCTION_MULTIPLIER = 0.5`) |
| Durability | No direct change |

### Sandstorm

| Effect on activation | Durability → **20%** of maximum (powered equipment) |
| Periodic effect | Every **3 h** forces **maintenance** on mining equipment |
| Recovery | Repair repeatedly |

### Tornado

| Effect | Detail |
|--------|--------|
| Instant | **−30%** durability on active/maintenance equipment |
| Consequence | May force maintenance if durability < 5 |

## Comparison table

| Disaster | Production | Energy | Durability | Frequency |
|----------|------------|--------|------------|-----------|
| Blizzard | Pause (offline) | ×2 | — | Re-freeze 8 h |
| Storm | −50% | Normal | — | Continuous |
| Sandstorm | Normal | Normal | 20% + repair 3 h | Periodic |
| Tornado | Normal | Normal | −30% instant | Once |

## How to protect your farm

1. **Coupon reserve** for blizzards (double energy)  
2. **Repair promptly** after sandstorm or tornado  
3. **Meta Bot** can resume and repair in your absence  
4. **Do not ignore** machines in `disasterPaused`: they require manual or bot resumption  

## Disable (development mode)

In dev environment there may be an option to disable the active disaster for testing.

---

Next: [Farm slots and visits](espacios-y-visitas.md)
