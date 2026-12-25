import { apiClient } from './client';

export interface ProviderInfo {
  id: string;
  name: string;
  configured: boolean;
  description: string;
  requiredEnv: string;
}

export interface ProviderSettings {
  activeProvider: string;
  providers: Record<string, ProviderInfo>;
}

export async function fetchProviderSettings(): Promise<ProviderSettings> {
  return apiClient<ProviderSettings>('/api/v1/settings/providers');
}

export async function updateProviderSettings(
  provider: string,
  apiKey: string
): Promise<{ success: boolean; message: string }> {
  return apiClient<{ success: boolean; message: string }>('/api/v1/settings/providers', {
    method: 'POST',
    body: JSON.stringify({ provider, apiKey }),
  });
}

export async function testProviderConnection(
  provider: string,
  apiKey?: string
): Promise<{ success: boolean; provider: string; message: string }> {
  return apiClient<{ success: boolean; provider: string; message: string }>(
    '/api/v1/settings/test-connection',
    {
      method: 'POST',
      body: JSON.stringify({ provider, apiKey }),
    }
  );
}

export async function resetAssetLibraryApi(): Promise<{ success: boolean; deletedCount: number }> {
  return apiClient<{ success: boolean; deletedCount: number }>('/api/v1/settings/library', {
    method: 'DELETE',
  });
}
