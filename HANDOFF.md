# Development Handoff Document - MCM Phase 1 Complete

## For: Next Developer / AI Programming Agent

### Current Status
Phase 1 (Setup & Structure) is **COMPLETE**.

Project has:
- ✅ Vite + React + TypeScript + Tailwind CSS base
- ✅ Firebase configured with environment variables
- ✅ Authentication context with Google OAuth
- ✅ Firestore types and security rules
- ✅ Machine configurations with ROI calculations
- ✅ Real-time listeners setup
- ✅ Login page UI

### Immediate Next: Firebase Credentials

Before running the app, you MUST:
1. Set up a Firebase project
2. Enable Google authentication
3. Create a Firestore database
4. Fill `.env.local` with credentials (see SETUP.md)

```bash
# Start development after setup
npm run dev
```

### Current Architecture

**Frontend:** React + TypeScript + Tailwind
**Backend:** Firebase (Auth + Firestore) + Cloud Functions (not yet implemented)
**Database:** Firestore collections: `users`, `farms`

### Master Rules (from GDD)

🚫 **FORBIDDEN:**
- Do NOT write balance calculation logic in frontend (index.tsx/App.tsx)
- Do NOT directly update Firestore documents from UI

✅ **REQUIRED:**
- All balance changes → Cloud Functions (server-side validated)
- Client sends intent → Backend verifies → Atomic transaction
- Use cubic-bezier(0.25, 0.8, 0.25, 1) for button transitions

### Phase 2: Cloud Functions (READY TO BUILD)

The backend needs these Cloud Functions:

1. **`buyAsic(machineType: string)`**
   - Verify balance ≥ price
   - Create ASIC in farm.asics[]
   - Deduct from user.balance
   - If firstTopUp: Add referral bonus (2 coupons to referrer)

2. **`repairAsic(asicId: string)`**
   - Check durability < 5% OR manual repair request
   - Verify balance ≥ repairCost
   - Reset durability to 100
   - Deduct repairCost from balance

3. **`payEnergy(asicIds?: string[])`**
   - Calculate total daily cost
   - Prioritize coupons before balance
   - Deduct from user.balance or coupons
   - Update lastClaim timestamp

4. **`claimRewards(asicIds?: string[])`**
   - Check if 24h passed since lastClaim
   - Calculate production per machine
   - Apply 20% daily durability wear
   - Send production reward to user.balance
   - Update lastClaim timestamp

### Database Operations (via Cloud Functions)

All use **Firestore transactions** for atomicity:

```typescript
// Example pattern (to implement in Phase 2):
const batch = writeBatch(db);

// 1. Update user balance
batch.update(userDocRef, { balance: newBalance });

// 2. Update farm ASICs
batch.update(farmDocRef, { asics: updatedAsics });

await batch.commit(); // Atomic write
```

### Firestore Structure

```
users/{uid}
├── email: string
├── balance: number
├── coupons: number
├── hasRecharged: boolean
├── referrerId?: string
└── timestamps...

farms/{uid}
├── asics: [
│   {
│     id: string
│     type: "AntMiner-Alpha" | "WhatsMiner-Beta" | "Fusion-..."
│     durability: number (0-100, -20%/day)
│     energyCost: number (0.50 for base machines)
│     production: number (10 or 30 MCM/day)
│     lastClaim: number (timestamp)
│   }
│ ]
└── timestamps...
```

### UI Components Yet to Build (Phase 3)

- Dashboard with tabs: Farm / Shop / Fusion / Bank
- Machine display cards with Glassmorphism
- Shop for buying machines
- Fusion lab for merging machines (Level 2)
- Coupon system display
- Real-time balance animation (onSnapshot)

### Styling Reference

From GDD:
- Background: Radial gradient dark with cyan/purple neons
- Cards: `backdrop-filter: blur(15px)` with border `border-cyan-400/20`
- Buttons: Hover `box-shadow: glow`, `transform: scale(1.1)`
- Transitions: `cubic-bezier(0.25, 0.8, 0.25, 1)`
- Real-time: Use `onSnapshot` to animate balance changes

### File Locations Quick Reference

- Types: `src/types/index.ts`
- Firebase: `src/config/firebase.ts`
- Auth Context: `src/context/AuthContext.tsx`
- Machines config: `src/config/machines.ts`
- Firestore rules: `src/config/firestore.rules` (deploy to Firebase)
- Environment: `.env.local` (your credentials)

### Testing Checklist for Phase 2

After implementing Cloud Functions:
- [ ] User can buy AntMiner-Alpha (balance decreases)
- [ ] User can buy WhatsMiner-Beta (balance decreases)
- [ ] Referral: first topUp adds 2 coupons to referrer
- [ ] Repair: durability resets to 100, cost deducted
- [ ] Energy: daily cost deducted (coupons first, then balance)
- [ ] Claim: production added to balance, durability decreases 20%
- [ ] All transactions atomic (no partial updates)

### Development Workflow

```bash
# Branch strategy
git checkout -b phase/2-cloud-functions
git checkout -b phase/3-frontend-immersive
git checkout -b phase/4-fusion-lab
git checkout -b phase/5-admin-dashboard
```

---

**Phase 1 was completed by:** [AI Programming Agent]
**Ready for Phase 2 by:** [Next Developer]
**Last update:** June 1, 2026
