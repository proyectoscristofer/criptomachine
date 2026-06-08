// User Document Structure
export interface User {
  uid: string;
  email: string;
  balance: number; // MCM tokens
  coupons: number; // Electricity coupons
  hasRecharged: boolean;
  welcomeBonusClaimed?: boolean;
  /** Apodo visible en el juego */
  nickname?: string;
  /** Búsqueda case-insensitive (servidor) */
  nicknameLower?: string;
  /** Fecha de nacimiento ISO (YYYY-MM-DD) */
  birthdate?: string;
  nationality?: string;
  /** false solo en cuentas nuevas; undefined = cuenta anterior al onboarding */
  profileComplete?: boolean;
  /** @deprecated Usar tutorialAreasSeen */
  tutorialCompleted?: boolean;
  /** Áreas cuyo tutorial contextual ya se vio (bank, shop, farm, …) */
  tutorialAreasSeen?: Record<string, boolean>;
  referrerId?: string;
  /** Evita otorgar cupones de referido dos veces por primera máquina */
  referralFirstMachineCouponRewardGranted?: boolean;
  /** Puntos de referidos (1 por cada primera compra de un referido) */
  referralPoints?: number;
  /** Fragmentos de evolución: clave `andromeda-evo-1`, etc. */
  fragments?: Record<string, number>;
  /** Meta Bot rental expiry (ms timestamp) */
  metaBotExpiresAt?: number;
  /** Last automated Meta Bot run (ms timestamp) */
  metaBotLastRunAt?: number;
  /** false = user paused Meta Bot (purchase kept; no fee or automation) */
  metaBotEnabled?: boolean;
  /** Espacios extra comprados en la granja (base = 4) */
  farmExtraSlots?: number;
  /** Dirección de retiro crypto guardada en el perfil */
  withdrawalAddress?: string;
  /** Red de retiro: TRC20 | BEP20 | BTC | TRX */
  withdrawalNetwork?: string;
  /** Cuenta bloqueada por administración */
  blocked?: boolean;
  blockedAt?: number;
  blockedReason?: string;
  blockedBy?: string;
  createdAt: number;
  updatedAt: number;
}

/** Retiro de MCM */
export type WithdrawalStatus = 'pending' | 'processing' | 'completed' | 'failed';

export interface Withdrawal {
  id: string;
  amountMcm: number;
  feeMcm: number;
  netMcm: number;
  balanceAfter: number;
  status: WithdrawalStatus;
  requestedAt: number;
  processAt: number;
  completedAt?: number;
  refundedAt?: number;
  payoutNetwork?: string;
  payoutAddress?: string;
  payoutStatus?: string;
  payoutTxHash?: string;
  failureReason?: string;
}

/** @deprecated Usar Withdrawal */
export type SimulatedWithdrawal = Withdrawal;

// ASIC Machine Status
export type MachineStatus = 'active' | 'offline' | 'broken' | 'maintenance';

// ASIC Machine Type
export type MachineType =
  | 'Andromeda-V0'
  | 'Andromeda-V1'
  | 'Andromeda-V2'
  | 'Andromeda-V3'
  | 'Andromeda-V4'
  | 'Andromeda-V5'
  | 'Nebula-V1'
  | 'Nebula-V2'
  | 'Nebula-V3'
  | 'Nebula-V4'
  | 'Nebula-V5'
  | 'TitanGrid-V1'
  | 'TitanGrid-V2'
  | 'TitanGrid-V3'
  | 'TitanGrid-V4'
  | 'TitanGrid-V5'
  | 'VoidRunner-V1'
  | 'VoidRunner-V2'
  | 'VoidRunner-V3'
  | 'VoidRunner-V4'
  | 'VoidRunner-V5'
  | 'GenesisPrime-V1'
  | 'GenesisPrime-V2'
  | 'GenesisPrime-V3'
  | 'GenesisPrime-V4'
  | 'GenesisPrime-V5'
  | 'AntMiner-Alpha'
  | 'WhatsMiner-Beta'
  | 'Fusion-Level2-Alpha'
  | 'Fusion-Level2-Beta'
  | 'Spark-V1'
  | 'Spark-V2'
  | 'Spark-V3'
  | 'Spark-V4'
  | 'Spark-V5';

// ASIC Machine
export interface ASIC {
  id: string;
  type: MachineType;
  level: number; // 1 for base, 2 for fusion, etc.
  status: MachineStatus;
  durability: number; // 0–maxDurability (desgaste por reclamación diaria hasta mantenimiento)
  maxDurability?: number; // Tope de durabilidad (100 inicial; −5% por reparación)
  energyCost: number; // Daily energy cost in MCM
  production: number; // Daily production in MCM
  lastClaim: number; // Timestamp of last reward claim
  lastEnergyPaid?: number; // Inicio del periodo prepagado (cada pago suma +24 h)
  createdAt: number;
  boughtAt: number;
  nextRepairDue?: number; // Timestamp when repair is needed
  /** Multiplicador de rentabilidad neta (×0.95 por cada reparación) */
  profitMultiplier?: number;
  /** Congelada por nevada — requiere reanudar manualmente */
  disasterPaused?: boolean;
  /** Marca cuándo se apagó para pausar desgaste y temporizador de reclamación */
  offlineSince?: number;
  totalEarned?: number; // MCM acumulados por esta máquina
}

// Farm Document Structure
export interface Farm {
  uid: string;
  asics: ASIC[];
  totalProduction: number; // Sum of all active machine production
  totalEnergyCost: number; // Sum of all active machine energy costs
  createdAt: number;
  updatedAt: number;
}

/** Datos públicos de la granja de otro jugador (sin balance, email, etc.) */
export interface PublicFarmData {
  nickname: string;
  farmExtraSlots: number;
  slotCapacity: number;
  machineCount: number;
  totalProduction: number;
  totalEnergyCost: number;
  metaBotActive: boolean;
  metaBotRunning: boolean;
  asics: ASIC[];
}

// Machine Configuration (for easier lookup)
export interface MachineConfig {
  type: MachineType;
  level: number;
  price: number;
  production: number;
  energyCost: number;
  repairCost: number;
  wearRate: number; // Daily wear percentage
}

// Transaction types for Cloud Functions
export interface BuyAsicRequest {
  machineType: MachineType;
  referralCode?: string;
}

export interface RepairAsicRequest {
  asicId: string;
}

export interface PayEnergyRequest {
  asicIds?: string[]; // If empty, pay for all
  useCoupons?: boolean; // Prioritize coupons
}

export interface ClaimRewardsRequest {
  asicIds?: string[]; // If empty, claim from all
}

export interface FuseMachinesRequest {
  machineType: MachineType;
}

export interface BuySurpriseBoxRequest {
  line: string;
  quantity?: number;
}

export type NaturalDisasterType = 'blizzard' | 'storm' | 'sandstorm' | 'tornado';

export interface ActiveNaturalDisaster {
  type: NaturalDisasterType;
  startedAt: number;
  endsAt: number;
  lastSandstormRepairAt?: number;
  lastBlizzardFreezeAt?: number;
}

/** Anuncio en el marketplace (equipo sacado de la granja hasta vender o cancelar) */
export interface MarketplaceListing {
  id: string;
  sellerId: string;
  sellerEmail: string;
  asic: ASIC;
  askingPrice: number;
  suggestedPrice: number;
  listedAt: number;
}

export interface ListAsicForSaleRequest {
  asicId: string;
  askingPrice: number;
}

export interface MarketplaceListingActionRequest {
  listingId: string;
}

export interface TransferAsicRequest {
  asicId: string;
  recipientEmail: string;
}

// Response from Cloud Functions
export interface TransactionResponse {
  success: boolean;
  message: string;
  data?: any;
  error?: string;
}

export type CryptoDepositAsset = 'TRX' | 'BTC' | 'USDT_TRC20' | 'USDT_BSC' | 'USDT';

export type CryptoDepositStatus =
  | 'waiting'
  | 'confirming'
  | 'confirmed'
  | 'sending'
  | 'partially_paid'
  | 'finished'
  | 'failed'
  | 'refunded'
  | 'expired';

export interface CryptoDeposit {
  id: string;
  uid: string;
  orderId: string;
  asset: CryptoDepositAsset;
  payCurrency: string;
  network: string;
  amountUsd: number;
  amountMcm: number;
  payAmount: number;
  payAddress: string;
  paymentId: string;
  paymentStatus: CryptoDepositStatus;
  credited: boolean;
  creditedAt?: number;
  invoiceUrl?: string;
  expiresAt: number;
  createdAt: number;
  updatedAt: number;
}

export interface CreateCryptoDepositRequest {
  asset: CryptoDepositAsset;
  amountUsd: number;
}

/** Unified transaction history entry types */
export type TransactionHistoryType =
  | 'withdrawal'
  | 'deposit'
  | 'marketplace_purchase'
  | 'marketplace_sale';

export type TransactionHistoryStatus =
  | 'pending'
  | 'processing'
  | 'completed'
  | 'failed'
  | 'cancelled';

export interface TransactionHistoryItem {
  id: string;
  type: TransactionHistoryType;
  /** Signed amount: negative = debit, positive = credit */
  amountMcm: number;
  status: TransactionHistoryStatus;
  createdAt: number;
  description?: string;
  metadata?: {
    feeMcm?: number;
    netMcm?: number;
    asset?: string;
    machineType?: string;
    balanceAfter?: number;
  };
}

/** Marketplace transactions stored in Firestore `user_transactions` */
export interface UserTransaction {
  id: string;
  uid: string;
  type: 'marketplace_purchase' | 'marketplace_sale';
  amountMcm: number;
  status: 'completed';
  description?: string;
  machineType?: string;
  listingId?: string;
  asicId?: string;
  createdAt: number;
}
