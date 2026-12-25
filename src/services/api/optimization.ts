import { apiClient } from './client';
import type { Asset } from '@/types';

export interface OptimizationOptions {
  platform?: string;
  targetReduction?: number;
  targetPolygons?: number;
}

export interface OptimizationResult {
  success: boolean;
  assetId: string;
  originalPolygons: number;
  originalVertices: number;
  optimizedPolygons: number;
  optimizedVertices: number;
  actualReductionPct: number;
  processingTimeMs: number;
  newAsset: Asset;
  modelUrl: string;
}

export async function optimizeAssetApi(
  assetId: string,
  options: OptimizationOptions = {}
): Promise<OptimizationResult> {
  return apiClient<OptimizationResult>(`/api/v1/assets/${assetId}/optimize`, {
    method: 'POST',
    body: JSON.stringify(options),
  });
}
