import * as THREE from 'three';

export interface PBRTextureSet {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
}

const textureCache = new Map<string, PBRTextureSet>();

/** Deterministic pseudo-random helper for crisp repeatable textures */
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeCanvas(size: number) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  return { canvas, ctx };
}

function configureTexture(canvas: HTMLCanvasElement, repeatX = 1, repeatY = 1, isColor = true) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 8;
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Brushed metal PBR texture set with fine anisotropic streaks and micro-scratches.
 */
export function getBrushedMetalTextures(baseHex = '#CBD5E1', repeat = 2): PBRTextureSet {
  const key = `brushed-metal:${baseHex}:${repeat}`;
  const cached = textureCache.get(key);
  if (cached) return cached;

  const size = 512;
  const rand = mulberry32(101);
  const base = new THREE.Color(baseHex);
  const br = Math.round(base.r * 255);
  const bg = Math.round(base.g * 255);
  const bb = Math.round(base.b * 255);

  const albedo = makeCanvas(size);
  const bump = makeCanvas(size);
  const rough = makeCanvas(size);

  albedo.ctx.fillStyle = baseHex;
  albedo.ctx.fillRect(0, 0, size, size);
  bump.ctx.fillStyle = '#808080';
  bump.ctx.fillRect(0, 0, size, size);
  rough.ctx.fillStyle = '#5a5a5a';
  rough.ctx.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y++) {
    const streak = (rand() - 0.5) * 26;
    const r = Math.min(255, Math.max(0, br + streak));
    const g = Math.min(255, Math.max(0, bg + streak));
    const b = Math.min(255, Math.max(0, bb + streak));
    albedo.ctx.fillStyle = `rgba(${r},${g},${b},0.65)`;
    albedo.ctx.fillRect(0, y, size, 1);

    const bv = Math.min(255, Math.max(0, 128 + streak * 1.8));
    bump.ctx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bump.ctx.fillRect(0, y, size, 1);

    const rv = Math.min(255, Math.max(40, 92 - streak * 1.2));
    rough.ctx.fillStyle = `rgb(${rv},${rv},${rv})`;
    rough.ctx.fillRect(0, y, size, 1);
  }

  // Subtle fine micro-scratches
  for (let i = 0; i < 140; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const len = 18 + rand() * 90;
    const ang = (rand() - 0.5) * 0.25;
    bump.ctx.strokeStyle = rand() > 0.5 ? 'rgba(200,200,200,0.22)' : 'rgba(60,60,60,0.22)';
    bump.ctx.lineWidth = 0.7;
    bump.ctx.beginPath();
    bump.ctx.moveTo(x, y);
    bump.ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    bump.ctx.stroke();

    rough.ctx.strokeStyle = 'rgba(175,175,175,0.25)';
    rough.ctx.lineWidth = 0.8;
    rough.ctx.beginPath();
    rough.ctx.moveTo(x, y);
    rough.ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    rough.ctx.stroke();
  }

  const set: PBRTextureSet = {
    map: configureTexture(albedo.canvas, repeat, repeat, true),
    bumpMap: configureTexture(bump.canvas, repeat, repeat, false),
    roughnessMap: configureTexture(rough.canvas, repeat, repeat, false),
  };
  textureCache.set(key, set);
  return set;
}

/**
 * Woven carbon fiber PBR texture set with crisp twill weave sheen.
 */
export function getCarbonFiberTextures(repeat = 4): PBRTextureSet {
  const key = `carbon:${repeat}`;
  const cached = textureCache.get(key);
  if (cached) return cached;

  const size = 256;
  const tile = 16;
  const albedo = makeCanvas(size);
  const bump = makeCanvas(size);
  const rough = makeCanvas(size);

  albedo.ctx.fillStyle = '#11151d';
  albedo.ctx.fillRect(0, 0, size, size);
  bump.ctx.fillStyle = '#404040';
  bump.ctx.fillRect(0, 0, size, size);
  rough.ctx.fillStyle = '#606060';
  rough.ctx.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y += tile) {
    for (let x = 0; x < size; x += tile) {
      const parity = ((x / tile) + (y / tile)) % 2 === 0;
      const grad = parity
        ? albedo.ctx.createLinearGradient(x, y, x + tile, y)
        : albedo.ctx.createLinearGradient(x, y, x, y + tile);
      grad.addColorStop(0, '#0f131a');
      grad.addColorStop(0.5, parity ? '#2d3544' : '#242b38');
      grad.addColorStop(1, '#0f131a');
      albedo.ctx.fillStyle = grad;
      albedo.ctx.fillRect(x, y, tile - 1, tile - 1);

      bump.ctx.fillStyle = parity ? '#b8b8b8' : '#787878';
      bump.ctx.fillRect(x + 1, y + 1, tile - 2, tile - 2);

      rough.ctx.fillStyle = parity ? '#484848' : '#808080';
      rough.ctx.fillRect(x, y, tile - 1, tile - 1);
    }
  }

  const set: PBRTextureSet = {
    map: configureTexture(albedo.canvas, repeat, repeat, true),
    bumpMap: configureTexture(bump.canvas, repeat, repeat, false),
    roughnessMap: configureTexture(rough.canvas, repeat, repeat, false),
  };
  textureCache.set(key, set);
  return set;
}

/**
 * Rich aged oak wood PBR texture set with planks, grain fibers, and realistic roughness.
 */
export function getWoodTextures(baseHex = '#6D3F1E', repeat = 2): PBRTextureSet {
  const key = `wood:${baseHex}:${repeat}`;
  const cached = textureCache.get(key);
  if (cached) return cached;

  const size = 512;
  const rand = mulberry32(202);
  const base = new THREE.Color(baseHex);
  const br = Math.round(base.r * 255);
  const bg = Math.round(base.g * 255);
  const bb = Math.round(base.b * 255);

  const albedo = makeCanvas(size);
  const bump = makeCanvas(size);
  const rough = makeCanvas(size);

  albedo.ctx.fillStyle = baseHex;
  albedo.ctx.fillRect(0, 0, size, size);
  bump.ctx.fillStyle = '#808080';
  bump.ctx.fillRect(0, 0, size, size);
  rough.ctx.fillStyle = '#b4b4b4';
  rough.ctx.fillRect(0, 0, size, size);

  const plankCount = 4;
  const plankH = size / plankCount;

  for (let p = 0; p < plankCount; p++) {
    const y0 = p * plankH;
    const shade = (rand() - 0.5) * 28;
    albedo.ctx.fillStyle = `rgb(${Math.min(255, Math.max(0, br + shade))},${Math.min(255, Math.max(0, bg + shade * 0.8))},${Math.min(255, Math.max(0, bb + shade * 0.6))})`;
    albedo.ctx.fillRect(0, y0, size, plankH);

    // Fine flowing wood grain lines
    for (let i = 0; i < 64; i++) {
      const gy = y0 + (i / 64) * plankH;
      const dark = rand() > 0.35;
      albedo.ctx.strokeStyle = dark
        ? `rgba(${Math.max(0, br - 42)},${Math.max(0, bg - 28)},${Math.max(0, bb - 18)},${0.18 + rand() * 0.28})`
        : `rgba(${Math.min(255, br + 36)},${Math.min(255, bg + 24)},${Math.min(255, bb + 14)},${0.1 + rand() * 0.16})`;
      albedo.ctx.lineWidth = 1 + rand() * 2;
      albedo.ctx.beginPath();
      const freq = 0.015 + rand() * 0.025;
      const amp = 2 + rand() * 4;
      const phase = rand() * Math.PI * 2;
      for (let x = 0; x <= size; x += 16) {
        const y = gy + Math.sin(x * freq + phase) * amp;
        if (x === 0) albedo.ctx.moveTo(x, y);
        else albedo.ctx.lineTo(x, y);
      }
      albedo.ctx.stroke();

      bump.ctx.strokeStyle = dark ? 'rgba(65,65,65,0.45)' : 'rgba(175,175,175,0.3)';
      bump.ctx.lineWidth = 1.2;
      bump.ctx.beginPath();
      for (let x = 0; x <= size; x += 16) {
        const y = gy + Math.sin(x * freq + phase) * amp;
        if (x === 0) bump.ctx.moveTo(x, y);
        else bump.ctx.lineTo(x, y);
      }
      bump.ctx.stroke();
    }

    // Plank seam
    albedo.ctx.fillStyle = 'rgba(20,10,4,0.85)';
    albedo.ctx.fillRect(0, y0, size, 3);
    bump.ctx.fillStyle = '#141414';
    bump.ctx.fillRect(0, y0, size, 4);
    rough.ctx.fillStyle = '#f0f0f0';
    rough.ctx.fillRect(0, y0, size, 4);
  }

  const set: PBRTextureSet = {
    map: configureTexture(albedo.canvas, repeat, repeat, true),
    bumpMap: configureTexture(bump.canvas, repeat, repeat, false),
    roughnessMap: configureTexture(rough.canvas, repeat, repeat, false),
  };
  textureCache.set(key, set);
  return set;
}

/**
 * Carved stone masonry PBR texture set for castles, plinths, and architecture.
 */
export function getStoneMasonryTextures(baseHex = '#64748B', repeat = 2): PBRTextureSet {
  const key = `stone:${baseHex}:${repeat}`;
  const cached = textureCache.get(key);
  if (cached) return cached;

  const size = 512;
  const rand = mulberry32(303);
  const base = new THREE.Color(baseHex);
  const br = Math.round(base.r * 255);
  const bg = Math.round(base.g * 255);
  const bb = Math.round(base.b * 255);

  const albedo = makeCanvas(size);
  const bump = makeCanvas(size);
  const rough = makeCanvas(size);

  // Mortar base
  albedo.ctx.fillStyle = '#272c36';
  albedo.ctx.fillRect(0, 0, size, size);
  bump.ctx.fillStyle = '#1e1e1e';
  bump.ctx.fillRect(0, 0, size, size);
  rough.ctx.fillStyle = '#ebebeb';
  rough.ctx.fillRect(0, 0, size, size);

  const rows = 8;
  const cols = 4;
  const rowH = size / rows;
  const colW = size / cols;

  for (let r = 0; r < rows; r++) {
    const offset = r % 2 === 0 ? 0 : colW / 2;
    for (let c = -1; c <= cols; c++) {
      const x = c * colW + offset + 3;
      const y = r * rowH + 3;
      const w = colW - 6;
      const h = rowH - 6;
      const delta = (rand() - 0.5) * 34;
      albedo.ctx.fillStyle = `rgb(${Math.min(255, Math.max(0, br + delta))},${Math.min(255, Math.max(0, bg + delta))},${Math.min(255, Math.max(0, bb + delta))})`;
      albedo.ctx.fillRect(x, y, w, h);

      const bv = Math.min(255, Math.max(120, 175 + delta * 1.4));
      bump.ctx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bump.ctx.fillRect(x, y, w, h);

      const rv = Math.min(240, Math.max(150, 198 - delta));
      rough.ctx.fillStyle = `rgb(${rv},${rv},${rv})`;
      rough.ctx.fillRect(x, y, w, h);
    }
  }

  // Surface pitting & weathering noise
  for (let i = 0; i < 1600; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const s = 1 + rand() * 3;
    const light = rand() > 0.5;
    albedo.ctx.fillStyle = light ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.12)';
    albedo.ctx.fillRect(x, y, s, s);
    bump.ctx.fillStyle = light ? 'rgba(220,220,220,0.18)' : 'rgba(40,40,40,0.22)';
    bump.ctx.fillRect(x, y, s, s);
  }

  const set: PBRTextureSet = {
    map: configureTexture(albedo.canvas, repeat, repeat, true),
    bumpMap: configureTexture(bump.canvas, repeat, repeat, false),
    roughnessMap: configureTexture(rough.canvas, repeat, repeat, false),
  };
  textureCache.set(key, set);
  return set;
}

/**
 * Pebbled leather grip texture set for hilts, straps, and upholstery.
 */
export function getLeatherTextures(baseHex = '#23182e', repeat = 3): PBRTextureSet {
  const key = `leather:${baseHex}:${repeat}`;
  const cached = textureCache.get(key);
  if (cached) return cached;

  const size = 256;
  const rand = mulberry32(404);
  const albedo = makeCanvas(size);
  const bump = makeCanvas(size);
  const rough = makeCanvas(size);

  albedo.ctx.fillStyle = baseHex;
  albedo.ctx.fillRect(0, 0, size, size);
  bump.ctx.fillStyle = '#707070';
  bump.ctx.fillRect(0, 0, size, size);
  rough.ctx.fillStyle = '#c8c8c8';
  rough.ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 900; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const rad = 2 + rand() * 3.5;
    albedo.ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.15)';
    albedo.ctx.beginPath();
    albedo.ctx.arc(x, y, rad, 0, Math.PI * 2);
    albedo.ctx.fill();

    bump.ctx.fillStyle = rand() > 0.5 ? 'rgba(210,210,210,0.28)' : 'rgba(70,70,70,0.22)';
    bump.ctx.beginPath();
    bump.ctx.arc(x, y, rad * 0.85, 0, Math.PI * 2);
    bump.ctx.fill();

    rough.ctx.fillStyle = rand() > 0.5 ? 'rgba(155,155,155,0.3)' : 'rgba(220,220,220,0.3)';
    rough.ctx.beginPath();
    rough.ctx.arc(x, y, rad, 0, Math.PI * 2);
    rough.ctx.fill();
  }

  const set: PBRTextureSet = {
    map: configureTexture(albedo.canvas, repeat, repeat, true),
    bumpMap: configureTexture(bump.canvas, repeat, repeat, false),
    roughnessMap: configureTexture(rough.canvas, repeat, repeat, false),
  };
  textureCache.set(key, set);
  return set;
}

/**
 * Woven upholstery fabric texture for furniture cushions and cloaks.
 */
export function getFabricTextures(baseHex = '#6d28d9', repeat = 3): PBRTextureSet {
  const key = `fabric:${baseHex}:${repeat}`;
  const cached = textureCache.get(key);
  if (cached) return cached;

  const size = 256;
  const step = 8;
  const albedo = makeCanvas(size);
  const bump = makeCanvas(size);
  const rough = makeCanvas(size);

  albedo.ctx.fillStyle = baseHex;
  albedo.ctx.fillRect(0, 0, size, size);
  bump.ctx.fillStyle = '#808080';
  bump.ctx.fillRect(0, 0, size, size);
  rough.ctx.fillStyle = '#d8d8d8';
  rough.ctx.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y += step) {
    for (let x = 0; x < size; x += step) {
      const alt = ((x / step) + (y / step)) % 2 === 0;
      albedo.ctx.fillStyle = alt ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.09)';
      albedo.ctx.fillRect(x, y, step - 1, step - 1);
      bump.ctx.fillStyle = alt ? '#a8a8a8' : '#5e5e5e';
      bump.ctx.fillRect(x, y, step - 1, step - 1);
      rough.ctx.fillStyle = alt ? '#cfcfcf' : '#ededed';
      rough.ctx.fillRect(x, y, step - 1, step - 1);
    }
  }

  const set: PBRTextureSet = {
    map: configureTexture(albedo.canvas, repeat, repeat, true),
    bumpMap: configureTexture(bump.canvas, repeat, repeat, false),
    roughnessMap: configureTexture(rough.canvas, repeat, repeat, false),
  };
  textureCache.set(key, set);
  return set;
}

/**
 * Damascus / folded forged steel texture for sword blades & premium armor.
 */
export function getDamascusSteelTextures(repeat = 1): PBRTextureSet {
  const key = `damascus:${repeat}`;
  const cached = textureCache.get(key);
  if (cached) return cached;

  const size = 512;
  const albedo = makeCanvas(size);
  const bump = makeCanvas(size);
  const rough = makeCanvas(size);

  albedo.ctx.fillStyle = '#d5dce8';
  albedo.ctx.fillRect(0, 0, size, size);
  bump.ctx.fillStyle = '#808080';
  bump.ctx.fillRect(0, 0, size, size);
  rough.ctx.fillStyle = '#383838';
  rough.ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 42; i++) {
    const baseY = (i / 42) * size;
    const isLight = i % 2 === 0;
    albedo.ctx.strokeStyle = isLight ? 'rgba(248,250,252,0.45)' : 'rgba(100,116,139,0.42)';
    albedo.ctx.lineWidth = 4.5;
    bump.ctx.strokeStyle = isLight ? 'rgba(190,190,190,0.28)' : 'rgba(75,75,75,0.28)';
    bump.ctx.lineWidth = 4;
    rough.ctx.strokeStyle = isLight ? 'rgba(42,42,42,0.4)' : 'rgba(95,95,95,0.4)';
    rough.ctx.lineWidth = 4;

    albedo.ctx.beginPath();
    bump.ctx.beginPath();
    rough.ctx.beginPath();
    for (let x = 0; x <= size; x += 8) {
      const wave = Math.sin(x * 0.032 + i * 0.7) * 9 + Math.cos(x * 0.075 - i * 0.4) * 4;
      const y = baseY + wave;
      if (x === 0) {
        albedo.ctx.moveTo(x, y);
        bump.ctx.moveTo(x, y);
        rough.ctx.moveTo(x, y);
      } else {
        albedo.ctx.lineTo(x, y);
        bump.ctx.lineTo(x, y);
        rough.ctx.lineTo(x, y);
      }
    }
    albedo.ctx.stroke();
    bump.ctx.stroke();
    rough.ctx.stroke();
  }

  const set: PBRTextureSet = {
    map: configureTexture(albedo.canvas, repeat, repeat, true),
    bumpMap: configureTexture(bump.canvas, repeat, repeat, false),
    roughnessMap: configureTexture(rough.canvas, repeat, repeat, false),
  };
  textureCache.set(key, set);
  return set;
}

/**
 * Furrowed organic tree bark texture set.
 */
export function getBarkTextures(baseHex = '#573a24', repeat = 2): PBRTextureSet {
  const key = `bark:${baseHex}:${repeat}`;
  const cached = textureCache.get(key);
  if (cached) return cached;

  const size = 256;
  const rand = mulberry32(505);
  const albedo = makeCanvas(size);
  const bump = makeCanvas(size);
  const rough = makeCanvas(size);

  albedo.ctx.fillStyle = baseHex;
  albedo.ctx.fillRect(0, 0, size, size);
  bump.ctx.fillStyle = '#707070';
  bump.ctx.fillRect(0, 0, size, size);
  rough.ctx.fillStyle = '#e0e0e0';
  rough.ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 120; i++) {
    const x = rand() * size;
    const w = 2 + rand() * 5;
    albedo.ctx.strokeStyle = rand() > 0.45 ? 'rgba(28,16,8,0.65)' : 'rgba(130,92,62,0.35)';
    albedo.ctx.lineWidth = w;
    bump.ctx.strokeStyle = rand() > 0.45 ? 'rgba(30,30,30,0.65)' : 'rgba(210,210,210,0.45)';
    bump.ctx.lineWidth = w;

    albedo.ctx.beginPath();
    bump.ctx.beginPath();
    for (let y = 0; y <= size; y += 16) {
      const dx = Math.sin(y * 0.05 + i) * 4;
      if (y === 0) {
        albedo.ctx.moveTo(x + dx, y);
        bump.ctx.moveTo(x + dx, y);
      } else {
        albedo.ctx.lineTo(x + dx, y);
        bump.ctx.lineTo(x + dx, y);
      }
    }
    albedo.ctx.stroke();
    bump.ctx.stroke();
  }

  const set: PBRTextureSet = {
    map: configureTexture(albedo.canvas, repeat, repeat, true),
    bumpMap: configureTexture(bump.canvas, repeat, repeat, false),
    roughnessMap: configureTexture(rough.canvas, repeat, repeat, false),
  };
  textureCache.set(key, set);
  return set;
}

/** Check if a texture is managed by the shared cache so dispose helpers never destroy it */
export function isCachedTexture(tex: THREE.Texture | null | undefined): boolean {
  if (!tex) return false;
  for (const set of textureCache.values()) {
    if (set.map === tex || set.bumpMap === tex || set.roughnessMap === tex) return true;
  }
  return false;
}
