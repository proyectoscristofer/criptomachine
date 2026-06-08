# Meta Bot

<figure><img src="https://criptomachine.com/docs/gitbook/meta-bot.png" alt="Meta Bot" width="260"><figcaption>The **Meta Bot** — autonomous operator licensed by MCM Ultima.</figcaption></figure>

The **Meta Bot** automates daily farm tasks in exchange for a commission.

{% hint style="success" %}
**Free activation:** purchase at **0 MCM**, permanent license. Best for farms with 5+ active ASICs.
{% endhint %}

## Activation

| Concept | Value |
|---------|-------|
| Purchase cost | **0 MCM** (free activation) |
| License | Permanent (`META_BOT_PERMANENT_EXPIRY`) |
| Toggle | Enable/disable on Farm |

Callables: `purchaseMetaBot`, `setMetaBotEnabled`, `syncMetaBot`

## Daily commission

```
fee = 5% × total_daily_production_active_machines
```

Constant: `META_BOT_DAILY_FEE_RATE = 0.05`

Deducted from balance after the cycle runs.

## Operation order (every 24 h)

1. **Resume** machines frozen by disaster (`disasterPaused`)  
2. **Repair** equipment in maintenance  
3. **Pay energy** (coupons first, then MCM)  
4. **Claim** accumulated rewards  
5. **Collect** service commission  

## Server scheduler

`processMetaBot` — scheduled function **every hour**; runs at most **1 cycle/24 h** per user.

## When it makes sense

| Situation | Recommendation |
|-----------|----------------|
| Small farm (1–4 ASICs) | Manual usually sufficient |
| Medium-large farm | Bot avoids losing cycles |
| Active blizzard | Bot resumes after paying energy |
| Low MCM liquidity | Disable bot (5% fee) |

## Limitations

- Does not buy machines or evolve on its own  
- Does not operate marketplace  
- Requires balance/coupons for energy and repairs  
- If energy payment fails, machines stay offline until you intervene  

---

Next: [MCM protocol sponsors and alliances](../ecosistema/patrocinadores-y-alianzas.md)
