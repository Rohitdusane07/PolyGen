import type { LucideIcon } from 'lucide-react';

export type IconType = LucideIcon;

export type AssetStatus = 'completed' | 'processing' | 'failed' | 'draft';
export type AssetFormat = 'GLB' | 'GLTF' | 'OBJ' | 'STL' | 'FBX';
export type AssetCategory =
  | 'weapon'
  | 'character'
  | 'environment'
  | 'prop'
  | 'vehicle'
  | 'creature';

export type GeometryKind =
  | 'sword'
  | 'castle'
  | 'chest'
  | 'drone'
  | 'character'
  | 'robot'
  | 'rock'
  | 'tree'
  | 'crystal'
  | 'shield'
  | 'potion'
  | 'helm'
  | 'chair'
  | 'table'
  | 'vehicle'
  | 'dragon'
  | 'shoe'
  | 'generic';

export interface Asset {
  id: string;
  name: string;
  prompt: string;
  negativePrompt?: string;
  category: AssetCategory;
  geometry: GeometryKind;
  format: AssetFormat;
  status: AssetStatus;
  createdAt: number;
  polygons: number;
  vertices: number;
  textures: number;
  textureResolution: number;
  fileSizeMb: number;
  favorite: boolean;
  style: string;
  quality: 'draft' | 'standard' | 'high' | 'ultra';
  color: string;
  modelUrl?: string;
  downloadUrl?: string;
  thumbnailUrl?: string;
  optimizedFromId?: string;
  sourceProvider?: string;
}

export interface GenerationJob {
  id: string;
  type: string;
  status: 'queued' | 'initializing' | 'generating_mesh' | 'generating_texture' | 'optimizing' | 'completed' | 'failed';
  stage: string;
  progress: number;
  prompt: string;
  negativePrompt?: string;
  style: string;
  quality: string;
  category: string;
  provider: string;
  assetId?: string;
  error?: string;
  createdAt: number;
  updatedAt: number;
  completedAt?: number;
}

export interface GenerationJobStatus {
  id: string;
  status: 'queued' | 'initializing' | 'generating_mesh' | 'generating_texture' | 'optimizing' | 'completed' | 'failed';
  stage: string;
  progress: number;
  error?: string;
  assetId?: string;
  asset?: Asset;
}

export interface GenerationSettings {
  prompt: string;
  negativePrompt: string;
  style: string;
  model: string;
  quality: 'draft' | 'standard' | 'high' | 'ultra';
  category: AssetCategory;
  seed: number;
  provider?: string;
}

export interface UserProfile {
  name: string;
  email: string;
  role: string;
  avatarColor: string;
  bio?: string;
  joinedAt?: number;
}

export interface ExportRecord {
  id: string;
  assetId: string;
  assetName: string;
  format: AssetFormat;
  textureResolution: number;
  polygons: number;
  fileSizeMb: number;
  createdAt: number;
  status: 'completed' | 'processing' | 'failed';
  downloadUrl?: string;
  error?: string;
}

export interface AppSettings {
  theme: 'dark' | 'light';
  defaultQuality: 'draft' | 'standard' | 'high' | 'ultra';
  defaultFormat: AssetFormat;
  autoOptimize: boolean;
  ambientLighting: number;
  notifications: boolean;
  reduceMotion: boolean;
}

export const STYLES = [
  'Realistic',
  'Stylized',
  'Low-poly',
  'Cartoon',
  'Cyberpunk',
  'Fantasy',
  'Sci-fi',
  'Pixel-art',
] as const;

export const MODELS = [
  { id: 'polygen-v2', name: 'PolyGen v2', desc: 'Best quality, balanced speed' },
  { id: 'polygen-fast', name: 'PolyGen Fast', desc: 'Drafts in seconds' },
  { id: 'polygen-pro', name: 'PolyGen Pro', desc: 'Maximum detail, slower' },
] as const;

export const CATEGORIES: { id: AssetCategory; label: string }[] = [
  { id: 'weapon', label: 'Weapons' },
  { id: 'character', label: 'Characters' },
  { id: 'environment', label: 'Environment' },
  { id: 'prop', label: 'Props' },
  { id: 'vehicle', label: 'Vehicles' },
  { id: 'creature', label: 'Creatures' },
];

export const FORMATS: AssetFormat[] = ['GLB', 'GLTF', 'OBJ', 'STL'];
