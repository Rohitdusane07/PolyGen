import { Suspense, useEffect, useRef, useState, useMemo, Component, type ReactNode } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, Grid, Environment, Lightformer, ContactShadows, Html, useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { Maximize2, Minimize2, RotateCcw, Grid3x3, Box, Sun, Camera } from 'lucide-react';
import type { GeometryKind } from '@/types';
import { buildGroup, disposeObject3D } from './procedural';
import { getFullUrl } from '@/services/api/client';

const FLOOR_Y = -1.15;

type EnvPreset = 'studio' | 'city' | 'sunset' | 'dawn';

interface ViewerProps {
  kind?: GeometryKind;
  modelUrl?: string;
  color?: string;
  wireframe?: boolean;
  showGrid?: boolean;
  ambientIntensity?: number;
  autoRotate?: boolean;
  className?: string;
  fullscreen?: boolean;
  compact?: boolean;
  onStats?: (s: { polygons: number; vertices: number }) => void;
}

class ModelErrorBoundary extends Component<
  { children: ReactNode; fallback: ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: ReactNode; fallback: ReactNode }) {
    super(props);
    this.state = { hasError: false, error: '' };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message };
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

/**
 * Normalizes and grounds a 3D Object3D so its largest dimension fits cleanly
 * inside the viewport and its bottom sits flush on FLOOR_Y.
 */
function normalizeAndGround(obj: THREE.Object3D, targetSize = 2.2) {
  obj.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(obj);
  if (box.isEmpty()) return;

  const size = box.getSize(new THREE.Vector3());
  const maxDim = Math.max(size.x, size.y, size.z) || 1;
  const scale = targetSize / maxDim;
  obj.scale.setScalar(scale);

  obj.updateMatrixWorld(true);
  const scaledBox = new THREE.Box3().setFromObject(obj);
  const center = scaledBox.getCenter(new THREE.Vector3());

  obj.position.x -= center.x;
  obj.position.z -= center.z;
  obj.position.y += FLOOR_Y - scaledBox.min.y;
}

/**
 * Enhances a loaded mesh's material(s) so even simple GLBs render with sharp
 * normals, crisp texture filtering, balanced PBR contrast, and proper shadows.
 */
function enhanceMaterials(root: THREE.Object3D, wireframe: boolean) {
  root.traverse((obj: THREE.Object3D) => {
    if (!(obj instanceof THREE.Mesh)) return;
    obj.castShadow = true;
    obj.receiveShadow = true;

    if (obj.geometry) {
      if (!obj.geometry.attributes.normal) {
        obj.geometry.computeVertexNormals();
      }
      obj.geometry.computeBoundingSphere();
    }

    const applyMat = (m: THREE.Material) => {
      if (m instanceof THREE.MeshStandardMaterial) {
        if (m.map) m.map.anisotropy = 8;
        if (m.normalMap) m.normalMap.anisotropy = 8;
        if (m.roughnessMap) m.roughnessMap.anisotropy = 8;
        if (m.metalnessMap) m.metalnessMap.anisotropy = 8;

        // Prevent flat chalky vertex-color GLBs from looking dull
        if (!m.roughnessMap && m.roughness >= 0.95) {
          m.roughness = 0.48;
        }
        if (!m.metalnessMap && m.vertexColors && m.metalness === 0) {
          m.metalness = 0.22;
        }
        m.envMapIntensity = 1.2;
        m.wireframe = wireframe;
        m.needsUpdate = true;
      } else if ('wireframe' in m) {
        (m as THREE.MeshBasicMaterial).wireframe = wireframe;
      }
    };

    if (Array.isArray(obj.material)) obj.material.forEach(applyMat);
    else if (obj.material) applyMat(obj.material);
  });
}

function RealGLTFModel({
  url,
  wireframe,
  autoRotate,
  onStats,
}: {
  url: string;
  wireframe: boolean;
  autoRotate: boolean;
  onStats?: (s: { polygons: number; vertices: number }) => void;
}) {
  const fullUrl = getFullUrl(url);
  const gltf = useGLTF(fullUrl);
  const ref = useRef<THREE.Group>(null);

  // Deep-clone scene and materials so viewers never mutate shared GLTF cache
  const scene = useMemo(() => {
    if (!gltf.scene) return null;
    const cloned = gltf.scene.clone(true);
    cloned.traverse((obj: THREE.Object3D) => {
      if (obj instanceof THREE.Mesh && obj.material) {
        if (Array.isArray(obj.material)) {
          obj.material = obj.material.map((m) => m.clone());
        } else {
          obj.material = obj.material.clone();
        }
      }
    });
    normalizeAndGround(cloned, 2.25);
    return cloned;
  }, [gltf.scene]);

  useEffect(() => {
    if (!scene) return;
    enhanceMaterials(scene, wireframe);

    if (onStats) {
      let polygons = 0;
      let vertices = 0;
      scene.traverse((obj: THREE.Object3D) => {
        if (obj instanceof THREE.Mesh && obj.geometry) {
          const pos = obj.geometry.attributes.position;
          if (pos) vertices += pos.count;
          polygons += (obj.geometry.index ? obj.geometry.index.count : pos?.count || 0) / 3;
        }
      });
      onStats({ polygons: Math.round(polygons), vertices: Math.round(vertices) });
    }
  }, [scene, wireframe, onStats]);

  // Dispose cloned materials/geometries when scene changes or unmounts
  useEffect(() => {
    return () => {
      if (scene) {
        scene.traverse((obj: THREE.Object3D) => {
          if (obj instanceof THREE.Mesh && obj.material) {
            if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
            else obj.material.dispose();
          }
        });
      }
    };
  }, [scene]);

  useFrame((_, delta) => {
    if (ref.current && autoRotate) {
      ref.current.rotation.y += delta * 0.38;
    }
  });

  if (!scene) return null;

  return (
    <group ref={ref}>
      <primitive object={scene} />
    </group>
  );
}

function ProceduralModel({
  kind = 'generic',
  color = '#8B5CF6',
  wireframe,
  autoRotate,
  onStats,
}: {
  kind?: GeometryKind;
  color?: string;
  wireframe: boolean;
  autoRotate: boolean;
  onStats?: (s: { polygons: number; vertices: number }) => void;
}) {
  const ref = useRef<THREE.Group>(null);
  const currentGroupRef = useRef<THREE.Group | null>(null);

  useEffect(() => {
    const g = buildGroup(kind, color, wireframe);
    normalizeAndGround(g, 2.25);

    if (ref.current) {
      if (currentGroupRef.current) {
        disposeObject3D(currentGroupRef.current);
      }
      ref.current.clear();
      ref.current.add(g);
      currentGroupRef.current = g;
    }

    if (onStats) {
      let polygons = 0;
      let vertices = 0;
      g.traverse((obj: THREE.Object3D) => {
        if (obj instanceof THREE.Mesh && obj.geometry) {
          const pos = obj.geometry.attributes.position;
          if (pos) vertices += pos.count;
          polygons += (obj.geometry.index ? obj.geometry.index.count : pos.count) / 3;
        }
      });
      onStats({ polygons: Math.round(polygons), vertices: Math.round(vertices) });
    }

    return () => {
      disposeObject3D(g);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kind, color, wireframe]);

  useFrame((_, delta) => {
    if (ref.current && autoRotate) {
      ref.current.rotation.y += delta * 0.38;
    }
  });

  return <group ref={ref} />;
}

function CameraReset({ trigger }: { trigger: number }) {
  const { camera, controls } = useThree() as {
    camera: THREE.Camera & { position: THREE.Vector3; lookAt: (x: number, y: number, z: number) => void };
    controls: { target: THREE.Vector3; update?: () => void } | null;
  };
  useEffect(() => {
    if (!camera) return;
    camera.position.set(3.1, 1.55, 3.4);
    camera.lookAt(0, -0.05, 0);
    if (controls?.target) {
      controls.target.set(0, -0.05, 0);
      controls.update?.();
    }
  }, [trigger, camera, controls]);
  return null;
}

/**
 * 100% offline-reliable procedural HDR environment using Lightformer panels.
 * Delivers razor-sharp metallic & clearcoat reflections immediately with zero CDN fetches.
 */
function StudioEnvironment({ preset }: { preset: EnvPreset }) {
  const palette: Record<EnvPreset, { top: string; key: string; fill: string; rim: string; floor: string }> = {
    studio: { top: '#ffffff', key: '#f8fafc', fill: '#c4b5fd', rim: '#67e8f9', floor: '#1e1b4b' },
    city: { top: '#dbeafe', key: '#fef3c7', fill: '#93c5fd', rim: '#a78bfa', floor: '#1e293b' },
    sunset: { top: '#fed7aa', key: '#fb923c', fill: '#f472b6', rim: '#60a5fa', floor: '#431407' },
    dawn: { top: '#e0e7ff', key: '#fbcfe8', fill: '#818cf8', rim: '#5eead4', floor: '#1e1b4b' },
  };
  const p = palette[preset];

  return (
    <Environment resolution={256} frames={1} environmentIntensity={0.95}>
      <Lightformer form="rect" intensity={2.4} position={[0, 8, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[14, 14, 1]} color={p.top} />
      <Lightformer form="circle" intensity={3.2} position={[7, 5, 6]} rotation={[0, -Math.PI / 4, 0]} scale={5} color={p.key} />
      <Lightformer form="rect" intensity={1.8} position={[-7, 3, 4]} rotation={[0, Math.PI / 3, 0]} scale={[8, 4, 1]} color={p.fill} />
      <Lightformer form="ring" intensity={2.2} position={[0, 3, -8]} rotation={[0, 0, 0]} scale={6} color={p.rim} />
      <Lightformer form="rect" intensity={0.7} position={[0, -4, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[20, 20, 1]} color={p.floor} />
    </Environment>
  );
}

function Lighting({ ambient, preset }: { ambient: number; preset: EnvPreset }) {
  const keyColor = preset === 'sunset' ? '#ffd7aa' : preset === 'dawn' ? '#f5d0fe' : '#f8fafc';
  const rimColor = preset === 'sunset' ? '#60a5fa' : '#22d3ee';

  return (
    <>
      <hemisphereLight args={['#e2e8f0', '#18181b', Math.max(0.35, ambient * 0.8)]} />
      <ambientLight intensity={ambient * 0.35} />
      <directionalLight
        position={[5, 8, 5]}
        intensity={2.0}
        color={keyColor}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-near={1}
        shadow-camera-far={22}
        shadow-camera-left={-3.5}
        shadow-camera-right={3.5}
        shadow-camera-top={3.5}
        shadow-camera-bottom={-3.5}
        shadow-bias={-0.0003}
        shadow-normalBias={0.03}
        shadow-radius={3}
      />
      <directionalLight position={[-5, 4, -4]} intensity={0.95} color="#a78bfa" />
      <directionalLight position={[1, 2.5, -5.5]} intensity={0.85} color={rimColor} />
    </>
  );
}

export default function Viewer3D({
  kind = 'generic',
  modelUrl,
  color = '#8B5CF6',
  wireframe = false,
  showGrid = true,
  ambientIntensity = 0.65,
  autoRotate = false,
  className = '',
  fullscreen: fsProp = false,
  compact = false,
  onStats,
}: ViewerProps) {
  const [wire, setWire] = useState(wireframe);
  const [grid, setGrid] = useState(showGrid);
  const [ambient, setAmbient] = useState(ambientIntensity);
  const [rotate, setRotate] = useState(autoRotate);
  const [resetTrigger, setResetTrigger] = useState(0);
  const [fs, setFs] = useState(fsProp);
  const [envPreset, setEnvPreset] = useState<EnvPreset>('studio');

  useEffect(() => {
    setWire(wireframe);
  }, [wireframe]);

  const containerRef = useRef<HTMLDivElement>(null);

  const toggleFs = () => {
    if (!document.fullscreenElement) {
      containerRef.current?.requestFullscreen?.().then(() => setFs(true)).catch(() => {});
    } else {
      document.exitFullscreen?.().then(() => setFs(false)).catch(() => {});
    }
  };

  useEffect(() => {
    const handler = () => setFs(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', handler);
    return () => document.removeEventListener('fullscreenchange', handler);
  }, []);

  const Btn = ({ active, onClick, title, children }: { active?: boolean; onClick: () => void; title: string; children: ReactNode }) => (
    <button
      onClick={onClick}
      title={title}
      className={`btn-ghost h-8 w-8 p-0 ${active ? 'bg-violet-600/15 text-violet-400' : ''}`}
    >
      {children}
    </button>
  );

  return (
    <div ref={containerRef} className={`relative overflow-hidden rounded-xl border border-border bg-[#0a0b10] ${className}`}>
      <Canvas
        shadows="percentage"
        dpr={[1, 2]}
        camera={{ position: [3.1, 1.55, 3.4], fov: 42, near: 0.1, far: 100 }}
        gl={{
          antialias: true,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.15,
        }}
        className="!touch-none"
      >
        <color attach="background" args={['#0a0b10']} />
        <fog attach="fog" args={['#0a0b10', 9, 24]} />
        <Lighting ambient={ambient} preset={envPreset} />
        <StudioEnvironment preset={envPreset} />
        <Suspense
          fallback={
            <Html center>
              <div className="whitespace-nowrap rounded-lg border border-border bg-base-elevated/90 px-3 py-1.5 text-xs text-ink-200 backdrop-blur">
                Loading 3D model…
              </div>
            </Html>
          }
        >
          {modelUrl ? (
            <ModelErrorBoundary
              fallback={
                <ProceduralModel kind={kind} color={color} wireframe={wire} autoRotate={rotate} onStats={onStats} />
              }
            >
              <RealGLTFModel url={modelUrl} wireframe={wire} autoRotate={rotate} onStats={onStats} />
            </ModelErrorBoundary>
          ) : (
            <ProceduralModel kind={kind} color={color} wireframe={wire} autoRotate={rotate} onStats={onStats} />
          )}
        </Suspense>
        {grid && (
          <Grid
            args={[20, 20]}
            cellSize={0.5}
            cellThickness={0.55}
            cellColor="#1e2230"
            sectionSize={2.5}
            sectionThickness={1}
            sectionColor="#2d3347"
            fadeDistance={16}
            fadeStrength={1.6}
            infiniteGrid
            position={[0, FLOOR_Y, 0]}
          />
        )}
        <ContactShadows
          position={[0, FLOOR_Y + 0.005, 0]}
          opacity={0.62}
          scale={8}
          blur={2.1}
          far={3.8}
          resolution={512}
          color="#000000"
        />
        <OrbitControls
          makeDefault
          target={[0, -0.05, 0]}
          enablePan
          enableDamping
          dampingFactor={0.07}
          minDistance={1.4}
          maxDistance={11}
          maxPolarAngle={Math.PI * 0.495}
        />
        <CameraReset trigger={resetTrigger} />
      </Canvas>

      {/* Top-left: env + lighting (hidden in compact hero mode) */}
      {!compact && (
        <div className="absolute left-3 top-3 flex flex-wrap items-center gap-1.5">
          <div className="viewer-hud-pill flex items-center gap-1 rounded-xl px-1.5 py-1">
            <span className="px-1 text-2xs uppercase tracking-wide text-slate-400">Env</span>
            {(['studio', 'city', 'sunset', 'dawn'] as const).map((p) => (
              <button
                key={p}
                onClick={() => setEnvPreset(p)}
                className={`rounded-lg px-1.5 py-0.5 text-2xs capitalize transition ${envPreset === p ? 'viewer-hud-active' : 'text-slate-300'}`}
              >
                {p}
              </button>
            ))}
          </div>
          <div className="viewer-hud-pill hidden items-center gap-2 rounded-xl px-2.5 py-1.5 sm:flex">
            <Sun className="h-3.5 w-3.5 text-slate-400" />
            <input
              type="range" min={0} max={1.5} step={0.05} value={ambient}
              onChange={(e) => setAmbient(+e.target.value)}
              className="h-1 w-20 accent-violet-500"
            />
          </div>
        </div>
      )}

      {/* Top-right: viewport controls (hidden in compact hero mode) */}
      {!compact && (
        <div className="absolute right-3 top-3 flex items-center gap-1.5">
          <div className="viewer-hud-pill flex items-center gap-0.5 rounded-xl p-1">
            <Btn active={rotate} onClick={() => setRotate((r) => !r)} title="Auto-rotate"><Camera className="h-4 w-4" /></Btn>
            <Btn active={wire} onClick={() => setWire((w) => !w)} title="Wireframe"><Box className="h-4 w-4" /></Btn>
            <Btn active={grid} onClick={() => setGrid((g) => !g)} title="Grid"><Grid3x3 className="h-4 w-4" /></Btn>
            <Btn onClick={() => setResetTrigger((t) => t + 1)} title="Reset camera"><RotateCcw className="h-4 w-4" /></Btn>
            <Btn onClick={toggleFs} title="Fullscreen">{fs ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}</Btn>
          </div>
        </div>
      )}

      {/* Bottom-left: hint */}
      {!compact && (
        <div className="pointer-events-none absolute bottom-3 left-3 hidden text-2xs text-slate-400/75 sm:block">
          Drag to orbit · Scroll to zoom · Right-drag to pan
        </div>
      )}
    </div>
  );
}
