# Cripto Machine (MCM) - Development Setup

## Phase 1: Setup & Structure ✅ COMPLETED

### What's been implemented:

1. **Project Structure**
   - Firebase configuration (`src/config/firebase.ts`)
   - Authentication context (`src/context/AuthContext.tsx`)
   - Type definitions (`src/types/index.ts`)
   - Machine configurations (`src/config/machines.ts`)
   - Firestore security rules (`src/config/firestore.rules`)
   - Hooks for Firestore (`src/hooks/useFirestore.ts`)
   - Login page with Google authentication (`src/pages/LoginPage.tsx`)

2. **Firebase Integration**
   - Firebase Authentication setup
   - Google OAuth provider configured
   - Firestore database structure ready
   - Real-time listeners implemented

3. **Configuration Files**
   - `.env.example` - Template for Firebase credentials
   - `.env.local` - Local environment configuration (ignored by git)

### Next Steps - SETUP YOUR FIREBASE PROJECT:

1. **Create Firebase Project**
   - Go to [Firebase Console](https://console.firebase.google.com)
   - Click "Add project" and follow the setup wizard
   - Create a Web app in your project

2. **Configure Authentication**
   - In Firebase Console, go to Authentication
   - Enable Google sign-in method
   - Add your local domain to authorized domains (localhost)

3. **Get Your Credentials**
   - In Project Settings > Your apps > Web
   - Copy your Firebase config

4. **Set Environment Variables**
   - Copy `.env.example` to `.env.local`
   - Fill in your Firebase credentials from step 3

5. **Deploy Firestore Rules**
   - In Firebase Console, go to Firestore
   - Copy the rules from `src/config/firestore.rules`
   - Paste them in the Firestore Rules editor

6. **Start Development**
   ```bash
   npm install
   npm run dev
   ```

## Project Structure

```
src/
├── config/
│   ├── firebase.ts           # Firebase initialization
│   ├── firestore.rules       # Firestore security rules
│   └── machines.ts           # Machine configurations & ROI calculations
├── context/
│   └── AuthContext.tsx       # Authentication context provider
├── hooks/
│   └── useFirestore.ts       # Firestore real-time listener hook
├── types/
│   └── index.ts              # TypeScript type definitions
├── pages/
│   └── LoginPage.tsx         # Google authentication page
├── components/               # UI components (empty, to be filled)
├── App.tsx                   # Main app component
└── main.tsx                  # Entry point
```

## Architecture Overview

### Database Schema (Firestore)

**Collection: `users`**
```typescript
{
  uid: string;
  email: string;
  balance: number;              // MCM tokens
  coupons: number;              // Electricity coupons
  hasRecharged: boolean;        // First deposit tracking
  referrerId?: string;          // Referral link
  createdAt: number;            // Timestamp
  updatedAt: number;            // Timestamp
}
```

**Collection: `farms`**
```typescript
{
  uid: string;
  asics: ASIC[];               // Array of machines
  totalProduction: number;     // Sum of active production
  totalEnergyCost: number;     // Sum of active energy costs
  createdAt: number;
  updatedAt: number;
}
```

### Security Model (Server-Side Validated)

All transactions (buy, repair, pay energy, claim rewards) must go through **Cloud Functions**:
- Client sends intent (what they want to do)
- Backend verifies balance
- Backend performs atomic transaction
- Balance changes ONLY via Firestore backend

**NO balance calculations in `index.js` (frontend)**

### Machine Economics (GDD Specifications)

| Machine | Price | Daily Prod | Energy Cost | Repair Cost | Net Daily | ROI (Real) |
|---------|-------|------------|-------------|-------------|-----------|-----------|
| AntMiner-Alpha | $150 | $10 | $0.50 | $3.50/day | $6.00 | 25 days |
| WhatsMiner-Beta | $450 | $30 | $0.50 | $11.50/day | $18.00 | 25 days |

**ROI Mirage Effect:**
- Visual ROI: 15 days (what users see on UI)
- Real ROI: 25 days (through accumulated maintenance costs)

## Phase 2 Preview: Cloud Functions

Ready for implementation:
- `buyAsic()` - Purchase a machine with balance verification
- `repairAsic()` - Repair machine when durability < 5%
- `payEnergy()` - Deduct daily energy costs
- `claimRewards()` - Distribute daily production rewards

## Environment Variables

```env
VITE_FIREBASE_API_KEY=your_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
VITE_FIREBASE_APP_ID=your_app_id
```

## Running the Application

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm build

# Preview production build
npm preview

# Lint code
npm lint
```

## Next Phase: Cloud Functions

Phase 2 will implement the backend logic:
- User initialization on first login
- Machine purchase logic with referral bonuses
- Daily energy payment automation
- Maintenance system
- Reward claiming mechanism
