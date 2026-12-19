export type CreatorApplicationStatus = 'pending' | 'reviewed' | 'accepted' | 'rejected';

export interface CreatorApplicationRecord {
  id: string;
  email: string;
  telegram: string;
  youtubeChannel: string;
  tiktokChannel: string;
  pitch: string;
  locale: string;
  status: CreatorApplicationStatus;
  createdAt: number;
  updatedAt: number;
}

export interface CreatorApplicationsAdminData {
  applications: CreatorApplicationRecord[];
  total: number;
  pendingCount: number;
}
