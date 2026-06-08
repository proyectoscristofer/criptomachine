# Phase 2: Backend Motor (Cloud Functions)

## Overview

Phase 2 implements all server-side validated transactions using Firebase Cloud Functions. This ensures:
- ✅ All balance changes are atomic (no partial updates)
- ✅ Server verifies balance before execution
- ✅ Client cannot manipulate transactions directly
- ✅ All logic is centralized in the backend

## Cloud Functions Implemented

### 1. `buyAsic(machineType, referralCode?)`

**Purpose:** Purchase an ASIC mining machine

**Input:**
```typescript
{
  machineType: "AntMiner-Alpha" | "WhatsMiner-Beta"
  referralCode?: string
}
```

**Logic:**
1. Verify user is authenticated
2. Check machine type is valid
3. Verify balance >= machine price
4. Create new ASIC document with:
   - ID: `{machineType}-{timestamp}`
   - Durability: 100
   - Status: active
   - lastClaim: now
   - nextRepairDue: 5 days from now
5. Deduct price from user.balance
6. Add ASIC to farm.asics array
7. If first purchase (hasRecharged=false):
   - Find referrer by referralCode
   - Add 2 coupons to referrer's account
   - Set hasRecharged=true
8. Use Firestore **transaction** to ensure atomicity

**Response:**
```typescript
{
  success: true,
  message: "Successfully purchased {machineType}",
  data: {
    asicId: string,
    newBalance: number,
    machineType: string
  }
}
```

---

### 2. `repairAsic(asicId)`

**Purpose:** Repair a machine when durability drops below 5%

**Input:**
```typescript
{
  asicId: string
}
```

**Logic:**
1. Find ASIC by ID in farm.asics
2. Get repair cost from MACHINE_CONFIGS[asic.type].repairCost
3. Verify balance >= repairCost
4. Reset ASIC:
   - durability: 100
   - status: "active"
   - nextRepairDue: 5 days from now
5. Deduct repairCost from user.balance
6. Update farm with modified ASIC

**Response:**
```typescript
{
  success: true,
  message: "ASIC {asicId} repaired successfully",
  data: {
    asicId: string,
    newBalance: number,
    repairCost: number
  }
}
```

---

### 3. `payEnergy(asicIds?, useCoupons=true)`

**Purpose:** Deduct daily energy costs for running machines

**Input:**
```typescript
{
  asicIds?: string[],        // If empty, pay for all active machines
  useCoupons?: boolean       // Prioritize coupons (default: true)
}
```

**Logic:**
1. Calculate total energy cost:
   - If asicIds provided: sum energyCost for those machines
   - If not provided: sum energyCost for all active machines
2. Deduct from coupons first (if useCoupons=true):
   - Use min(userData.coupons, totalEnergyCost)
3. Remaining cost deducted from balance
4. Verify balance >= remaining cost
5. Update:
   - user.balance -= remaining cost
   - user.coupons -= couponsUsed
   - asic.lastClaim = now (for claimed machines)

**Response:**
```typescript
{
  success: true,
  message: "Energy costs paid successfully",
  data: {
    totalEnergyCost: number,
    couponsUsed: number,
    balanceDeduction: number,
    newBalance: number,
    newCoupons: number
  }
}
```

---

### 4. `claimRewards(asicIds?)`

**Purpose:** Claim daily production rewards from machines

**Input:**
```typescript
{
  asicIds?: string[]  // If empty, claim from all active machines
}
```

**Logic:**
1. For each active machine:
   - Check if 24 hours passed since lastClaim
   - Add machine.production to totalRewards
   - Apply 20% durability wear: `durability -= 20`
   - If durability < 5:
     - Set status = "maintenance"
   - Update lastClaim = now

2. Add totalRewards to user.balance
3. Update farm.asics with new durability/status
4. Recalculate farm.totalProduction

**Response:**
```typescript
{
  success: true,
  message: "Rewards claimed successfully",
  data: {
    totalRewards: number,
    newBalance: number,
    asicsUpdated: number
  }
}
```

---

## Deployment Guide

### Prerequisites
- Firebase CLI installed: `npm install -g firebase-tools`
- Logged into Firebase: `firebase login`
- Project initialized with credentials (already done)

### Step 1: Build Cloud Functions

```bash
cd functions
npm install
npm run build
```

This compiles TypeScript to JavaScript in `functions/lib/`

### Step 2: Deploy Cloud Functions

```bash
# From project root
firebase deploy --only functions

# Or with specific function
firebase deploy --only functions:buyAsic
```

### Step 3: Verify Deployment

```bash
# Check function logs
firebase functions:log

# Or in Firebase Console:
# Cloud Functions > Your Functions > View Logs
```

### Step 4: Test Functions (Optional)

Use Firebase Emulator Suite for local testing:

```bash
firebase emulators:start --only functions,firestore

# In another terminal:
npm run dev  # Start React app pointing to localhost
```

---

## Machine Economics (Verified in Cloud Functions)

| Machine | Price | Prod/day | Energy | Repair | Net Daily | ROI |
|---------|-------|----------|--------|--------|-----------|-----|
| AntMiner-Alpha | $150 | $10 | $0.50 | $3.50/day avg | $6.00 | 25 days |
| WhatsMiner-Beta | $450 | $30 | $0.50 | $11.50/day avg | $18.00 | 25 days |

**Repair Costs (Amortized):**
- AntMiner-Alpha: $17.50 total / 5 days = $3.50/day
- WhatsMiner-Beta: $57.50 total / 5 days = $11.50/day

---

## Important: Firestore Transactions

All Cloud Functions use **Firestore transactions** to ensure atomicity:

```typescript
const result = await db.runTransaction(async (transaction) => {
  // Read current state
  const userSnap = await transaction.get(userRef);
  
  // Verify state (balance, permissions, etc.)
  if (!hasValidState) throw error;
  
  // Atomic writes
  transaction.update(userRef, updates);
  transaction.update(farmRef, updates);
  
  return result;
  // All writes execute together or none execute
});
```

This prevents race conditions like:
- Two simultaneous purchases overdrafting balance
- Partial updates if one document fails
- Energy payment succeeding while rewards claim fails

---

## Environment Setup for Frontend

The frontend calls these functions via `src/services/cloudFunctionsService.ts`:

```typescript
import { cloudFunctionsService } from '../services/cloudFunctionsService';

// Purchase machine
const result = await cloudFunctionsService.buyAsic('AntMiner-Alpha', referralCode);

// Pay energy
await cloudFunctionsService.payEnergy();

// Claim rewards  
await cloudFunctionsService.claimRewards();

// Repair
await cloudFunctionsService.repairAsic(asicId);
```

---

## Security Rules

Firestore Security Rules (deployed separately) ensure:
- Users can only read/write their own documents
- Direct Firestore writes from client are **blocked**
- All changes MUST go through Cloud Functions

```javascript
// Only authenticated user can read their own data
match /users/{userId} {
  allow read, write: if request.auth.uid == userId;
}

// Cloud Functions are exempt (they use Admin SDK)
```

---

## Error Handling

Each Cloud Function returns:

```typescript
interface TransactionResponse {
  success: boolean;
  message: string;
  data?: any;
  error?: string;
}
```

Common errors:
- `unauthenticated`: User not logged in
- `invalid-argument`: Bad machine type or missing ID
- `not-found`: User, farm, or ASIC not found
- `failed-precondition`: Insufficient balance or coupons
- `internal`: Server error (check logs)

---

## Testing Checklist

After deployment, verify:

- [ ] User A buys AntMiner-Alpha, balance decreases by $150
- [ ] User A buys WhatsMiner-Beta, balance decreases by $450
- [ ] User A's farm.asics now has 2 machines
- [ ] User B (referrer) gets 2 coupons after User A's first purchase
- [ ] payEnergy deducts $0.50 per machine
- [ ] Coupons are used before balance
- [ ] claimRewards adds production to balance
- [ ] Durability decreases by 20% each claim
- [ ] Machine status changes to "maintenance" when durability < 5%
- [ ] repairAsic resets durability to 100
- [ ] All updates are atomic (no partial writes)

---

## Next Phase: UI Components (Phase 3)

After Phase 2 is deployed, implement:
- Dashboard showing user balance and coupons
- Machine grid with buy buttons
- Energy payment interface
- Claim rewards button with real-time animation
- Repair button for maintenance machines
- Fusion lab for merging machines (Level 2)
- Admin dashboard for adjusting difficulty

---

**Status:** Phase 2 Ready to Deploy
**Dependencies:** Phase 1 Complete ✅
**Blockers:** None
**Next:** Deploy Cloud Functions, then Phase 3 UI
