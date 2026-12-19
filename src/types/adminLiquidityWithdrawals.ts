export type AdminLiquidityWithdrawalStatus = 'pending' | 'processing';

export interface AdminLiquidityWithdrawalRow {
  id: string;
  uid: string;
  email: string;
  nickname: string | null;
  amountMcm: number;
  feeMcm: number;
  netMcm: number;
  status: AdminLiquidityWithdrawalStatus;
  payoutNetwork: string | null;
  payoutAddress: string | null;
  requestedAt: number;
  payoutRetryAt: number | null;
  payoutRetryCount: number;
  payoutDeferredReason: string | null;
  /** Pausado por operador: el jugador sigue viendo el retiro en proceso */
  systemPaused: boolean;
  /** Pausado a nivel de cuenta: todos los retiros del usuario quedan congelados */
  userPaused: boolean;
  blocked: boolean;
  blockedReason: string | null;
}

export interface AdminLiquidityWithdrawalsData {
  withdrawals: AdminLiquidityWithdrawalRow[];
  totalNetMcm: number;
  count: number;
}
