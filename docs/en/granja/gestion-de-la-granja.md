# Farm management

<figure><img src="https://criptomachine.com/docs/gitbook/ui/tab-farm.png" alt="Farm tab"><figcaption>The **Farm** with active ASICs, empty slots, and the action bar (claim / energy).</figcaption></figure>

The **farm** is the operational center of Cripto Machine. This is where you live the daily mining cycle.

## Machine states

| State | Description | Typical action |
|-------|-------------|----------------|
| **active** | Mining; energy prepaid | Claim MCM |
| **offline** | No prepaid energy | Pay energy |
| **maintenance** | Critical durability (< 5) | Repair |
| **broken** | Severe failure | Repair (cost = 1 day production) |

## Reward cycle (24 h)

- **Hash / MCM** accumulates on each active machine  
- Press **Claim** to transfer it to your balance  
- Each claim consumes **durability** (~14.29 points; repair cycle = 7 days)

## Energy cycle (24 h)

- Each energy payment covers **24 hours** per selected machine  
- Without energy → the machine goes **offline** and stops producing  
- You can select multiple machines and pay in batch  

## Multi-select

On the Farm tab you can mark multiple ASICs for:

- Joint energy payment  
- Batch claiming  
- Bulk operations  

## Meta Bot

If Meta Bot is active, the server can automate (see Meta Bot chapter):

1. Resume equipment frozen by disaster  
2. Repair maintenance  
3. Pay energy (coupons first)  
4. Claim rewards  
5. Collect service commission (5% active production)

## Visit other farms

**Visit farm** panel on the Farm tab:

- Enter the player's **nickname**  
- View their farm in **read-only** (machines, stats, Meta Bot)  
- Balance, email, and private data are not shown  

## Slot capacity

- **4 initial slots**  
- Extra slots purchasable (exponential price: 10 × 2^n MCM)  
- Without free space you cannot buy or receive machines  

---

Next: [Energy, repair, and durability](energia-reparacion-y-durabilidad.md)
