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
  /** IP capturada al completar el perfil por primera vez */
  registrationIp?: string;
  registrationIpAt?: number;
  /** @deprecated Usar tutorialAreasSeen */
  tutorialCompleted?: boolean;
  /** Áreas cuyo tutorial contextual ya se vio (bank, shop, farm, …) */
  tutorialAreasSeen?: Record<string, boolean>;
  referrerId?: string;
  /** Momento en que se vinculó al referidor (ms) */
  referralLinkedAt?: number;
  /** Evita otorgar cupones de referido dos veces por primera máquina */
  referralFirstMachineCouponRewardGranted?: boolean;
  /** Evita otorgar puntos de referido dos veces por primera máquina */
  referralFirstMachinePointsGranted?: boolean;
  /** Promo admin: 10% descuento en primera máquina al registrarse con referidor en lista */
  referralFirstPurchaseDiscountEligible?: boolean;
  /** Ya se aplicó el descuento de primera compra */
  referralFirstPurchaseDiscountUsed?: boolean;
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
  /** MCM gastados en ruleta de premios desde la última máquina (pity) */
  lootRouletteSpendSinceMachine?: number;
  /** Dirección de retiro crypto guardada en el perfil */
  withdrawalAddress?: string;
  /** Red de retiro: BEP20 | BTC */
  withdrawalNetwork?: string;
  /** PIN de retiro configurado (indicador; el hash solo en servidor) */
  withdrawPinSetAt?: number;
  /** Cuenta bloqueada por administración */
  blocked?: boolean;
  blockedAt?: number;
  blockedReason?: string;
  blockedBy?: string;
  /** Retiros deshabilitados por administración (sin bloquear la cuenta) */
  withdrawalsBlocked?: boolean;
  withdrawalsBlockedAt?: number;
  withdrawalsBlockedBy?: string;
  /** Pausa de pagos de retiros: el jugador sigue viendo retiros en proceso */
  withdrawalsPayoutPaused?: boolean;
  withdrawalsPayoutPausedAt?: number;
  withdrawalsPayoutPausedBy?: string;
  /** Omite la regla de 3 días para cuentas nuevas */
  withdrawBypassNewAccountLock?: boolean;
  withdrawBypassNewAccountLockAt?: number;
  withdrawBypassNewAccountLockBy?: string;
  /** Admin: omitir espera de 3 meses para enviar MCM */
  mcmTransferBypassAgeLock?: boolean;
  mcmTransferBypassAgeLockAt?: number;
  mcmTransferBypassAgeLockBy?: string;
  /** Servidor regional elegido por el jugador (para ranking y presencia) */
  gameServerId?: import('../config/gameServers').GameServerId;
  gameServerUpdatedAt?: number;
  /** Escudo de tormenta activo hasta (ms) — anula penalización de tormenta eléctrica */
  stormShieldUntil?: number;
  /** Refuerzo estructural activo hasta (ms) — protege durabilidad durante tornado */
  tornadoShieldUntil?: number;
  /** Manta térmica activa hasta (ms) — protege de congelamiento y energía ×2 en nevada */
  blizzardShieldUntil?: number;
  /** Filtros anti-arena activos hasta (ms) — bloquean reparaciones periódicas de tormenta de arena */
  sandstormShieldUntil?: number;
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
  | 'Spark-V5'
  | 'IronFoundry-V1'
  | 'IronFoundry-V2'
  | 'IronFoundry-V3'
  | 'IronFoundry-V4'
  | 'IronFoundry-V5'
  | 'CoreDrill-V1'
  | 'CoreDrill-V2'
  | 'CoreDrill-V3'
  | 'CoreDrill-V4'
  | 'CoreDrill-V5'
  | 'FluxReactor-V1'
  | 'FluxReactor-V2'
  | 'FluxReactor-V3'
  | 'FluxReactor-V4'
  | 'FluxReactor-V5'
  | 'SteelForge-V1'
  | 'SteelForge-V2'
  | 'SteelForge-V3'
  | 'SteelForge-V4'
  | 'SteelForge-V5'
  | 'GridMaster-V1'
  | 'GridMaster-V2'
  | 'GridMaster-V3'
  | 'GridMaster-V4'
  | 'GridMaster-V5'
  | 'MegaHash-V1'
  | 'MegaHash-V2'
  | 'MegaHash-V3'
  | 'MegaHash-V4'
  | 'MegaHash-V5';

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
  /** En inventario — no produce ni consume ciclos hasta instalarse en granja */
  inventoryPaused?: boolean;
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

/** Almacén de máquinas y cajas sin abrir (doc inventory/{uid}, escritura solo servidor) */
export interface UserInventory {
  uid: string;
  machines: ASIC[];
  unopenedBoxes: Partial<Record<string, number>>;
  consumables?: Partial<
    Record<'storm_shield' | 'tornado_shield' | 'blizzard_shield' | 'sandstorm_shield', number>
  >;
  updatedAt: number;
}

export type MachineAcquisitionDestination = 'farm' | 'inventory';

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

export interface ServerLeaderboardEntry {
  rank: number;
  nickname: string;
  isSim: boolean;
  totalProduction: number;
  machineCount: number;
  metaBotActive: boolean;
}

export interface ServerLeaderboardData {
  serverId: import('../config/gameServers').GameServerId;
  entries: ServerLeaderboardEntry[];
  myRank: number | null;
  totalPlayers: number;
  totalRealPlayers?: number;
  totalBots?: number;
  updatedAt: number;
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

export type DisasterCountermeasureId =
  | 'blizzard_use_card'
  | 'blizzard_hibernate'
  | 'storm_shelter'
  | 'storm_use_card'
  | 'sandstorm_use_card'
  | 'sandstorm_shelter'
  | 'sandstorm_filters'
  | 'sandstorm_emergency_repair'
  | 'tornado_use_card'
  | 'tornado_shield'
  | 'tornado_shelter';

export interface ActiveNaturalDisaster {
  type: NaturalDisasterType;
  startedAt: number;
  endsAt: number;
  lastSandstormRepairAt?: number;
  lastBlizzardFreezeAt?: number;
  lastTornadoGustAt?: number;
  /** Contramedida elegida para este evento (una por desastre) */
  countermeasure?: DisasterCountermeasureId;
  countermeasureActivatedAt?: number;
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

export interface ReferralMemberSummary {
  referredUid: string;
  nickname: string;
  dailyProduction: number;
  pendingMcm: number;
  totalAccruedMcm: number;
  linkedAt: number;
  expiresAt: number;
  active: boolean;
  dailyShareEstimate: number;
  daysRemaining: number;
}

// Response from Cloud Functions
export interface TransactionResponse {
  success: boolean;
  message: string;
  data?: any;
  error?: string;
}

export type CryptoDepositAsset = 'BTC' | 'USDT_BSC';

/** Activos legacy en depósitos antiguos de Firestore */
export type LegacyCryptoDepositAsset = 'TRX' | 'USDT_TRC20' | 'USDT';

export type CryptoDepositAssetStored = CryptoDepositAsset | LegacyCryptoDepositAsset;

export type CryptoDepositStatus =
  | 'waiting'
  | 'confirming'
  | 'confirmed'
  | 'sending'
  | 'partially_paid'
  | 'finished'
  | 'failed'
  | 'refunded'
  | 'expired'
  | 'cancelled';

export interface CryptoDeposit {
  id: string;
  uid: string;
  orderId: string;
  asset: CryptoDepositAssetStored;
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

export interface RegenerateCryptoDepositRequest {
  depositId: string;
  asset?: CryptoDepositAsset;
  amountUsd?: number;
}

/** Unified transaction history entry types */
export type TransactionHistoryType =
  | 'withdrawal'
  | 'deposit'
  | 'marketplace_purchase'
  | 'marketplace_sale'
  | 'mcm_transfer_sent'
  | 'mcm_transfer_received';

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
    failureReason?: string;
    counterparty?: string;
  };
}

/** Marketplace transactions stored in Firestore `user_transactions` */
export interface UserTransaction {
  id: string;
  uid: string;
  type:
    | 'marketplace_purchase'
    | 'marketplace_sale'
    | 'mcm_transfer_sent'
    | 'mcm_transfer_received';
  amountMcm: number;
  status: 'completed';
  description?: string;
  machineType?: string;
  listingId?: string;
  asicId?: string;
  counterpartyUid?: string;
  transferId?: string;
  createdAt: number;
}

export type UserNotificationType =
  | 'referral_signup'
  | 'referral_points'
  | 'referral_coupons'
  | 'referral_reward'
  | 'deposit_credited'
  | 'withdrawal_completed'
  | 'withdrawal_failed'
  | 'marketplace_purchase'
  | 'marketplace_sale'
  | 'mcm_sent'
  | 'mcm_received'
  | 'farm_job_offer_received'
  | 'farm_job_offer_accepted'
  | 'farm_job_offer_rejected'
  | 'farm_job_cancelled'
  | 'farm_job_action_reminder';

/** In-app notifications stored in Firestore `user_notifications` */
export interface UserNotification {
  id: string;
  uid: string;
  type: UserNotificationType;
  read: boolean;
  createdAt: number;
  readAt?: number;
  params?: Record<string, string | number | boolean | null>;
}

export interface FarmJobPlayer {
  uid: string;
  nickname: string;
  availableAsWorker: boolean;
  isSelf: boolean;
}

export interface FarmJobRequest {
  id: string;
  ownerUid: string;
  workerUid: string;
  ownerNickname: string;
  workerNickname: string;
  feeMcm: number;
  status: 'pending' | 'accepted' | 'rejected' | 'cancelled';
  createdAt: number;
  updatedAt: number;
}

export interface FarmJobPendingActions {
  payEnergy: boolean;
  claimRewards: boolean;
  repair: boolean;
}

export interface FarmJobAssignment {
  id: string;
  ownerUid: string;
  workerUid: string;
  ownerNickname: string;
  workerNickname: string;
  feeMcm: number;
  active: boolean;
  lastRunAt: number;
  createdAt: number;
  updatedAt: number;
  /** Solo presente en asignaciones como trabajador */
  pendingActions?: FarmJobPendingActions;
  /** Timestamp del próximo trabajo pendiente (o null si no hay) */
  nextActionAt?: number | null;
  /** Máquinas activas del dueño (snapshot mínimo para el contador de recompensa) */
  ownerAsics?: Array<{ lastClaim: number; production: number }>;
}

export interface FarmJobsState {
  availableAsWorker: boolean;
  incoming: FarmJobRequest[];
  outgoing: FarmJobRequest[];
  myAssignmentAsOwner: FarmJobAssignment | null;
  myAssignmentsAsWorker: FarmJobAssignment[];
}
