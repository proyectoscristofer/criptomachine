# Referral program

## Referral link

```
https://criptomachine.com?ref=YOURNICKNAME
```

Share it from the Bank or profile panel. Nickname must be **unique** and valid (`^[a-zA-Z0-9_]{3,16}$`).

## Rewards for the referrer

| Referral event | Reward |
|----------------|--------|
| Buys **1st machine** (with your code) | +1 point + **3 coupons** |
| Completes **1st crypto deposit** | **+2 coupons** |

Only **once** per referral (flag `referralFirstMachineCouponRewardGranted`).

## Redeem points

| Concept | Value |
|---------|-------|
| Points per referral | 1 |
| Points to claim | **4** |
| Reward | Free **Spark-V1** |

Callable: `claimReferralReward` — requires farm space.

## Rules and limits

- No self-referral (same nickname/UID)  
- Referrer must exist in database  
- Duplicate nickname → error  
- Rate limit on economy callables  

## Visit referrer's farm

You can view any nickname's public farm (not just referrals).

## Strategy

1. Share link on social with context (step-by-step tutorial)  
2. Coupons help on blizzard days (energy ×2)  
3. 4 active referrals = extra Spark at no cost  
4. Combine with Instagram / GitBook content for conversion  

---

Next: [Meta Bot](../automatizacion/meta-bot.md)
