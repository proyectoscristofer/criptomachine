export interface ReferralFirstPurchasePromoUser {
  uid: string;
  nickname: string;
  addedAt: number;
  addedBy: string;
}

export interface ReferralFirstPurchasePromoAdminData {
  users: ReferralFirstPurchasePromoUser[];
  total: number;
}
