import { useMemo } from 'react';
import * as THREE from 'three';
import type { GeometryKind } from '@/types';
import {
  getBrushedMetalTextures,
  getCarbonFiberTextures,
  getWoodTextures,
  getStoneMasonryTextures,
  getLeatherTextures,
  getFabricTextures,
  getDamascusSteelTextures,
  getBarkTextures,
  isCachedTexture,
  type PBRTextureSet,
} from './textures';

/**
 * Studio-grade procedural 3D asset builder.
 * Uses beveled ExtrudeGeometry, LatheGeometry, TubeGeometry along spline curves,
 * and procedural PBR texture sets (albedo, bump, roughness) with physically based
 * materials (clearcoat, transmission, iridescence, metalness, roughness).
 */

interface MatOpts {
  color?: string;
  wireframe?: boolean;
  metalness?: number;
  roughness?: number;
  emissive?: string;
  emissiveIntensity?: number;
  clearcoat?: number;
  clearcoatRoughness?: number;
  transmission?: number;
  thickness?: number;
  ior?: number;
  iridescence?: number;
  transparent?: boolean;
  opacity?: number;
  bumpScale?: number;
  textures?: PBRTextureSet;
  side?: THREE.Side;
}

function pbrMat(opts: MatOpts): THREE.MeshPhysicalMaterial {
  const m = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(opts.color ?? '#CBD5E1'),
    metalness: opts.metalness ?? 0.2,
    roughness: opts.roughness ?? 0.45,
    wireframe: opts.wireframe ?? false,
    clearcoat: opts.clearcoat ?? 0,
    clearcoatRoughness: opts.clearcoatRoughness ?? 0.15,
    iridescence: opts.iridescence ?? 0,
    side: opts.side ?? THREE.FrontSide,
  });

  if (opts.emissive) {
    m.emissive = new THREE.Color(opts.emissive);
    m.emissiveIntensity = opts.emissiveIntensity ?? 0.6;
  }

  if (opts.transmission && opts.transmission > 0 && !opts.wireframe) {
    m.transmission = opts.transmission;
    m.thickness = opts.thickness ?? 0.8;
    m.ior = opts.ior ?? 1.5;
    m.transparent = true;
    m.opacity = opts.opacity ?? 0.92;
  } else if (opts.transparent) {
    m.transparent = true;
    m.opacity = opts.opacity ?? 0.85;
  }

  if (opts.textures && !opts.wireframe) {
    m.map = opts.textures.map;
    m.bumpMap = opts.textures.bumpMap;
    m.bumpScale = opts.bumpScale ?? 0.025;
    m.roughnessMap = opts.textures.roughnessMap;
  }

  return m;
}

function addMesh(
  parent: THREE.Object3D,
  geo: THREE.BufferGeometry,
  material: THREE.Material,
  pos: [number, number, number] = [0, 0, 0],
  rot: [number, number, number] = [0, 0, 0],
  scale?: [number, number, number]
): THREE.Mesh {
  const m = new THREE.Mesh(geo, material);
  m.position.set(...pos);
  m.rotation.set(...rot);
  if (scale) m.scale.set(...scale);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

/** Build a clean beveled hexagonal crystal spire */
function createCrystalSpireGeo(radius: number, height: number, tipHeight: number, sides = 6): THREE.BufferGeometry {
  const profile: THREE.Vector2[] = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(radius * 0.92, 0.0),
    new THREE.Vector2(radius * 1.0, height * 0.2),
    new THREE.Vector2(radius * 0.86, height),
    new THREE.Vector2(0.0, height + tipHeight),
  ];
  const geo = new THREE.LatheGeometry(profile, sides);
  geo.computeVertexNormals();
  return geo;
}

/** Cleanly dispose all geometries, materials, and non-cached textures in a group */
export function disposeObject3D(root: THREE.Object3D | null | undefined) {
  if (!root) return;
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();

  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      if (obj.geometry) geometries.add(obj.geometry);
      if (Array.isArray(obj.material)) obj.material.forEach((m) => materials.add(m));
      else if (obj.material) materials.add(obj.material);
    }
  });

  geometries.forEach((g) => g.dispose());
  materials.forEach((m) => {
    const std = m as THREE.MeshStandardMaterial;
    const maps = [std.map, std.bumpMap, std.normalMap, std.roughnessMap, std.metalnessMap, std.emissiveMap];
    maps.forEach((t) => {
      if (t && !isCachedTexture(t)) t.dispose();
    });
    m.dispose();
  });
}

export interface ProceduralProps {
  kind: GeometryKind;
  color: string;
  wireframe?: boolean;
}

export function useProceduralGeometry(kind: GeometryKind, color: string, wireframe = false) {
  return useMemo(() => buildGroup(kind, color, wireframe), [kind, color, wireframe]);
}

export function buildGroup(kind: GeometryKind, color: string, wireframe: boolean): THREE.Group {
  const g = new THREE.Group();
  const cyan = '#22D3EE';
  const gold = '#F59E0B';
  const violet = color || '#8B5CF6';

  switch (kind) {
    case 'sword': {
      const damascus = getDamascusSteelTextures(1);
      const brushedGold = getBrushedMetalTextures('#EAB308', 2);
      const brushedSteel = getBrushedMetalTextures('#64748B', 2);
      const leather = getLeatherTextures('#1E132B', 3);

      const bladeMat = pbrMat({
        color: '#E2E8F0',
        metalness: 0.96,
        roughness: 0.16,
        clearcoat: 0.4,
        textures: damascus,
        bumpScale: 0.012,
        wireframe,
      });
      const goldMat = pbrMat({
        color: '#FBBF24',
        metalness: 0.94,
        roughness: 0.22,
        textures: brushedGold,
        bumpScale: 0.015,
        wireframe,
      });
      const darkSteelMat = pbrMat({
        color: '#334155',
        metalness: 0.88,
        roughness: 0.34,
        textures: brushedSteel,
        bumpScale: 0.015,
        wireframe,
      });
      const gripMat = pbrMat({
        color: '#2A193D',
        metalness: 0.05,
        roughness: 0.82,
        textures: leather,
        bumpScale: 0.03,
        wireframe,
      });
      const runeMat = pbrMat({
        color: '#C4B5FD',
        emissive: violet,
        emissiveIntensity: 1.5,
        metalness: 0.1,
        roughness: 0.15,
        wireframe,
      });
      const gemMat = pbrMat({
        color: cyan,
        emissive: cyan,
        emissiveIntensity: 1.1,
        metalness: 0.1,
        roughness: 0.05,
        transmission: 0.45,
        ior: 2.0,
        clearcoat: 1,
        wireframe,
      });

      // Sculpted tapered beveled greatsword blade via ExtrudeGeometry
      const bladeShape = new THREE.Shape();
      bladeShape.moveTo(0, 1.85);
      bladeShape.lineTo(0.115, 1.38);
      bladeShape.lineTo(0.145, 0.2);
      bladeShape.lineTo(0.165, -0.34);
      bladeShape.lineTo(-0.165, -0.34);
      bladeShape.lineTo(-0.145, 0.2);
      bladeShape.lineTo(-0.115, 1.38);
      bladeShape.closePath();

      const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, {
        depth: 0.036,
        bevelEnabled: true,
        bevelThickness: 0.026,
        bevelSize: 0.022,
        bevelSegments: 3,
      });
      bladeGeo.center();
      addMesh(g, bladeGeo, bladeMat, [0, 0.68, 0]);

      // Recessed central energy fuller channel on both faces
      const fullerGeo = new THREE.BoxGeometry(0.032, 1.58, 0.095);
      addMesh(g, fullerGeo, runeMat, [0, 0.56, 0]);
      // Side micro-fuller metal ridges
      [-0.042, 0.042].forEach((rx) => {
        addMesh(g, new THREE.BoxGeometry(0.018, 1.62, 0.084), darkSteelMat, [rx, 0.56, 0]);
      });

      // Decorative ricasso collar above guard
      addMesh(g, new THREE.BoxGeometry(0.36, 0.14, 0.13), darkSteelMat, [0, -0.3, 0]);
      addMesh(g, new THREE.BoxGeometry(0.4, 0.035, 0.15), goldMat, [0, -0.23, 0]);

      // Swept winged crossguard built with ExtrudeGeometry
      const guardShape = new THREE.Shape();
      guardShape.moveTo(-0.62, 0.11);
      guardShape.quadraticCurveTo(-0.34, -0.05, -0.14, -0.07);
      guardShape.lineTo(0.14, -0.07);
      guardShape.quadraticCurveTo(0.34, -0.05, 0.62, 0.11);
      guardShape.quadraticCurveTo(0.42, 0.09, 0.18, 0.075);
      guardShape.lineTo(-0.18, 0.075);
      guardShape.quadraticCurveTo(-0.42, 0.09, -0.62, 0.11);

      const guardGeo = new THREE.ExtrudeGeometry(guardShape, {
        depth: 0.11,
        bevelEnabled: true,
        bevelThickness: 0.025,
        bevelSize: 0.02,
        bevelSegments: 3,
      });
      guardGeo.center();
      addMesh(g, guardGeo, goldMat, [0, -0.4, 0]);

      // Guard centerpiece bezel + glowing gem on front & back
      addMesh(g, new THREE.CylinderGeometry(0.11, 0.12, 0.21, 8), darkSteelMat, [0, -0.4, 0], [Math.PI / 2, Math.PI / 8, 0]);
      addMesh(g, new THREE.OctahedronGeometry(0.08, 0), gemMat, [0, -0.4, 0.095]);
      addMesh(g, new THREE.OctahedronGeometry(0.08, 0), gemMat, [0, -0.4, -0.095]);

      // Ribbed ergonomic Lathe grip
      const gripPts: THREE.Vector2[] = [];
      for (let i = 0; i <= 24; i++) {
        const t = i / 24;
        const y = -0.34 + t * 0.68;
        const swell = 0.058 + Math.sin(t * Math.PI) * 0.016;
        const rib = Math.sin(t * Math.PI * 10) * 0.006;
        gripPts.push(new THREE.Vector2(swell + rib, y));
      }
      addMesh(g, new THREE.LatheGeometry(gripPts, 24), gripMat, [0, -0.82, 0]);

      // Twisted golden ferrule rings on grip
      [-0.56, -0.82, -1.08].forEach((ry) => {
        addMesh(g, new THREE.TorusGeometry(0.072, 0.014, 12, 28), goldMat, [0, ry, 0], [Math.PI / 2, 0, 0]);
      });

      // Ornate faceted crown pommel
      addMesh(g, new THREE.CylinderGeometry(0.085, 0.06, 0.12, 12), darkSteelMat, [0, -1.2, 0]);
      addMesh(g, new THREE.DodecahedronGeometry(0.13, 0), goldMat, [0, -1.34, 0]);
      addMesh(g, new THREE.OctahedronGeometry(0.068, 0), gemMat, [0, -1.46, 0]);
      break;
    }

    case 'shield': {
      const steelTex = getBrushedMetalTextures('#94A3B8', 2);
      const goldTex = getBrushedMetalTextures('#EAB308', 2);
      const steelMat = pbrMat({
        color: '#CBD5E1',
        metalness: 0.9,
        roughness: 0.28,
        textures: steelTex,
        bumpScale: 0.02,
        wireframe,
      });
      const darkArmorMat = pbrMat({
        color: '#1E293B',
        metalness: 0.78,
        roughness: 0.36,
        textures: steelTex,
        bumpScale: 0.022,
        wireframe,
      });
      const accentPlateMat = pbrMat({
        color: violet,
        metalness: 0.55,
        roughness: 0.32,
        clearcoat: 0.6,
        clearcoatRoughness: 0.15,
        wireframe,
      });
      const goldMat = pbrMat({
        color: '#FBBF24',
        metalness: 0.95,
        roughness: 0.2,
        textures: goldTex,
        bumpScale: 0.015,
        wireframe,
      });
      const gemMat = pbrMat({
        color: cyan,
        emissive: cyan,
        emissiveIntensity: 1.2,
        metalness: 0.1,
        roughness: 0.08,
        clearcoat: 1,
        wireframe,
      });

      // Outer beveled heater shield silhouette
      const outer = new THREE.Shape();
      outer.moveTo(0, 1.05);
      outer.quadraticCurveTo(0.75, 1.02, 0.85, 0.72);
      outer.quadraticCurveTo(0.84, -0.25, 0, -1.12);
      outer.quadraticCurveTo(-0.84, -0.25, -0.85, 0.72);
      outer.quadraticCurveTo(-0.75, 1.02, 0, 1.05);

      const outerGeo = new THREE.ExtrudeGeometry(outer, {
        depth: 0.09,
        bevelEnabled: true,
        bevelThickness: 0.04,
        bevelSize: 0.035,
        bevelSegments: 4,
      });
      outerGeo.center();
      addMesh(g, outerGeo, goldMat, [0, 0, 0]);

      // Recessed steel inner field
      const inner = new THREE.Shape();
      inner.moveTo(0, 0.9);
      inner.quadraticCurveTo(0.64, 0.88, 0.72, 0.62);
      inner.quadraticCurveTo(0.7, -0.2, 0, -0.95);
      inner.quadraticCurveTo(-0.7, -0.2, -0.72, 0.62);
      inner.quadraticCurveTo(-0.64, 0.88, 0, 0.9);

      const innerGeo = new THREE.ExtrudeGeometry(inner, {
        depth: 0.075,
        bevelEnabled: true,
        bevelThickness: 0.025,
        bevelSize: 0.02,
        bevelSegments: 3,
      });
      innerGeo.center();
      addMesh(g, innerGeo, darkArmorMat, [0, 0, 0.04]);

      // Painted enameled heraldic upper panel
      const emblem = new THREE.Shape();
      emblem.moveTo(0, 0.8);
      emblem.quadraticCurveTo(0.54, 0.78, 0.62, 0.56);
      emblem.quadraticCurveTo(0.6, -0.14, 0, -0.82);
      emblem.quadraticCurveTo(-0.6, -0.14, -0.62, 0.56);
      emblem.quadraticCurveTo(-0.54, 0.78, 0, 0.8);
      const emblemGeo = new THREE.ExtrudeGeometry(emblem, { depth: 0.02, bevelEnabled: false });
      emblemGeo.center();
      addMesh(g, emblemGeo, accentPlateMat, [0, 0, 0.088]);

      // Cross reinforcement bands
      addMesh(g, new THREE.BoxGeometry(0.11, 1.62, 0.06), steelMat, [0, -0.02, 0.115]);
      addMesh(g, new THREE.BoxGeometry(1.18, 0.11, 0.06), steelMat, [0, 0.18, 0.115]);

      // Central domed steel boss + golden bezel collar + glowing gem
      addMesh(g, new THREE.TorusGeometry(0.24, 0.036, 16, 36), goldMat, [0, 0.18, 0.13]);
      addMesh(g, new THREE.SphereGeometry(0.22, 32, 20, 0, Math.PI * 2, 0, Math.PI / 2), steelMat, [0, 0.18, 0.13], [Math.PI / 2, 0, 0]);
      addMesh(g, new THREE.OctahedronGeometry(0.08, 1), gemMat, [0, 0.18, 0.34]);

      // Perimeter brass rivets
      const rivetPts: [number, number][] = [
        [-0.52, 0.86], [0.52, 0.86], [-0.74, 0.55], [0.74, 0.55],
        [-0.68, 0.12], [0.68, 0.12], [-0.52, -0.34], [0.52, -0.34],
        [-0.28, -0.72], [0.28, -0.72], [0, 0.94], [0, -0.96],
      ];
      const rivetGeo = new THREE.SphereGeometry(0.032, 12, 12);
      rivetPts.forEach(([rx, ry]) => addMesh(g, rivetGeo, goldMat, [rx, ry, 0.105]));
      // Back leather arm straps
      addMesh(g, new THREE.TorusGeometry(0.24, 0.032, 10, 20, Math.PI), darkArmorMat, [-0.18, 0.12, -0.09], [0, Math.PI / 2, Math.PI / 2]);
      addMesh(g, new THREE.TorusGeometry(0.24, 0.032, 10, 20, Math.PI), darkArmorMat, [0.22, 0.12, -0.09], [0, Math.PI / 2, Math.PI / 2]);
      break;
    }

    case 'crystal': {
      const stoneTex = getStoneMasonryTextures('#334155', 2);
      const rockMat = pbrMat({
        color: '#1E293B',
        metalness: 0.15,
        roughness: 0.88,
        textures: stoneTex,
        bumpScale: 0.05,
        wireframe,
      });
      const crystalMain = pbrMat({
        color: '#C4B5FD',
        emissive: violet,
        emissiveIntensity: 0.55,
        metalness: 0.08,
        roughness: 0.06,
        clearcoat: 1.0,
        clearcoatRoughness: 0.05,
        transmission: 0.72,
        thickness: 1.2,
        ior: 1.65,
        iridescence: 0.85,
        wireframe,
      });
      const crystalSub = pbrMat({
        color: '#67E8F9',
        emissive: cyan,
        emissiveIntensity: 0.45,
        metalness: 0.08,
        roughness: 0.08,
        clearcoat: 1.0,
        transmission: 0.65,
        thickness: 0.9,
        ior: 1.55,
        iridescence: 0.75,
        wireframe,
      });
      const coreGlow = pbrMat({
        color: '#FFFFFF',
        emissive: violet,
        emissiveIntensity: 2.0,
        roughness: 0.1,
        wireframe,
      });
      const goldTrim = pbrMat({ color: gold, metalness: 0.95, roughness: 0.22, wireframe });

      // Sculpted basalt rock cluster plinth
      addMesh(g, new THREE.CylinderGeometry(0.82, 1.06, 0.34, 9), rockMat, [0, -0.82, 0]);
      addMesh(g, new THREE.DodecahedronGeometry(0.56, 1), rockMat, [-0.28, -0.68, 0.18], [0.2, 0.5, 0.1], [1.2, 0.45, 1.0]);
      addMesh(g, new THREE.DodecahedronGeometry(0.45, 1), rockMat, [0.36, -0.7, -0.22], [0.4, 0.1, 0.3], [1.1, 0.42, 0.9]);
      // Subtle brass rune containment ring
      addMesh(g, new THREE.TorusGeometry(0.86, 0.024, 12, 48), goldTrim, [0, -0.64, 0], [Math.PI / 2, 0, 0]);

      // Central hero faceted hexagonal crystal spire
      addMesh(g, createCrystalSpireGeo(0.38, 1.38, 0.56, 6), crystalMain, [0, -0.64, 0], [0.04, 0.25, -0.04]);
      // Glowing energy core filament inside hero spire
      addMesh(g, new THREE.OctahedronGeometry(0.16, 1), coreGlow, [0, 0.18, 0], [0, 0, 0], [0.65, 2.2, 0.65]);

      // Secondary angled spires
      addMesh(g, createCrystalSpireGeo(0.24, 0.92, 0.36, 6), crystalSub, [0.44, -0.64, 0.22], [0.28, 0.6, -0.34]);
      addMesh(g, createCrystalSpireGeo(0.22, 0.78, 0.34, 6), crystalMain, [-0.46, -0.64, 0.12], [0.15, -0.4, 0.38]);
      addMesh(g, createCrystalSpireGeo(0.18, 0.64, 0.28, 6), crystalSub, [-0.18, -0.64, -0.42], [-0.36, 0.2, 0.18]);
      addMesh(g, createCrystalSpireGeo(0.16, 0.52, 0.24, 6), crystalMain, [0.28, -0.64, -0.34], [-0.28, 0.9, -0.3]);

      // Orbiting floating crystal shards
      addMesh(g, createCrystalSpireGeo(0.08, 0.22, 0.14, 6), crystalSub, [0.68, 0.68, 0.18], [0.5, 0.2, -0.4]);
      addMesh(g, createCrystalSpireGeo(0.07, 0.18, 0.12, 6), crystalMain, [-0.62, 0.88, -0.15], [-0.4, 0.5, 0.3]);
      break;
    }

    case 'chest': {
      const woodTex = getWoodTextures('#6E4020', 2);
      const metalTex = getBrushedMetalTextures('#334155', 2);
      const goldTex = getBrushedMetalTextures('#EAB308', 2);

      const woodMat = pbrMat({
        color: '#8B542A',
        metalness: 0.04,
        roughness: 0.76,
        textures: woodTex,
        bumpScale: 0.035,
        wireframe,
      });
      const ironMat = pbrMat({
        color: '#2A313C',
        metalness: 0.88,
        roughness: 0.4,
        textures: metalTex,
        bumpScale: 0.02,
        wireframe,
      });
      const goldMat = pbrMat({
        color: '#FBBF24',
        metalness: 0.94,
        roughness: 0.22,
        textures: goldTex,
        bumpScale: 0.015,
        wireframe,
      });
      const coinMat = pbrMat({ color: '#FDE047', metalness: 0.96, roughness: 0.16, emissive: '#D97706', emissiveIntensity: 0.25, wireframe });
      const gemViolet = pbrMat({ color: violet, emissive: violet, emissiveIntensity: 1.1, roughness: 0.08, clearcoat: 1, wireframe });
      const gemCyan = pbrMat({ color: cyan, emissive: cyan, emissiveIntensity: 1.1, roughness: 0.08, clearcoat: 1, wireframe });

      // Beveled base oak trunk body
      addMesh(g, new THREE.BoxGeometry(1.66, 0.74, 1.08), woodMat, [0, -0.32, 0]);
      // Corner timber trim posts
      [[-0.81, -0.52], [0.81, -0.52], [-0.81, 0.52], [0.81, 0.52]].forEach(([px, pz]) => {
        addMesh(g, new THREE.BoxGeometry(0.11, 0.78, 0.11), ironMat, [px, -0.32, pz]);
      });

      // Horizontal base & rim iron/gold bands
      addMesh(g, new THREE.BoxGeometry(1.74, 0.07, 1.15), goldMat, [0, -0.66, 0]);
      addMesh(g, new THREE.BoxGeometry(1.74, 0.08, 1.15), goldMat, [0, 0.03, 0]);
      // Vertical reinforcement straps
      [-0.52, 0.52].forEach((sx) => {
        addMesh(g, new THREE.BoxGeometry(0.12, 0.78, 1.16), ironMat, [sx, -0.32, 0]);
        addMesh(g, new THREE.BoxGeometry(0.1, 0.78, 1.18), goldMat, [sx, -0.32, 0]);
      });

      // Slightly open domed arched hinged lid (tilted back ~24°)
      const lidPivot = new THREE.Group();
      lidPivot.position.set(0, 0.08, -0.54);
      lidPivot.rotation.x = -0.38;
      g.add(lidPivot);

      const lidGeo = new THREE.CylinderGeometry(0.54, 0.54, 1.66, 28, 1, false, 0, Math.PI);
      addMesh(lidPivot, lidGeo, woodMat, [0, 0, 0.54], [0, 0, -Math.PI / 2]);
      // Lid curved golden bands
      [-0.52, 0.52, -0.82, 0.82].forEach((bx) => {
        const band = new THREE.CylinderGeometry(0.562, 0.562, bx === -0.82 || bx === 0.82 ? 0.08 : 0.12, 28, 1, false, 0, Math.PI);
        addMesh(lidPivot, band, Math.abs(bx) > 0.7 ? ironMat : goldMat, [bx, 0, 0.54], [0, 0, -Math.PI / 2]);
      });
      // Rivets along lid arch
      const rivetGeo = new THREE.SphereGeometry(0.026, 10, 10);
      [-0.52, 0.52].forEach((rx) => {
        for (let i = 0; i <= 6; i++) {
          const ang = (i / 6) * Math.PI;
          addMesh(lidPivot, rivetGeo, goldMat, [rx, Math.sin(ang) * 0.57, 0.54 + Math.cos(ang) * 0.57]);
        }
      });

      // Ornate front shield lock plate & keyhole
      addMesh(g, new THREE.BoxGeometry(0.28, 0.34, 0.08), goldMat, [0, -0.06, 0.57]);
      addMesh(g, new THREE.CylinderGeometry(0.045, 0.045, 0.09, 12), ironMat, [0, -0.02, 0.6], [Math.PI / 2, 0, 0]);
      addMesh(g, new THREE.BoxGeometry(0.032, 0.08, 0.09), ironMat, [0, -0.08, 0.6]);

      // Heavy forged iron side carrying handles
      [-0.86, 0.86].forEach((hx) => {
        addMesh(g, new THREE.TorusGeometry(0.14, 0.028, 10, 20), ironMat, [hx, -0.26, 0], [0, Math.PI / 2, 0.35]);
        addMesh(g, new THREE.BoxGeometry(0.06, 0.08, 0.16), goldMat, [hx > 0 ? 0.84 : -0.84, -0.16, 0]);
      });

      // Glowing pile of gold coins & gems visible inside the open seam
      for (let i = 0; i < 18; i++) {
        const cx = -0.58 + (i % 6) * 0.23 + Math.sin(i * 2.1) * 0.04;
        const cz = -0.12 + Math.floor(i / 6) * 0.2 + Math.cos(i * 1.7) * 0.04;
        addMesh(g, new THREE.CylinderGeometry(0.075, 0.075, 0.024, 16), coinMat, [cx, 0.09 + (i % 3) * 0.025, cz], [Math.sin(i) * 0.2, i, Math.cos(i) * 0.18]);
      }
      addMesh(g, new THREE.OctahedronGeometry(0.12, 0), gemViolet, [-0.22, 0.18, 0.18], [0.2, 0.5, 0.1]);
      addMesh(g, new THREE.OctahedronGeometry(0.1, 0), gemCyan, [0.26, 0.16, 0.24], [-0.3, 0.2, 0.4]);
      addMesh(g, new THREE.DodecahedronGeometry(0.09, 0), gemViolet, [0.02, 0.22, 0.08]);
      break;
    }

    case 'drone': {
      const carbonTex = getCarbonFiberTextures(3);
      const metalTex = getBrushedMetalTextures('#94A3B8', 2);

      const carbonMat = pbrMat({
        color: '#1E2430',
        metalness: 0.45,
        roughness: 0.34,
        clearcoat: 0.75,
        clearcoatRoughness: 0.12,
        textures: carbonTex,
        bumpScale: 0.02,
        wireframe,
      });
      const alloyMat = pbrMat({
        color: '#CBD5E1',
        metalness: 0.92,
        roughness: 0.24,
        textures: metalTex,
        bumpScale: 0.014,
        wireframe,
      });
      const darkAlloy = pbrMat({ color: '#1F2937', metalness: 0.85, roughness: 0.32, wireframe });
      const ledMat = pbrMat({ color: cyan, emissive: cyan, emissiveIntensity: 1.8, roughness: 0.1, wireframe });
      const lensGlass = pbrMat({
        color: '#0F172A',
        metalness: 0.2,
        roughness: 0.04,
        clearcoat: 1.0,
        transmission: 0.35,
        ior: 1.75,
        iridescence: 0.9,
        wireframe,
      });

      // Sleek sculpted aerodynamic central hull
      addMesh(g, new THREE.SphereGeometry(0.46, 32, 20), carbonMat, [0, 0.04, 0], [0, 0, 0], [1.18, 0.44, 1.36]);
      addMesh(g, new THREE.SphereGeometry(0.41, 32, 16), alloyMat, [0, 0.1, -0.04], [0, 0, 0], [1.05, 0.34, 1.2]);
      // Top GPS dome puck
      addMesh(g, new THREE.CylinderGeometry(0.18, 0.22, 0.09, 24), darkAlloy, [0, 0.28, -0.06]);
      addMesh(g, new THREE.TorusGeometry(0.19, 0.012, 8, 28), ledMat, [0, 0.25, -0.06], [Math.PI / 2, 0, 0]);

      // Front gimbal camera pod & multi-element coated lens
      addMesh(g, new THREE.SphereGeometry(0.19, 24, 18), darkAlloy, [0, -0.14, 0.46]);
      addMesh(g, new THREE.CylinderGeometry(0.115, 0.125, 0.14, 24), alloyMat, [0, -0.14, 0.58], [Math.PI / 2, 0, 0]);
      addMesh(g, new THREE.CircleGeometry(0.098, 24), lensGlass, [0, -0.14, 0.652]);
      addMesh(g, new THREE.TorusGeometry(0.098, 0.012, 10, 24), ledMat, [0, -0.14, 0.65]);

      // 4 angled carbon booms + shrouded ducted-fan thruster nacelles
      const rotorPos: [number, number][] = [[0.92, 0.78], [-0.92, 0.78], [0.92, -0.78], [-0.92, -0.78]];
      rotorPos.forEach(([rx, rz]) => {
        const armCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(Math.sign(rx) * 0.28, 0.04, Math.sign(rz) * 0.28),
          new THREE.Vector3(rx * 0.65, 0.08, rz * 0.65),
          new THREE.Vector3(rx, 0.08, rz),
        ]);
        addMesh(g, new THREE.TubeGeometry(armCurve, 12, 0.055, 10, false), carbonMat);
        // Shrouded thruster duct ring
        addMesh(g, new THREE.TorusGeometry(0.36, 0.046, 16, 36), darkAlloy, [rx, 0.1, rz], [Math.PI / 2, 0, 0]);
        addMesh(g, new THREE.TorusGeometry(0.34, 0.014, 10, 36), ledMat, [rx, 0.055, rz], [Math.PI / 2, 0, 0]);
        // Center motor hub
        addMesh(g, new THREE.CylinderGeometry(0.09, 0.11, 0.12, 18), alloyMat, [rx, 0.1, rz]);
        // 3 sculpted turbine blades per rotor
        for (let b = 0; b < 3; b++) {
          const ang = (b / 3) * Math.PI * 2 + 0.4;
          const blade = new THREE.BoxGeometry(0.3, 0.012, 0.068);
          addMesh(g, blade, alloyMat, [rx + Math.cos(ang) * 0.16, 0.12, rz + Math.sin(ang) * 0.16], [0.18, -ang, 0]);
        }
      });

      // Twin lightweight carbon landing skids
      [-0.36, 0.36].forEach((lx) => {
        addMesh(g, new THREE.CylinderGeometry(0.024, 0.024, 1.05, 12), darkAlloy, [lx, -0.44, 0], [Math.PI / 2, 0, 0]);
        addMesh(g, new THREE.CylinderGeometry(0.022, 0.022, 0.34, 10), alloyMat, [lx, -0.28, 0.28], [0, 0, Math.sign(lx) * 0.2]);
        addMesh(g, new THREE.CylinderGeometry(0.022, 0.022, 0.34, 10), alloyMat, [lx, -0.28, -0.28], [0, 0, Math.sign(lx) * 0.2]);
      });
      break;
    }

    case 'robot': {
      const whiteArmor = pbrMat({
        color: '#F1F5F9',
        metalness: 0.42,
        roughness: 0.24,
        clearcoat: 0.85,
        clearcoatRoughness: 0.1,
        wireframe,
      });
      const titanium = pbrMat({
        color: '#475569',
        metalness: 0.88,
        roughness: 0.3,
        textures: getBrushedMetalTextures('#64748B', 2),
        bumpScale: 0.015,
        wireframe,
      });
      const darkFrame = pbrMat({ color: '#0F172A', metalness: 0.72, roughness: 0.42, wireframe });
      const visorGlass = pbrMat({ color: '#090D16', metalness: 0.9, roughness: 0.05, clearcoat: 1.0, wireframe });
      const glowCyan = pbrMat({ color: cyan, emissive: cyan, emissiveIntensity: 1.8, roughness: 0.1, wireframe });
      const glowViolet = pbrMat({ color: violet, emissive: violet, emissiveIntensity: 1.2, roughness: 0.15, wireframe });

      // Sculpted helmet head + curved OLED visor
      addMesh(g, new THREE.SphereGeometry(0.36, 32, 24), whiteArmor, [0, 0.84, 0], [0, 0, 0], [1.1, 0.88, 1.0]);
      addMesh(g, new THREE.BoxGeometry(0.56, 0.22, 0.22), visorGlass, [0, 0.84, 0.26]);
      addMesh(g, new THREE.CapsuleGeometry(0.055, 0.3, 8, 16), glowCyan, [0, 0.84, 0.35], [0, 0, Math.PI / 2]);
      // Side acoustic pods + articulated antennae
      [-0.4, 0.4].forEach((sx) => {
        addMesh(g, new THREE.CylinderGeometry(0.11, 0.11, 0.09, 20), titanium, [sx, 0.84, 0], [0, 0, Math.PI / 2]);
        addMesh(g, new THREE.TorusGeometry(0.1, 0.014, 8, 20), glowViolet, [sx + Math.sign(sx) * 0.045, 0.84, 0], [0, Math.PI / 2, 0]);
        addMesh(g, new THREE.CylinderGeometry(0.016, 0.02, 0.28, 10), titanium, [sx * 0.92, 1.08, -0.05], [0, 0, Math.sign(sx) * -0.18]);
        addMesh(g, new THREE.SphereGeometry(0.036, 12, 12), glowCyan, [sx * 0.99, 1.22, -0.05]);
      });

      // Hydraulic neck
      addMesh(g, new THREE.CylinderGeometry(0.14, 0.17, 0.18, 20), darkFrame, [0, 0.5, 0]);
      [-0.1, 0.1].forEach((nx) => addMesh(g, new THREE.CylinderGeometry(0.022, 0.022, 0.18, 10), titanium, [nx, 0.5, 0.09]));

      // Armored torso chestplate + arc reactor core
      addMesh(g, new THREE.CylinderGeometry(0.42, 0.32, 0.62, 24), whiteArmor, [0, 0.12, 0], [0, 0, 0], [1.14, 1, 0.84]);
      addMesh(g, new THREE.CylinderGeometry(0.32, 0.28, 0.24, 18), darkFrame, [0, -0.22, 0]);
      addMesh(g, new THREE.CylinderGeometry(0.14, 0.15, 0.08, 6), titanium, [0, 0.16, 0.31], [Math.PI / 2, 0, 0]);
      addMesh(g, new THREE.CylinderGeometry(0.09, 0.09, 0.09, 24), glowCyan, [0, 0.16, 0.32], [Math.PI / 2, 0, 0]);
      addMesh(g, new THREE.TorusGeometry(0.34, 0.018, 10, 32), glowViolet, [0, -0.1, 0], [Math.PI / 2, 0, 0]);

      // Articulated shoulder pauldrons, arms, and hands
      [-0.56, 0.56].forEach((x) => {
        const s = Math.sign(x);
        addMesh(g, new THREE.SphereGeometry(0.16, 20, 16), whiteArmor, [x, 0.34, 0], [0, 0, -s * 0.25], [1.15, 0.9, 1.0]);
        addMesh(g, new THREE.SphereGeometry(0.11, 16, 14), darkFrame, [x, 0.22, 0]);
        addMesh(g, new THREE.CapsuleGeometry(0.085, 0.26, 10, 18), whiteArmor, [x, -0.02, 0]);
        addMesh(g, new THREE.SphereGeometry(0.09, 16, 14), titanium, [x, -0.22, 0]);
        addMesh(g, new THREE.CapsuleGeometry(0.075, 0.22, 10, 18), whiteArmor, [x, -0.44, 0.05], [-0.25, 0, 0]);
        addMesh(g, new THREE.SphereGeometry(0.085, 16, 14), darkFrame, [x, -0.62, 0.1]);
        addMesh(g, new THREE.SphereGeometry(0.04, 12, 12), glowCyan, [x, -0.62, 0.17]);
      });

      // Pelvis & articulated legs with stabilizer boots
      addMesh(g, new THREE.CylinderGeometry(0.28, 0.22, 0.18, 16), titanium, [0, -0.38, 0]);
      [-0.22, 0.22].forEach((x) => {
        addMesh(g, new THREE.CapsuleGeometry(0.1, 0.28, 10, 18), whiteArmor, [x, -0.64, 0]);
        addMesh(g, new THREE.SphereGeometry(0.095, 16, 14), darkFrame, [x, -0.84, 0.02]);
        addMesh(g, new THREE.CapsuleGeometry(0.09, 0.24, 10, 18), titanium, [x, -1.02, -0.01]);
        addMesh(g, new THREE.BoxGeometry(0.24, 0.14, 0.4), whiteArmor, [x, -1.2, 0.08]);
        addMesh(g, new THREE.BoxGeometry(0.22, 0.04, 0.36), darkFrame, [x, -1.28, 0.08]);
        addMesh(g, new THREE.CylinderGeometry(0.06, 0.05, 0.03, 16), glowCyan, [x, -1.31, 0.08]);
      });
      break;
    }

    case 'castle': {
      const stoneTex = getStoneMasonryTextures('#64748B', 2);
      const darkStoneTex = getStoneMasonryTextures('#334155', 3);
      const roofTex = getBrushedMetalTextures('#1E3A8A', 2);

      const stoneMat = pbrMat({ color: '#94A3B8', roughness: 0.85, metalness: 0.05, textures: stoneTex, bumpScale: 0.045, wireframe });
      const darkStone = pbrMat({ color: '#475569', roughness: 0.9, metalness: 0.05, textures: darkStoneTex, bumpScale: 0.05, wireframe });
      const slateMat = pbrMat({ color: '#1E3A8A', roughness: 0.42, metalness: 0.35, textures: roofTex, bumpScale: 0.02, clearcoat: 0.25, wireframe });
      const grassMat = pbrMat({ color: '#15803D', roughness: 0.94, metalness: 0, wireframe });
      const goldMat = pbrMat({ color: gold, metalness: 0.95, roughness: 0.22, wireframe });
      const windowMat = pbrMat({ color: '#FEF08A', emissive: '#F59E0B', emissiveIntensity: 1.4, roughness: 0.2, wireframe });
      const bannerMat = pbrMat({ color: '#DC2626', emissive: '#991B1B', emissiveIntensity: 0.3, roughness: 0.7, side: THREE.DoubleSide, wireframe });

      // Stepped cliff island & turf terrace
      addMesh(g, new THREE.CylinderGeometry(1.48, 1.72, 0.44, 16), darkStone, [0, -1.04, 0]);
      addMesh(g, new THREE.CylinderGeometry(1.42, 1.48, 0.14, 16), grassMat, [0, -0.76, 0]);

      // Central Keep + crenellations + slate spire
      addMesh(g, new THREE.BoxGeometry(0.96, 1.38, 0.96), stoneMat, [0, -0.02, 0]);
      addMesh(g, new THREE.BoxGeometry(1.06, 0.14, 1.06), darkStone, [0, 0.68, 0]);
      addMesh(g, new THREE.ConeGeometry(0.76, 0.92, 4), slateMat, [0, 1.2, 0], [0, Math.PI / 4, 0]);
      addMesh(g, new THREE.CylinderGeometry(0.022, 0.028, 0.46, 10), goldMat, [0, 1.82, 0]);
      addMesh(g, new THREE.BoxGeometry(0.28, 0.14, 0.02), bannerMat, [0.15, 1.92, 0]);
      // Warm arched glowing keep windows
      [-0.22, 0.22].forEach((wx) => {
        addMesh(g, new THREE.BoxGeometry(0.11, 0.22, 0.06), windowMat, [wx, 0.26, 0.48]);
        addMesh(g, new THREE.BoxGeometry(0.11, 0.22, 0.06), windowMat, [wx, 0.26, -0.48]);
      });

      // 4 cylindrical corner towers with flared corbels & crenellations
      const towers: [number, number][] = [[-0.86, -0.86], [0.86, -0.86], [-0.86, 0.86], [0.86, 0.86]];
      towers.forEach(([tx, tz]) => {
        addMesh(g, new THREE.CylinderGeometry(0.29, 0.34, 1.54, 20), stoneMat, [tx, 0.06, tz]);
        addMesh(g, new THREE.CylinderGeometry(0.35, 0.29, 0.16, 20), darkStone, [tx, 0.84, tz]);
        addMesh(g, new THREE.ConeGeometry(0.41, 0.72, 20), slateMat, [tx, 1.26, tz]);
        addMesh(g, new THREE.SphereGeometry(0.06, 14, 14), goldMat, [tx, 1.65, tz]);
        addMesh(g, new THREE.BoxGeometry(0.09, 0.18, 0.06), windowMat, [tx, 0.38, tz + (tz > 0 ? 0.3 : -0.3)]);
      });

      // Curtain walls + battlements (merlons)
      const wallPositions: { pos: [number, number, number]; rot: [number, number, number] }[] = [
        { pos: [0, -0.32, 0.86], rot: [0, 0, 0] },
        { pos: [0, -0.32, -0.86], rot: [0, 0, 0] },
        { pos: [0.86, -0.32, 0], rot: [0, Math.PI / 2, 0] },
        { pos: [-0.86, -0.32, 0], rot: [0, Math.PI / 2, 0] },
      ];
      wallPositions.forEach(({ pos, rot }) => {
        const wGroup = new THREE.Group();
        wGroup.position.set(...pos);
        wGroup.rotation.set(...rot);
        addMesh(wGroup, new THREE.BoxGeometry(1.48, 0.76, 0.2), stoneMat);
        for (let m = -0.56; m <= 0.57; m += 0.28) {
          addMesh(wGroup, new THREE.BoxGeometry(0.14, 0.14, 0.24), darkStone, [m, 0.44, 0]);
        }
        g.add(wGroup);
      });

      // Gatehouse arch & iron portcullis bars
      addMesh(g, new THREE.BoxGeometry(0.56, 0.62, 0.28), darkStone, [0, -0.4, 0.88]);
      addMesh(g, new THREE.BoxGeometry(0.38, 0.48, 0.3), pbrMat({ color: '#090D16', roughness: 0.9, wireframe }), [0, -0.45, 0.9]);
      [-0.12, 0, 0.12].forEach((bx) => {
        addMesh(g, new THREE.CylinderGeometry(0.014, 0.014, 0.48, 8), goldMat, [bx, -0.45, 1.04]);
      });
      break;
    }

    case 'tree': {
      const barkTex = getBarkTextures('#5C3A21', 2);
      const barkMat = pbrMat({ color: '#6E472B', roughness: 0.92, metalness: 0.02, textures: barkTex, bumpScale: 0.06, wireframe });
      const mossMat = pbrMat({ color: '#166534', roughness: 0.95, metalness: 0, wireframe });
      const stoneMat = pbrMat({ color: '#64748B', roughness: 0.88, textures: getStoneMasonryTextures('#475569', 2), bumpScale: 0.04, wireframe });
      const leafDark = pbrMat({ color: '#15803D', roughness: 0.72, metalness: 0, wireframe });
      const leafMid = pbrMat({ color: '#10B981', roughness: 0.68, metalness: 0, wireframe });
      const leafBright = pbrMat({ color: '#34D399', roughness: 0.62, metalness: 0, wireframe });

      // Sculpted mossy terrain mound & weathered stones
      addMesh(g, new THREE.CylinderGeometry(1.36, 1.56, 0.26, 28), mossMat, [0, -1.04, 0]);
      addMesh(g, new THREE.DodecahedronGeometry(0.24, 1), stoneMat, [0.76, -0.88, 0.38], [0.2, 0.4, 0.1], [1.2, 0.75, 0.9]);
      addMesh(g, new THREE.DodecahedronGeometry(0.18, 1), stoneMat, [-0.68, -0.9, -0.44], [0.1, 0.8, 0.2], [1.1, 0.65, 1.0]);

      // Organic twisting trunk built with CatmullRomCurve3 + TubeGeometry
      const trunkCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, -0.96, 0),
        new THREE.Vector3(0.06, -0.35, 0.04),
        new THREE.Vector3(-0.04, 0.25, -0.02),
        new THREE.Vector3(0.02, 0.72, 0.04),
      ]);
      addMesh(g, new THREE.TubeGeometry(trunkCurve, 18, 0.22, 14, false), barkMat);

      // Buttress roots flaring into the mound
      for (let i = 0; i < 4; i++) {
        const ang = (i / 4) * Math.PI * 2 + 0.3;
        const rootCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(Math.cos(ang) * 0.14, -0.58, Math.sin(ang) * 0.14),
          new THREE.Vector3(Math.cos(ang) * 0.34, -0.82, Math.sin(ang) * 0.34),
          new THREE.Vector3(Math.cos(ang) * 0.56, -0.96, Math.sin(ang) * 0.56),
        ]);
        addMesh(g, new THREE.TubeGeometry(rootCurve, 10, 0.075, 10, false), barkMat);
      }

      // Multi-branch limbs reaching into canopy
      const branches: THREE.Vector3[][] = [
        [new THREE.Vector3(-0.02, 0.2, 0), new THREE.Vector3(-0.42, 0.54, 0.26), new THREE.Vector3(-0.68, 0.82, 0.36)],
        [new THREE.Vector3(0.02, 0.24, 0), new THREE.Vector3(0.46, 0.52, -0.22), new THREE.Vector3(0.7, 0.78, -0.28)],
        [new THREE.Vector3(0, 0.34, -0.02), new THREE.Vector3(-0.18, 0.72, -0.36), new THREE.Vector3(-0.28, 0.96, -0.52)],
      ];
      branches.forEach((pts) => {
        addMesh(g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 10, 0.085, 10, false), barkMat);
      });

      // Rich layered organic canopy clusters
      const canopy: { pos: [number, number, number]; r: number; m: THREE.Material }[] = [
        { pos: [0, 0.96, 0], r: 0.74, m: leafMid },
        { pos: [-0.62, 0.82, 0.34], r: 0.52, m: leafDark },
        { pos: [0.64, 0.78, -0.24], r: 0.54, m: leafDark },
        { pos: [-0.26, 1.0, -0.48], r: 0.48, m: leafMid },
        { pos: [0.22, 1.38, 0.14], r: 0.52, m: leafBright },
        { pos: [-0.24, 1.32, 0.22], r: 0.42, m: leafBright },
        { pos: [0.32, 1.12, 0.38], r: 0.4, m: leafMid },
      ];
      canopy.forEach(({ pos, r, m }) => addMesh(g, new THREE.IcosahedronGeometry(r, 2), m, pos));
      break;
    }

    case 'dragon': {
      const scaleMat = pbrMat({
        color: '#4C1D95',
        metalness: 0.62,
        roughness: 0.28,
        clearcoat: 0.65,
        clearcoatRoughness: 0.2,
        iridescence: 0.45,
        wireframe,
      });
      const hornMat = pbrMat({ color: '#EAB308', metalness: 0.85, roughness: 0.26, textures: getBrushedMetalTextures('#D97706', 2), bumpScale: 0.03, wireframe });
      const plinthMat = pbrMat({ color: '#1E293B', roughness: 0.82, textures: getStoneMasonryTextures('#334155', 2), bumpScale: 0.04, wireframe });
      const eyeMat = pbrMat({ color: cyan, emissive: cyan, emissiveIntensity: 2.0, roughness: 0.08, wireframe });
      const wingMembrane = pbrMat({ color: '#7C3AED', emissive: '#4C1D95', emissiveIntensity: 0.35, roughness: 0.45, transparent: true, opacity: 0.88, side: THREE.DoubleSide, wireframe });

      // Carved obsidian bust pedestal
      addMesh(g, new THREE.CylinderGeometry(0.68, 0.82, 0.24, 8), plinthMat, [0, -1.04, 0]);
      addMesh(g, new THREE.CylinderGeometry(0.56, 0.64, 0.16, 8), hornMat, [0, -0.84, 0]);

      // Sweeping S-curved dragon neck built via TubeGeometry
      const neckCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, -0.8, -0.18),
        new THREE.Vector3(0, -0.2, -0.06),
        new THREE.Vector3(0, 0.38, 0.12),
        new THREE.Vector3(0, 0.72, 0.42),
      ]);
      addMesh(g, new THREE.TubeGeometry(neckCurve, 20, 0.32, 16, false), scaleMat);

      // Sculpted cranium + tapered snout + jaw
      addMesh(g, new THREE.BoxGeometry(0.48, 0.36, 0.58), scaleMat, [0, 0.76, 0.52], [-0.12, 0, 0]);
      addMesh(g, new THREE.ConeGeometry(0.24, 0.62, 6), scaleMat, [0, 0.7, 1.04], [Math.PI / 2 - 0.08, 0, 0]);
      addMesh(g, new THREE.BoxGeometry(0.32, 0.12, 0.68), scaleMat, [0, 0.54, 0.78], [0.16, 0, 0]);

      // Glowing recessed eyes & brow crests
      [-0.22, 0.22].forEach((ex) => {
        addMesh(g, new THREE.SphereGeometry(0.068, 14, 14), eyeMat, [ex, 0.83, 0.64]);
        addMesh(g, new THREE.BoxGeometry(0.14, 0.06, 0.24), hornMat, [ex, 0.92, 0.62], [0.1, 0, Math.sign(ex) * -0.25]);
      });

      // Sweeping curved golden horns via TubeGeometry
      [-1, 1].forEach((s) => {
        const hornCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(s * 0.18, 0.92, 0.44),
          new THREE.Vector3(s * 0.42, 1.24, 0.16),
          new THREE.Vector3(s * 0.56, 1.48, -0.28),
        ]);
        addMesh(g, new THREE.TubeGeometry(hornCurve, 16, 0.06, 10, false), hornMat);
      });

      // Dorsal ridge spikes following spine
      [[-0.55, -0.44], [-0.1, -0.34], [0.35, -0.14], [0.72, 0.14]].forEach(([sy, sz]) => {
        addMesh(g, new THREE.ConeGeometry(0.075, 0.28, 5), hornMat, [0, sy, sz], [-0.75, 0, 0]);
      });

      // Sculpted ribbed wings
      [-1, 1].forEach((s) => {
        const wingShape = new THREE.Shape();
        wingShape.moveTo(0, 0);
        wingShape.quadraticCurveTo(0.65, 0.58, 1.18, 0.42);
        wingShape.quadraticCurveTo(0.86, 0.05, 0.98, -0.34);
        wingShape.quadraticCurveTo(0.55, -0.18, 0.28, -0.5);
        wingShape.closePath();
        const wingGeo = new THREE.ExtrudeGeometry(wingShape, { depth: 0.025, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.01, bevelSegments: 2 });
        addMesh(g, wingGeo, wingMembrane, [s * 0.24, 0.06, -0.12], [0.15, s > 0 ? -0.48 : Math.PI + 0.48, 0]);
      });
      break;
    }

    case 'vehicle': {
      const bodyMat = pbrMat({
        color: violet,
        metalness: 0.72,
        roughness: 0.18,
        clearcoat: 1.0,
        clearcoatRoughness: 0.06,
        wireframe,
      });
      const carbonMat = pbrMat({
        color: '#1A1F29',
        metalness: 0.45,
        roughness: 0.3,
        clearcoat: 0.7,
        textures: getCarbonFiberTextures(3),
        bumpScale: 0.015,
        wireframe,
      });
      const glassMat = pbrMat({
        color: '#0B1220',
        metalness: 0.25,
        roughness: 0.04,
        clearcoat: 1.0,
        transmission: 0.45,
        ior: 1.52,
        wireframe,
      });
      const rimMat = pbrMat({ color: '#E2E8F0', metalness: 0.96, roughness: 0.18, wireframe });
      const tireMat = pbrMat({ color: '#111418', metalness: 0.05, roughness: 0.92, wireframe });
      const headLed = pbrMat({ color: '#E0F2FE', emissive: cyan, emissiveIntensity: 2.0, wireframe });
      const tailLed = pbrMat({ color: '#FCA5A5', emissive: '#EF4444', emissiveIntensity: 1.8, wireframe });

      // Aerodynamic GT car side profile extruded horizontally
      const carShape = new THREE.Shape();
      carShape.moveTo(-1.18, -0.16);
      carShape.lineTo(-1.12, 0.14);
      carShape.quadraticCurveTo(-0.85, 0.24, -0.58, 0.24);
      carShape.lineTo(-0.34, 0.44);
      carShape.quadraticCurveTo(0.06, 0.48, 0.44, 0.22);
      carShape.quadraticCurveTo(0.92, 0.18, 1.18, -0.02);
      carShape.lineTo(1.16, -0.18);
      carShape.closePath();

      const bodyGeo = new THREE.ExtrudeGeometry(carShape, {
        depth: 0.88,
        bevelEnabled: true,
        bevelThickness: 0.07,
        bevelSize: 0.05,
        bevelSegments: 4,
      });
      bodyGeo.center();
      addMesh(g, bodyGeo, bodyMat, [0, 0, 0]);

      // Tinted wrap-around canopy greenhouse
      const glassShape = new THREE.Shape();
      glassShape.moveTo(-0.46, 0.16);
      glassShape.lineTo(-0.26, 0.4);
      glassShape.quadraticCurveTo(0.08, 0.44, 0.4, 0.18);
      glassShape.closePath();
      const glassGeo = new THREE.ExtrudeGeometry(glassShape, { depth: 0.78, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.02, bevelSegments: 3 });
      glassGeo.center();
      addMesh(g, glassGeo, glassMat, [0.02, 0.16, 0]);

      // Front carbon splitter & rear GT diffuser
      addMesh(g, new THREE.BoxGeometry(0.28, 0.04, 1.04), carbonMat, [1.14, -0.27, 0]);
      addMesh(g, new THREE.BoxGeometry(0.24, 0.08, 0.98), carbonMat, [-1.14, -0.24, 0]);
      // Rear carbon GT wing on twin pylons
      addMesh(g, new THREE.BoxGeometry(0.26, 0.03, 1.04), carbonMat, [-1.06, 0.34, 0], [0, 0, 0.14]);
      [-0.3, 0.3].forEach((pz) => addMesh(g, new THREE.BoxGeometry(0.08, 0.24, 0.03), carbonMat, [-1.02, 0.2, pz]));

      // LED lightbars front & rear
      addMesh(g, new THREE.BoxGeometry(0.04, 0.045, 0.88), headLed, [1.22, -0.05, 0]);
      addMesh(g, new THREE.BoxGeometry(0.04, 0.05, 0.9), tailLed, [-1.19, 0.02, 0]);

      // 4 detailed multi-spoke wheels
      const wheelCoords: [number, number, number][] = [
        [0.68, -0.22, 0.52], [0.68, -0.22, -0.52],
        [-0.68, -0.22, 0.52], [-0.68, -0.22, -0.52],
      ];
      wheelCoords.forEach(([wx, wy, wz]) => {
        addMesh(g, new THREE.CylinderGeometry(0.25, 0.25, 0.16, 28), tireMat, [wx, wy, wz], [Math.PI / 2, 0, 0]);
        addMesh(g, new THREE.CylinderGeometry(0.165, 0.165, 0.172, 24), rimMat, [wx, wy, wz], [Math.PI / 2, 0, 0]);
        addMesh(g, new THREE.TorusGeometry(0.17, 0.015, 10, 24), headLed, [wx, wy, wz + Math.sign(wz) * 0.085]);
      });
      break;
    }

    case 'chair': {
      const fabricTex = getFabricTextures(violet, 3);
      const walnutTex = getWoodTextures('#5A341C', 2);
      const goldMat = pbrMat({ color: gold, metalness: 0.95, roughness: 0.2, wireframe });
      const cushionMat = pbrMat({ color: violet, roughness: 0.85, metalness: 0.02, textures: fabricTex, bumpScale: 0.025, wireframe });
      const woodMat = pbrMat({ color: '#6E4124', roughness: 0.48, metalness: 0.05, clearcoat: 0.35, textures: walnutTex, bumpScale: 0.025, wireframe });

      // Rounded plush seat cushion
      addMesh(g, new THREE.BoxGeometry(0.92, 0.16, 0.86), cushionMat, [0, -0.02, 0.02]);
      // Curved molded walnut shell & plush backrest
      const backGeo = new THREE.BoxGeometry(0.94, 0.78, 0.12);
      addMesh(g, backGeo, woodMat, [0, 0.38, -0.4], [-0.14, 0, 0]);
      addMesh(g, new THREE.BoxGeometry(0.84, 0.68, 0.14), cushionMat, [0, 0.4, -0.32], [-0.14, 0, 0]);
      // Sculpted walnut armrests
      [-0.48, 0.48].forEach((ax) => {
        addMesh(g, new THREE.BoxGeometry(0.09, 0.08, 0.84), woodMat, [ax, 0.24, -0.02]);
        addMesh(g, new THREE.CylinderGeometry(0.032, 0.032, 0.28, 12), woodMat, [ax, 0.1, 0.32]);
      });
      // Splayed tapered walnut legs with brushed brass ferrules
      const legs: [number, number, number, number][] = [
        [-0.36, -0.34, 0.14, -0.14], [0.36, -0.34, 0.14, 0.14],
        [-0.36, 0.34, -0.14, -0.14], [0.36, 0.34, -0.14, 0.14],
      ];
      legs.forEach(([lx, lz, rx, rz]) => {
        addMesh(g, new THREE.CylinderGeometry(0.042, 0.028, 0.72, 16), woodMat, [lx, -0.4, lz], [rx, 0, rz]);
        addMesh(g, new THREE.CylinderGeometry(0.032, 0.028, 0.12, 16), goldMat, [lx * 1.12, -0.72, lz * 1.12], [rx, 0, rz]);
      });
      break;
    }

    case 'character': {
      const cloakMat = pbrMat({ color: '#1E1B4B', roughness: 0.86, metalness: 0.08, textures: getFabricTextures('#1E1B4B', 3), bumpScale: 0.03, wireframe });
      const armorMat = pbrMat({ color: '#475569', metalness: 0.88, roughness: 0.28, textures: getBrushedMetalTextures('#64748B', 2), bumpScale: 0.015, wireframe });
      const goldMat = pbrMat({ color: gold, metalness: 0.94, roughness: 0.24, wireframe });
      const glowMat = pbrMat({ color: cyan, emissive: cyan, emissiveIntensity: 1.9, roughness: 0.1, wireframe });
      const relicMat = pbrMat({ color: violet, emissive: violet, emissiveIntensity: 1.4, roughness: 0.08, clearcoat: 1, transmission: 0.5, wireframe });

      // Sculpted draped cloak body + armored shoulder mantle
      addMesh(g, new THREE.CylinderGeometry(0.32, 0.58, 1.38, 28), cloakMat, [0, -0.32, 0]);
      addMesh(g, new THREE.TorusGeometry(0.35, 0.11, 14, 28), cloakMat, [0, 0.38, 0], [Math.PI / 2, 0, 0]);
      // Armored chest harness & glowing core medallion
      addMesh(g, new THREE.CylinderGeometry(0.33, 0.28, 0.42, 16), armorMat, [0, 0.14, 0.02]);
      addMesh(g, new THREE.TorusGeometry(0.11, 0.018, 10, 20), goldMat, [0, 0.16, 0.31]);
      addMesh(g, new THREE.OctahedronGeometry(0.068, 0), glowMat, [0, 0.16, 0.32]);
      // Hooded cowl & dark void face with glowing cyber optics
      addMesh(g, new THREE.SphereGeometry(0.31, 24, 20), cloakMat, [0, 0.78, -0.02], [0, 0, 0], [1.0, 1.12, 1.14]);
      addMesh(g, new THREE.SphereGeometry(0.22, 20, 16), pbrMat({ color: '#05070E', roughness: 0.9, wireframe }), [0, 0.76, 0.15]);
      addMesh(g, new THREE.CapsuleGeometry(0.026, 0.1, 6, 12), glowMat, [-0.085, 0.78, 0.34], [0, 0, Math.PI / 2 - 0.15]);
      addMesh(g, new THREE.CapsuleGeometry(0.026, 0.1, 6, 12), glowMat, [0.085, 0.78, 0.34], [0, 0, Math.PI / 2 + 0.15]);
      // Outstretched armored gauntlet holding floating holographic relic
      addMesh(g, new THREE.CapsuleGeometry(0.075, 0.34, 8, 14), armorMat, [0.34, 0.18, 0.28], [Math.PI / 2.2, 0, -0.25]);
      addMesh(g, new THREE.OctahedronGeometry(0.16, 0), relicMat, [0.38, 0.42, 0.56]);
      addMesh(g, new THREE.TorusGeometry(0.24, 0.012, 8, 32), glowMat, [0.38, 0.42, 0.56], [Math.PI / 3, 0.3, 0]);
      break;
    }

    default: {
      // Intricate gyroscopic astrolabe sculpture with glowing crystal core
      const goldTex = getBrushedMetalTextures('#EAB308', 2);
      const steelTex = getBrushedMetalTextures('#CBD5E1', 2);
      const goldMat = pbrMat({ color: '#FBBF24', metalness: 0.95, roughness: 0.2, textures: goldTex, bumpScale: 0.015, wireframe });
      const steelMat = pbrMat({ color: '#CBD5E1', metalness: 0.92, roughness: 0.24, textures: steelTex, bumpScale: 0.015, wireframe });
      const coreMat = pbrMat({
        color: violet,
        emissive: violet,
        emissiveIntensity: 0.9,
        metalness: 0.1,
        roughness: 0.06,
        clearcoat: 1.0,
        transmission: 0.65,
        iridescence: 0.9,
        wireframe,
      });

      addMesh(g, new THREE.TorusGeometry(0.95, 0.042, 20, 72), goldMat, [0, 0, 0], [0.25, 0.1, 0]);
      addMesh(g, new THREE.TorusGeometry(0.74, 0.036, 20, 64), steelMat, [0, 0, 0], [Math.PI / 2 - 0.35, 0.4, 0]);
      addMesh(g, new THREE.TorusGeometry(0.54, 0.028, 16, 56), goldMat, [0, 0, 0], [0.6, -0.5, 0.3]);
      addMesh(g, new THREE.OctahedronGeometry(0.32, 1), coreMat, [0, 0, 0]);
      addMesh(g, new THREE.TorusGeometry(0.42, 0.012, 8, 48), pbrMat({ color: cyan, emissive: cyan, emissiveIntensity: 1.5, wireframe }), [0, 0, 0], [Math.PI / 3, 0.2, 0]);
      break;
    }
  }

  return g;
}

export function countGeometry(group: THREE.Group) {
  let polygons = 0;
  let vertices = 0;
  group.traverse((obj) => {
    if (obj instanceof THREE.Mesh && obj.geometry) {
      const geo = obj.geometry as THREE.BufferGeometry;
      const pos = geo.attributes.position;
      if (pos) vertices += pos.count;
      if (geo.index) polygons += geo.index.count / 3;
      else if (pos) polygons += pos.count / 3;
    }
  });
  return { polygons: Math.round(polygons), vertices: Math.round(vertices) };
}
