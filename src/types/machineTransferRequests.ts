export type MachineTransferRequestStatus = 'pending' | 'approved' | 'rejected';
export type MachineTransferReviewDecision = 'approved' | 'rejected';

export interface MachineTransferRequestRecord {
  id: string;
  senderUid: string;
  senderEmail: string;
  recipientUid: string;
  recipientEmail: string;
  recipientLabel: string;
  originalAsicId: string;
  asicType: string;
  asicLevel: number;
  asicStatus: string;
  fee: number;
  status: MachineTransferRequestStatus;
  createdAt: number;
  updatedAt: number;
  reviewedAt: number | null;
  reviewedBy: string | null;
}

export interface MachineTransferRequestsAdminData {
  requests: MachineTransferRequestRecord[];
  total: number;
  pendingCount: number;
}
