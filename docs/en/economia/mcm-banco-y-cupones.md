# MCM, bank, and energy coupons

## What is MCM?

**MCM** (Meta Crypto Machine) is the game's native currency.

| Property | Value |
|----------|-------|
| Deposit/withdrawal peg | **1 MCM = 1 USD** |
| Main uses | Buy machines, energy, boxes, slots, marketplace |
| Origin | Mining production (claim hash) |

## Bank tab

<figure><img src="https://criptomachine.com/docs/gitbook/ui/tab-bank.png" alt="Bank tab"><figcaption>MCM balance, coupons, deposits, withdrawals, and unified history.</figcaption></figure>

### Balance
Shows available MCM. All operations go through Cloud Functions.

### Energy coupons
- **1 coupon = 1 MCM** discount when paying energy  
- Consumed **before** balance  
- Meta Bot also uses coupons first  

### Coupon sources

| Event | Coupons to referrer |
|-------|---------------------|
| Referral buys 1st machine | **+3** |
| Referral completes 1st crypto deposit | **+2** |

### Transaction history
Unified panel with filters:

- Withdrawals  
- Deposits  
- Marketplace purchases  
- Marketplace sales  

## Bank operations

| Action | Description |
|--------|-------------|
| Deposit crypto | NOWPayments → MCM credited |
| Withdraw | MCM → crypto wallet (10% commission) |
| Copy referral link | `?ref=nickname` |
| Claim Spark | 4 referral points → free Spark-V1 |

## Development mode

In dev there may be a test MCM recharge button (not available in production).

---

Next: [Deposits and withdrawals](depositos-y-retiros.md)
