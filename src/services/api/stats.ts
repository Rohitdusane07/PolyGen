import { apiClient } from './client';

export interface DashboardStats {
  totalAssets: number;
  successfulGenerations: number;
  optimizedAssets: number;
  totalExports: number;
  storageUsedMb: number;
  recentGenerations: number;
}

export async function fetchDashboardStats(): Promise<DashboardStats> {
  return apiClient<DashboardStats>('/api/v1/stats');
}
