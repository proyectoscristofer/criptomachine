# Account, registration, and installation

<figure><img src="https://criptomachine.com/docs/gitbook/app-icon.png" alt="Cripto Machine PWA" width="140"><figcaption>Install **Cripto Machine** on mobile as a native-style PWA.</figcaption></figure>

## Create an account

1. Open **https://criptomachine.com**
2. Choose language (first visit)
3. Choose device mode: **tablet** (full interface) or **smartphone** (compact interface)
4. Sign in with **email** (Firebase Auth) or local mode in development
5. Complete your **nickname** (3–16 characters: letters, numbers, underscore)

Your nickname is public: other players can visit your farm and use it as a referral code.

## PWA installation (mobile)

In production, the mobile game must be installed as a **PWA** (Progressive Web App):

| Step | Action |
|------|--------|
| 1 | Open criptomachine.com in Chrome/Safari |
| 2 | Tap «Add to Home Screen» / «Install app» |
| 3 | Open the game from the installed icon |

**Orientation:** the manifest is configured for **landscape** (horizontal) on mobile.

### Exceptions

- **Desktop:** game allowed without PWA (except `VITE_MOBILE_ONLY`)
- **Development:** PWA gate bypass with environment variables

## Referral code on registration

If you arrive via `?ref=NICKNAME`, when you buy your **first machine** the referrer receives:

- **+1 referral point**
- **+3 energy coupons**

The referrer's nickname is validated on the server; you cannot refer yourself.

## Profile and account

| Field | Description |
|-------|-------------|
| Nickname | Unique public identifier |
| MCM balance | Main currency |
| Coupons | 1:1 discount on energy cost |
| Referral points | Accumulable; 4 points = free Spark |
| Farm slots | 4 base + purchasable |

## First tutorial

After registering, the game guides you through areas:

1. **Bank** — balance and economy  
2. **Shop** — first purchase  
3. **Farm** — energy and claiming  
4. **Fusion** — evolving  
5. **Marketplace** — buying and selling  

### Tab preview

| Area | Screenshot |
|------|------------|
| Bank | <img src="https://criptomachine.com/docs/gitbook/ui/tab-bank.png" alt="Bank tab" width="480"> |
| Shop | <img src="https://criptomachine.com/docs/gitbook/ui/tab-shop.png" alt="Shop tab" width="480"> |
| Farm | <img src="https://criptomachine.com/docs/gitbook/ui/tab-farm.png" alt="Farm tab" width="480"> |
| Fusion | <img src="https://criptomachine.com/docs/gitbook/ui/tab-fusion.png" alt="Fusion tab" width="480"> |
| Marketplace | <img src="https://criptomachine.com/docs/gitbook/ui/tab-marketplace.png" alt="Marketplace tab" width="480"> |

{% hint style="success" %}
**Tip:** start in **Shop** with a **Spark-V1** (18 MCM), then **Farm** → **Pay energy** → **Claim**.
{% endhint %}

---

Next: [Game navigation and interface](navegacion-del-juego.md)
