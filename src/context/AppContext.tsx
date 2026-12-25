import { createContext, useContext, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Asset, AppSettings, ExportRecord, GenerationSettings, GeometryKind, UserProfile } from '@/types';
import { loadJSON, saveJSON, uid } from '@/lib/storage';
import {
  fetchAssets,
  updateAsset as updateAssetApi,
  deleteAssetApi,
  fetchExports,
} from '@/services/api';

export interface Toast {
  id: string;
  title: string;
  message?: string;
  variant: 'success' | 'error' | 'info' | 'warning';
}

interface AppContextValue {
  assets: Asset[];
  exports: ExportRecord[];
  settings: AppSettings;
  user: UserProfile;
  toasts: Toast[];
  selectedAssetId: string | null;
  loading: boolean;
  backendConnected: boolean;
  setSelectedAssetId: (id: string | null) => void;
  addAsset: (a: Asset) => void;
  generateAsset: (settings: GenerationSettings, geometry: GeometryKind) => Asset;
  updateAsset: (id: string, patch: Partial<Asset>) => Promise<void>;
  deleteAsset: (id: string) => Promise<void>;
  toggleFavorite: (id: string) => Promise<void>;
  addExport: (e: ExportRecord) => void;
  updateSettings: (patch: Partial<AppSettings>) => void;
  updateUser: (patch: Partial<UserProfile>) => void;
  login: (email: string, name?: string) => void;
  logout: () => void;
  refreshAssets: () => Promise<void>;
  refreshExports: () => Promise<void>;
  toast: (t: Omit<Toast, 'id'>) => void;
  dismissToast: (id: string) => void;
}

const DEFAULT_USER: UserProfile = {
  name: 'Rohit Dusane',
  email: 'alex.rivera@polygen.ai',
  role: 'User',
  avatarColor: '#8B5CF6',
  bio: 'Lead 3D technical artist & procedural environment designer at PolyGen Studio.',
  joinedAt: Date.now() - 120 * 24 * 3600 * 1000,
};

const DEFAULT_SETTINGS: AppSettings = {
  theme: 'dark',
  defaultQuality: 'standard',
  defaultFormat: 'GLB',
  autoOptimize: false,
  ambientLighting: 0.6,
  notifications: true,
  reduceMotion: false,
};

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [assets, setAssets] = useState<Asset[]>(() => loadJSON<Asset[]>('pg_assets', []));
  const [exportsList, setExportsList] = useState<ExportRecord[]>(() => loadJSON<ExportRecord[]>('pg_exports', []));
  const [settings, setSettings] = useState<AppSettings>(() => loadJSON('pg_settings', DEFAULT_SETTINGS));
  const [user, setUser] = useState<UserProfile>(() => loadJSON('pg_user', DEFAULT_USER));
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [selectedAssetId, setSelectedAssetId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [backendConnected, setBackendConnected] = useState(false);

  // Sync to local cache
  useEffect(() => { saveJSON('pg_assets', assets); }, [assets]);
  useEffect(() => { saveJSON('pg_exports', exportsList); }, [exportsList]);
  useEffect(() => { saveJSON('pg_settings', settings); }, [settings]);
  useEffect(() => { saveJSON('pg_user', user); }, [user]);

  useEffect(() => {
    document.documentElement.classList.toggle('theme-light', settings.theme === 'light');
  }, [settings.theme]);

  const dismissToast = useCallback((id: string) => {
    setToasts((t) => t.filter((x) => x.id !== id));
  }, []);

  const toast = useCallback((t: Omit<Toast, 'id'>) => {
    const id = uid('toast');
    setToasts((prev) => [...prev, { ...t, id }]);
    setTimeout(() => dismissToast(id), 4200);
  }, [dismissToast]);

  const refreshAssets = useCallback(async () => {
    try {
      const serverAssets = await fetchAssets();
      setAssets(serverAssets);
      setBackendConnected(true);
    } catch {
      setBackendConnected(false);
    }
  }, []);

  const refreshExports = useCallback(async () => {
    try {
      const serverExports = await fetchExports();
      setExportsList(serverExports);
    } catch {
      // Ignored
    }
  }, []);

  // Fetch initial data from backend on boot
  useEffect(() => {
    let mounted = true;
    async function loadData() {
      setLoading(true);
      try {
        const [serverAssets, serverExports] = await Promise.allSettled([
          fetchAssets(),
          fetchExports(),
        ]);
        if (!mounted) return;
        if (serverAssets.status === 'fulfilled') {
          setAssets(serverAssets.value);
          setBackendConnected(true);
        }
        if (serverExports.status === 'fulfilled') {
          setExportsList(serverExports.value);
        }
      } finally {
        if (mounted) setLoading(false);
      }
    }
    loadData();
    return () => { mounted = false; };
  }, []);

  const addAsset = useCallback((a: Asset) => setAssets((prev) => [a, ...prev.filter(x => x.id !== a.id)]), []);

  const updateAsset = useCallback(async (id: string, patch: Partial<Asset>) => {
    setAssets((prev) => prev.map((a) => (a.id === id ? { ...a, ...patch } : a)));
    try {
      const updated = await updateAssetApi(id, patch);
      setAssets((prev) => prev.map((a) => (a.id === id ? updated : a)));
    } catch (err) {
      console.error('Failed to update asset on backend:', err);
    }
  }, []);

  const deleteAsset = useCallback(async (id: string) => {
    setAssets((prev) => prev.filter((a) => a.id !== id));
    try {
      await deleteAssetApi(id);
    } catch (err) {
      console.error('Failed to delete asset on backend:', err);
    }
  }, []);

  const toggleFavorite = useCallback(async (id: string) => {
    const target = assets.find((a) => a.id === id);
    if (!target) return;
    const newFav = !target.favorite;
    setAssets((prev) => prev.map((a) => (a.id === id ? { ...a, favorite: newFav } : a)));
    try {
      await updateAssetApi(id, { favorite: newFav });
    } catch (err) {
      console.error('Failed to toggle favorite on backend:', err);
    }
  }, [assets]);

  const generateAsset = useCallback((g: GenerationSettings, geometry: GeometryKind): Asset => {
    const fakeAsset: Asset = {
      id: uid('asset'),
      name: `${g.prompt.slice(0, 24)} 3D`,
      prompt: g.prompt,
      negativePrompt: g.negativePrompt,
      category: g.category,
      geometry,
      format: settings.defaultFormat,
      status: 'completed',
      createdAt: Date.now(),
      polygons: 12400,
      vertices: 7440,
      textures: 1,
      textureResolution: 1024,
      fileSizeMb: 1.8,
      favorite: false,
      style: g.style,
      quality: g.quality,
      color: '#8B5CF6',
    };
    setAssets((prev) => [fakeAsset, ...prev]);
    return fakeAsset;
  }, [settings.defaultFormat]);

  const addExport = useCallback((e: ExportRecord) => setExportsList((prev) => [e, ...prev]), []);

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const updateUser = useCallback((patch: Partial<UserProfile>) => {
    setUser((prev) => ({ ...prev, ...patch }));
  }, []);

  const login = useCallback((email: string, name?: string) => {
    setUser((prev) => ({
      ...prev,
      email,
      name: name || email.split('@')[0],
    }));
  }, []);

  const logout = useCallback(() => {
    setUser(DEFAULT_USER);
  }, []);

  const value = useMemo<AppContextValue>(() => ({
    assets, exports: exportsList, settings, user, toasts, selectedAssetId, loading, backendConnected,
    setSelectedAssetId, addAsset, generateAsset, updateAsset, deleteAsset,
    toggleFavorite, addExport, updateSettings, updateUser, login, logout, refreshAssets, refreshExports, toast, dismissToast,
  }), [assets, exportsList, settings, user, toasts, selectedAssetId, loading, backendConnected, addAsset, generateAsset, updateAsset, deleteAsset, toggleFavorite, addExport, updateSettings, updateUser, login, logout, refreshAssets, refreshExports, toast, dismissToast]);

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
