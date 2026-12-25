import { apiClient } from './client';
import type { GenerationJob, GenerationJobStatus } from '@/types';

export interface GenerationPayload {
  prompt: string;
  negativePrompt?: string;
  style?: string;
  model?: string;
  quality?: string;
  category?: string;
  seed?: number;
  provider?: string;
}

export async function createGenerationJob(payload: GenerationPayload): Promise<GenerationJob> {
  return apiClient<GenerationJob>('/api/v1/generation', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function getGenerationJob(jobId: string): Promise<GenerationJob> {
  return apiClient<GenerationJob>(`/api/v1/generation/${jobId}`);
}

export async function getGenerationStatus(jobId: string): Promise<GenerationJobStatus> {
  return apiClient<GenerationJobStatus>(`/api/v1/generation/${jobId}/status`);
}

export async function getGenerationHistory(limit: number = 20): Promise<GenerationJob[]> {
  return apiClient<GenerationJob[]>(`/api/v1/generation/history?limit=${limit}`);
}

export async function cancelGenerationJobApi(jobId: string): Promise<{ success: boolean; message: string }> {
  return apiClient<{ success: boolean; message: string }>(`/api/v1/generation/${jobId}`, {
    method: 'DELETE',
  });
}
