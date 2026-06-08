# Deposits and withdrawals

## Crypto deposits (NOWPayments)

### Limits

| Parameter | Value |
|-----------|-------|
| Minimum | 3 USD (provider fallback 10 USD) |
| Maximum | 5,000 USD |
| Invoice expiration | 1 hour |
| Pending deposits | Max. 1 active |

### Supported assets
- TRX  
- USDT (TRC20)  
- USDT (BSC)  
- BTC  

### Flow
1. Bank → Deposit  
2. Choose asset and amount  
3. Pay NOWPayments invoice  
5. Appears in history  

### Referral on first deposit

## Withdrawals

### Limits

| Parameter | Value |
|-----------|-------|
| Minimum | 20 MCM |
| Maximum | 50,000 MCM |
| Commission | **10%** |
| Processing time | ~2 h (prod) / 15 s (dev) |

### Payout networks
TRC20, BEP20, BTC, TRX — configure address and network in the withdrawals panel.

### Flow
1. Bank → Withdraw  
2. Enter amount (net after commission)  
3. Request → pending status  
5. History in panel  

## Custody (admin)

The admin panel compares MCM in circulation vs NOWPayments balance (custody). Alerts if liquidity is low.

## Security

- Deposits/withdrawals **server-only**  

---

Next: [Player-to-player marketplace](marketplace.md)
