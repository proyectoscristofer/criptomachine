export type BugReportStatus = 'pending' | 'reviewed' | 'resolved' | 'dismissed';

export interface BugReportRecord {
  id: string;
  description: string;
  telegram: string;
  locale: string;
  page: string;
  userAgent: string;
  source: string;
  status: BugReportStatus;
  createdAt: number;
  updatedAt: number;
}

export interface BugReportsAdminData {
  reports: BugReportRecord[];
  total: number;
  pendingCount: number;
}
