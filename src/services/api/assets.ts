import { apiClient, getFullUrl } from './client';
import type { Asset } from '@/types';

export interface AssetFilterParams {
  query?: string;
  category?: string;
  format?: string;
  favorite?: boolean;
  sort?: string;
  skip?: number;
  limit?: number;
}

export async function fetchAssets(params: AssetFilterParams = {}): Promise<Asset[]> {
  const queryParts: string[] = [];
  if (params.query) queryParts.push(`query=${encodeURIComponent(params.query)}`);
  if (params.category && params.category !== 'all') queryParts.push(`category=${encodeURIComponent(params.category)}`);
  if (params.format && params.format !== 'all') queryParts.push(`format=${encodeURIComponent(params.format)}`);
  if (params.favorite !== undefined) queryParts.push(`favorite=${params.favorite}`);
  if (params.sort) queryParts.push(`sort=${encodeURIComponent(params.sort)}`);
  if (params.skip !== undefined) queryParts.push(`skip=${params.skip}`);
  if (params.limit !== undefined) queryParts.push(`limit=${params.limit}`);

  const queryString = queryParts.length > 0 ? `?${queryParts.join('&')}` : '';
  return apiClient<Asset[]>(`/api/v1/assets${queryString}`);
}

export async function fetchAsset(id: string): Promise<Asset> {
  return apiClient<Asset>(`/api/v1/assets/${id}`);
}

export async function updateAsset(id: string, patch: Partial<Asset>): Promise<Asset> {
  return apiClient<Asset>(`/api/v1/assets/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(patch),
  });
}

export async function deleteAssetApi(id: string): Promise<{ success: boolean; message: string }> {
  return apiClient<{ success: boolean; message: string }>(`/api/v1/assets/${id}`, {
    method: 'DELETE',
  });
}

export async function uploadAsset(formData: FormData): Promise<Asset> {
  return apiClient<Asset>('/api/v1/assets/upload', {
    method: 'POST',
    body: formData,
  });
}

export function getAssetDownloadUrl(id: string): string {
  return getFullUrl(`/api/v1/assets/${id}/download`);
}

export function getAssetPreviewUrl(id: string): string {
  return getFullUrl(`/api/v1/assets/${id}/preview`);
}

export async function bulkDownloadAssetsApi(assetIds: string[]): Promise<void> {
  const url = getFullUrl('/api/v1/assets/bulk-download');
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(assetIds),
  });
  if (!response.ok) throw new Error('Failed to generate bulk download archive');
  const blob = await response.blob();
  const downloadUrl = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = downloadUrl;
  a.download = 'polygen_assets_bundle.zip';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.URL.revokeObjectURL(downloadUrl);
}
