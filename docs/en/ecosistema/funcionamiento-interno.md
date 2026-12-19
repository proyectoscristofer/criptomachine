# Internal system operation

Cripto Machine is an **ASIC farm simulator** with server-validated economy. Behind the game UI there is a **secondary real crypto mining project** that helps sustain the MCM ecosystem: treasury intake, physical capacity, pool operation, and liquidity returning to the game.

This chapter explains **how that internal engine works** and the role of our operational partners.

---

## Overview: production cycle

![MCM production cycle](https://criptomachine.com/docs/gitbook/ecosistema/ciclo-produccion.png)

The model follows a **circular cycle** designed for long-term game sustainability:

| Phase | What happens | In the game |
|-------|--------------|-------------|
| **1. Game treasury** | Deposits and economic activity feed the MCM reserve | Bank, crypto deposits, MCM balance |
| **2. Hardware acquisition** | Part of funds go to physical mining capacity (gear + hosting) | Machine lore and production |
| **3. Mining operation** | Real hashrate works in a pool and generates crypto assets | MCM production, rewards, energy cycle |
| **4. Liquidity injection** | Mining yield returns to the game treasury | Withdrawals, rewards, pool sustainability |

```
Players → MCM treasury → Hardware + hosting → 2Miners pool → Crypto mined → MCM refill → Players
```

This cycle diagram also appears on **loading screens** after server selection.

---

## Secondary mining project

![Ecosystem layers](https://criptomachine.com/docs/gitbook/ecosistema/capas-ecosistema.png)

The game **is not a standalone app**: it coexists with a crypto mining operation built as a **secondary project** of the Cripto Machine ecosystem.

- **Goal:** link real mining activity to the fictional MCM protocol economy.
- **Scope:** physical infrastructure, mining pool, and converting yield into game treasury.
- **Separation:** the game UI (farm, ASICs, fusion) is the experience layer; economic backend and mining ops are the sustainability layer.

---

## Operational partners

![Operational partners: 2Miners, BitRiver and UltraMining](https://criptomachine.com/docs/gitbook/ecosistema/socios-operativos.png)

### 2Miners (mining pool)

| Field | Detail |
|-------|--------|
| **Role** | Mining pool where project hashrate is pointed |
| **Function** | Block rewards, pool stats, operational stability |
| **In the cycle** | Phase 3 — **physical mining operation** |

Project hashrate is mined through the **2Miners pool**, enabling aggregated production tracking and conversion into real economic flow.

---

### BitRiver (hosting and infrastructure)

| Field | Detail |
|-------|--------|
| **Role** | **Hosting and infrastructure** provider for mining hardware |
| **Function** | Power, cooling, site operations in industrial datacenters |
| **In the cycle** | Phase 2 — **hardware acquisition and operation** |

Treasury funds may be allocated, per operational planning, to **capacity hosted at BitRiver**: connected rigs, power, and datacenter maintenance.

---

### UltraMining (minor collaboration)

| Field | Detail |
|-------|--------|
| **Role** | **Complementary collaboration** in the mining stack |
| **Function** | Targeted support in operations, know-how, or resources per current agreements |
| **In the cycle** | Cross-cutting reinforcement (consulting, optimization, support) |

**UltraMining** participation is **smaller** than 2Miners and BitRiver but adds flexibility and extra expertise to the secondary project.

---

## What players see vs. backend

![Player layer vs internal layer](https://criptomachine.com/docs/gitbook/ecosistema/jugador-vs-backend.png)

| Player sees | Internal system |
|-------------|-----------------|
| Buying an ASIC in the shop | Server-validated MCM debit |
| Production and claiming rewards | Protocol economy rules |
| TRX / USDT / BTC deposit | Treasury intake via NOWPayments |
| MCM withdrawal | Payout from audited reserves |
| “Production cycle” loading screen | Real flow: treasury → hardware → pool → refill |

The game **does not expose** pool dashboards or hosting invoices — that is operational. Players interact with **MCM**, energy, machines, and marketplace; the bridge to real mining happens at the treasury layer.

---

## Sustainability and transparency

- Game economy is **server-centralized** (Firestore + Cloud Functions).
- Deposits and withdrawals use **NOWPayments** with webhooks and audit logs.
- The treasury → hardware → pool → refill cycle is designed so **MCM liquidity** has operational backing, not only internal inflation.

Exact hashrate, fund allocation, and refill timing may vary by project phase and crypto market conditions.

---

## FAQ

**Am I mining directly on my phone?**  
No. Your farm is simulated; real mining is aggregated at the **secondary project** level (pool + hosting).

**Can I choose pool or hosting?**  
Not from the game. Operations are managed by the Cripto Machine team with the partners listed above.

**Is MCM an on-chain coin?**  
MCM is the **in-game currency**, server-audited. Its in-ecosystem value relates to protocol economy and treasury, not a default public token listing.

---

Previous: [Sponsors and partners](patrocinadores-y-alianzas.md) · Next: [FAQ](../faq/preguntas-frecuentes.md)
