import type { Asset, ExportRecord, GeometryKind, AssetCategory } from '@/types';
import { uid } from './storage';

const PALETTE = [
  '#8B5CF6',
  '#22D3EE',
  '#3B82F6',
  '#10B981',
  '#F59E0B',
  '#EF4444',
  '#A78BFA',
  '#60A5FA',
];

const NAMES: Record<GeometryKind, string[]> = {
  sword: ['Voidcleaver', 'Neon Katana', 'Rune Blade', 'Plasma Saber'],
  castle: ['Stormhold Keep', 'Lowpoly Bastion', 'Sky Citadel', 'Ruined Gate'],
  chest: ['Treasure Vault', 'Gilded Coffer', 'Cursed Chest', 'Royal Lockbox'],
  drone: ['Med Drone MK-IV', 'Recon Wasp', 'Sentinel Orb', 'Hover Medic'],
  character: ['Vanguard Hero', 'Forest Scout', 'Mecha Pilot', 'Mystic Mage'],
  rock: ['Mossy Boulder', 'Sharp Shard', 'Crag Rock', 'Lunar Stone'],
  tree: ['Ancient Oak', 'Crystal Pine', 'Bonsai', 'Deadwood'],
  crystal: ['Aether Crystal', 'Mana Shard', 'Frost Gem', 'Core Prism'],
  shield: ['Aegis Barrier', 'Bulwark Plate', 'Kite Shield', 'Energy Buckler'],
  potion: ['Health Flask', 'Mana Vial', 'Poison Brew', 'Elixir of Might'],
  helm: ['Vanguard Helm', 'Wizard Circlet', 'Bone Visor', 'Crown of Embers'],
  generic: ['Primitive Form', 'Test Mesh', 'Sample Asset', 'Demo Object'],
  vehicle: ['Hover Cruiser', 'Neon Buggy', 'Space Rover', 'Mech Walker'],
  robot: ['Iron Guardian', 'Cyber Drone Bot', 'Mech Android', 'Neon Sentinel'],
  chair: ['Ergonomic Chair', 'Throne of Code', 'Gaming Seat', 'Lab Stool'],
  table: ['Oak Desk', 'Holographic Table', 'Command Station', 'Workshop Bench'],
  dragon: ['Shadow Drake', 'Crystal Wyrm', 'Fire Drake', 'Storm Dragon'],
  shoe: ['Hover Sneaker', 'Combat Boot', 'Cyber Kick', 'Trail Runner'],
};

const PROMPTS: Record<GeometryKind, string> = {
  sword: 'A futuristic cyberpunk sword with glowing edge',
  castle: 'A low-poly medieval castle on a hill',
  chest: 'A realistic wooden treasure chest with iron bands',
  drone: 'A futuristic medical drone with hovering thrusters',
  character: 'A stylized game character with armor and cape',
  rock: 'A moss-covered boulder, stylized game prop',
  tree: 'A stylized fantasy tree with glowing leaves',
  crystal: 'A glowing aether crystal floating shard',
  shield: 'An ornate knight shield with rune engravings',
  potion: 'A glass potion flask with glowing liquid',
  helm: 'A vanguard knight helmet with plume',
  generic: 'A sample 3D primitive object',
  vehicle: 'A futuristic hover vehicle with neon trim',
  robot: 'A sci-fi robot with glowing eye sensors',
  chair: 'A sleek ergonomic gaming chair',
  table: 'A minimalist oak wood workshop table',
  dragon: 'A majestic fantasy dragon with spread wings',
  shoe: 'A futuristic hover sneaker with glowing sole',
};

const CAT: Record<GeometryKind, AssetCategory> = {
  sword: 'weapon',
  castle: 'environment',
  chest: 'prop',
  drone: 'vehicle',
  character: 'character',
  rock: 'environment',
  tree: 'environment',
  crystal: 'prop',
  shield: 'weapon',
  potion: 'prop',
  helm: 'character',
  generic: 'prop',
  vehicle: 'vehicle',
  robot: 'character',
  chair: 'prop',
  table: 'prop',
  dragon: 'creature',
  shoe: 'prop',
};

const GEOMS: GeometryKind[] = [
  'sword',
  'castle',
  'chest',
  'drone',
  'character',
  'crystal',
  'shield',
  'tree',
  'rock',
  'helm',
  'potion',
];

function pick<T>(arr: T[], i: number): T {
  return arr[i % arr.length];
}

export function createAsset(
  partial: Partial<Asset> & { prompt: string; geometry: GeometryKind },
): Asset {
  const geometry = partial.geometry;
  const style = partial.style ?? 'Stylized';
  const quality = partial.quality ?? 'standard';
  const basePolys =
    quality === 'ultra' ? 48000 : quality === 'high' ? 24000 : quality === 'standard' ? 12000 : 4200;
  const polygons = Math.round(basePolys * (0.7 + Math.random() * 0.6));
  const texRes = quality === 'ultra' ? 2048 : quality === 'high' ? 1024 : 512;
  return {
    id: uid('asset'),
    name: partial.name ?? pick(NAMES[geometry], Math.floor(Math.random() * 4)),
    prompt: partial.prompt,
    negativePrompt: partial.negativePrompt,
    category: CAT[geometry],
    geometry,
    format: partial.format ?? 'GLB',
    status: partial.status ?? 'completed',
    createdAt: partial.createdAt ?? Date.now(),
    polygons,
    vertices: Math.round(polygons * 0.6),
    textures: 4,
    textureResolution: texRes,
    fileSizeMb: +(polygons / 9000 + Math.random() * 2).toFixed(1),
    favorite: partial.favorite ?? false,
    style,
    quality,
    color: PALETTE[Math.floor(Math.random() * PALETTE.length)],
  };
}

export function seedAssets(): Asset[] {
  const now = Date.now();
  const day = 86400000;
  const items: Asset[] = [];
  GEOMS.forEach((g, i) => {
    items.push(
      createAsset({
        prompt: PROMPTS[g],
        geometry: g,
        style: ['Realistic', 'Low-poly', 'Cyberpunk', 'Stylized', 'Sci-fi'][i % 5],
        quality: (['draft', 'standard', 'high', 'ultra'] as const)[i % 4],
        createdAt: now - i * (day / 3) - Math.random() * 3600000,
        favorite: i < 3,
      }),
    );
  });
  return items;
}

export function seedExports(assets: Asset[]): ExportRecord[] {
  return assets.slice(0, 4).map((a, i) => ({
    id: uid('exp'),
    assetId: a.id,
    assetName: a.name,
    format: (['GLB', 'GLTF', 'OBJ', 'STL'] as const)[i % 4],
    textureResolution: a.textureResolution,
    polygons: a.polygons,
    fileSizeMb: a.fileSizeMb,
    createdAt: a.createdAt + 60000,
    status: 'completed',
  }));
}

export const EXAMPLE_PROMPTS: { label: string; geometry: GeometryKind; prompt: string }[] = [
  { label: 'A futuristic cyberpunk sword', geometry: 'sword', prompt: 'A futuristic cyberpunk sword with glowing neon edge' },
  { label: 'A low-poly medieval castle', geometry: 'castle', prompt: 'A low-poly medieval castle on a hill with towers' },
  { label: 'A realistic wooden treasure chest', geometry: 'chest', prompt: 'A realistic wooden treasure chest with iron bands' },
  { label: 'A futuristic medical drone', geometry: 'drone', prompt: 'A futuristic medical drone with hovering thrusters' },
  { label: 'A stylized game character', geometry: 'character', prompt: 'A stylized game character with armor and flowing cape' },
  { label: 'A glowing aether crystal', geometry: 'crystal', prompt: 'A glowing magical aether crystal shard' },
];
