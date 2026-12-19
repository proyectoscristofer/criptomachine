import type { WithdrawalStatus } from './index';

export interface AdminWithdrawalHistoryRow {
  id: string;
  uid: string;
  email: string;
  nickname: string | null;
  amountMcm: number;
  feeMcm: number;
  netMcm: number;
  balanceAfter: number;
  status: WithdrawalStatus;
  requestedAt: number;
  processAt: number;
  completedAt: number | null;
  refundedAt: number | null;
  payoutNetwork: string | null;
  payoutAddress: string | null;
  failureReason: string | null;
}

export interface AdminWithdrawalsHistoryData {
  withdrawals: AdminWithdrawalHistoryRow[];
  total: number;
}
