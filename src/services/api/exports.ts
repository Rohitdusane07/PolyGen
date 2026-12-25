import { apiClient, getFullUrl } from './client';
import type { ExportRecord, AssetFormat } from '@/types';

export interface ExportOptions {
  format: AssetFormat;
  textureResolution?: number;
  optimizationLevel?: string;
}

export async function exportAssetApi(
  assetId: string,
  options: ExportOptions
): Promise<ExportRecord> {
  return apiClient<ExportRecord>(`/api/v1/assets/${assetId}/export`, {
    method: 'POST',
    body: JSON.stringify(options),
  });
}

export async function fetchExports(limit: number = 50): Promise<ExportRecord[]> {
  return apiClient<ExportRecord[]>(`/api/v1/exports?limit=${limit}`);
}

export function getExportDownloadUrl(exportId: string): string {
  return getFullUrl(`/api/v1/exports/${exportId}/download`);
}
