# Player-to-player marketplace

The **Marketplace** lets you buy and sell ASICs **between players** with the same visual format as the Shop.

## List for sale

1. Choose a machine from your farm  
2. The machine **leaves the farm** until sold or cancelled  
3. Set price within the **suggested range**  

### Suggested price (server)

```
base = catalog_price × (0.55 + condition×0.25) + min(earned×0.08, catalog×0.35)
minimum = 0.5 × suggested
maximum = 2.5 × suggested
```

`condition` reflects equipment wear/state.

## Buy listing

- You pay MCM to the seller (server)  
- The machine enters your farm (requires space)  
- Recorded in history (purchase/sale)  

## System sale (buyback)

Sell directly to the protocol without waiting for a buyer:

| Parameter | Value |
|-----------|-------|
| Base discount | 30% off calculated value |
| Catalog cap | 85% of catalog price |
| Cooldown | 24 h after purchase/fusion before reselling |

## Cancel listing

Recover the machine in your farm at no additional cost.

## Direct transfer

`transferAsic` — send to another UID/nickname with **10%** catalog commission.

## Marketplace listing fees

When listing, a commission of **fee %** of catalog price may apply (see UI when listing).

## Tips

1. Compare **ROI** and tier before buying used  
2. Listing after evolving may capture tier premium  
3. Check **cooldown** before flipping to system  
4. History helps audit flows  

---

Next: [Referral program](programa-de-referidos.md)
