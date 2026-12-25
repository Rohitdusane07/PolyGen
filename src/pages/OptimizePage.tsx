import { Suspense, lazy, useMemo, useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { SlidersHorizontal, Smartphone, Monitor, Glasses, Globe, Settings2, Loader2, Check, Sparkles, Download } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { formatNumber } from '@/lib/storage';
import { optimizeAssetApi, getAssetDownloadUrl, type OptimizationResult } from '@/services/api';

const Viewer3D = lazy(() => import('@/three/Viewer3D'));

const PLATFORMS = [
  { id: 'mobile', label: 'Mobile', icon: Smartphone, target: 0.25 },
  { id: 'pc', label: 'PC', icon: Monitor, target: 0.6 },
  { id: 'vr', label: 'VR/AR', icon: Glasses, target: 0.4 },
  { id: 'web', label: 'Web', icon: Globe, target: 0.2 },
  { id: 'custom', label: 'Custom', icon: Settings2, target: 0.5 },
] as const;

export default function OptimizePage() {
  const { assets, addAsset, toast } = useApp();
  const location = useLocation();
  const initialAssetId = (location.state as { assetId?: string } | null)?.assetId;
  const [assetId, setAssetId] = useState(initialAssetId || assets[0]?.id || '');

  useEffect(() => {
    if (initialAssetId) setAssetId(initialAssetId);
    else if (!assetId && assets[0]?.id) setAssetId(assets[0].id);
  }, [initialAssetId, assets, assetId]);
  const [reduction, setReduction] = useState(50);
  const [platform, setPlatform] = useState<string>('pc');
  const [optimizing, setOptimizing] = useState(false);
  const [optimizedResult, setOptimizedResult] = useState<OptimizationResult | null>(null);

  const asset = useMemo(() => assets.find((a) => a.id === assetId) ?? assets[0], [assets, assetId]);

  const originalPolys = asset?.polygons ?? 0;
  const targetPolygons = Math.round(originalPolys * (1 - reduction / 100));

  const applyPlatform = (id: string) => {
    setPlatform(id);
    const p = PLATFORMS.find((x) => x.id === id);
    if (p) setReduction(Math.round((1 - p.target) * 100));
  };

  const optimize = async () => {
    if (!asset) return;
    setOptimizing(true);
    setOptimizedResult(null);

    try {
      const res = await optimizeAssetApi(asset.id, {
        platform,
        targetReduction: reduction,
      });

      setOptimizedResult(res);
      addAsset(res.newAsset);
      toast({
        variant: 'success',
        title: 'Optimization complete',
        message: `${res.actualReductionPct}% reduction · ${formatNumber(res.optimizedPolygons)} tris in ${res.processingTimeMs}ms`,
      });
    } catch (err: unknown) {
      toast({
        variant: 'error',
        title: 'Optimization failed',
        message: err instanceof Error ? err.message : 'Failed to simplify mesh geometry.',
      });
    } finally {
      setOptimizing(false);
    }
  };

  if (!asset) {
    return <div className="panel p-8 text-center text-ink-400">No assets available. Generate or import a model first.</div>;
  }

  const currentOptPolys = optimizedResult ? optimizedResult.optimizedPolygons : targetPolygons;
  const currentReductionPct = optimizedResult ? optimizedResult.actualReductionPct : reduction;

  return (
    <div className="mx-auto max-w-7xl space-y-5">
      <div>
        <h1 className="text-xl font-bold text-ink-50">Optimization Studio</h1>
        <p className="text-xs text-ink-400">Real Trimesh quadric & fast decimation algorithms</p>
      </div>

      {/* Controls */}
      <div className="panel grid gap-4 p-4 lg:grid-cols-[1fr_1fr_1fr]">
        <div>
          <label className="label">Source asset</label>
          <select value={asset.id} onChange={(e) => { setAssetId(e.target.value); setOptimizedResult(null); }} className="input">
            {assets.map((a) => <option key={a.id} value={a.id}>{a.name} ({formatNumber(a.polygons)} tris)</option>)}
          </select>
        </div>
        <div>
          <label className="label">Target platform</label>
          <div className="flex flex-wrap gap-1.5">
            {PLATFORMS.map((p) => (
              <button key={p.id} onClick={() => applyPlatform(p.id)}
                className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs transition ${platform === p.id ? 'border-violet-500/60 bg-violet-600/15 text-violet-300' : 'border-border bg-base-elevated text-ink-300 hover:border-border-strong'}`}>
                <p.icon className="h-3.5 w-3.5" /> {p.label}
              </button>
            ))}
          </div>
        </div>
        <div>
          <label className="label">Reduction target: <span className="text-violet-400">{reduction}%</span></label>
          <input type="range" min={10} max={95} value={reduction} onChange={(e) => { setReduction(+e.target.value); setOptimizedResult(null); }} className="w-full accent-violet-500" />
          <div className="mt-1 flex justify-between text-2xs text-ink-400">
            <span>Original: {formatNumber(originalPolys)}</span>
            <span>Target: ~{formatNumber(targetPolygons)}</span>
          </div>
        </div>
      </div>

      {/* Comparison Viewport */}
      <div className="grid gap-3 lg:grid-cols-2">
        {/* Original */}
        <div className="panel overflow-hidden">
          <div className="flex items-center justify-between border-b border-border px-4 py-2.5">
            <span className="text-sm font-medium text-ink-100">Original Model</span>
            <span className="chip">{formatNumber(originalPolys)} tris</span>
          </div>
          <Suspense fallback={<div className="aspect-video animate-pulse-soft bg-base-elevated" />}>
            <Viewer3D
              kind={asset.geometry}
              modelUrl={asset.modelUrl}
              color={asset.color}
              className="aspect-video w-full"
            />
          </Suspense>
        </div>

        {/* Optimized */}
        <div className="panel overflow-hidden">
          <div className="flex items-center justify-between border-b border-border px-4 py-2.5">
            <span className="text-sm font-medium text-ink-100">
              Optimized {optimizedResult && <Check className="ml-1 inline h-3.5 w-3.5 text-success-500" />}
            </span>
            <span className={`chip ${optimizedResult ? '!border-success-500/40 !text-success-500' : ''}`}>
              {formatNumber(currentOptPolys)} tris
            </span>
          </div>
          <Suspense fallback={<div className="aspect-video animate-pulse-soft bg-base-elevated" />}>
            <Viewer3D
              kind={asset.geometry}
              modelUrl={optimizedResult ? optimizedResult.modelUrl : asset.modelUrl}
              color={optimizedResult ? '#22D3EE' : asset.color}
              wireframe={optimizing}
              className="aspect-video w-full"
            />
          </Suspense>
        </div>
      </div>

      {/* Action + results */}
      <div className="grid gap-3 lg:grid-cols-[1fr_320px]">
        <div className="panel p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="h-4 w-4 text-violet-400" />
              <span className="text-sm font-semibold text-ink-100">Mesh Decimation Run</span>
            </div>
            <button onClick={optimize} disabled={optimizing} className="btn-primary">
              {optimizing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
              {optimizing ? 'Decimating topology…' : 'Optimize Model'}
            </button>
          </div>

          <AnimatePresence>
            {optimizing && (
              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="mt-3">
                <div className="mb-1.5 flex justify-between text-2xs text-ink-400">
                  <span>Executing Trimesh simplification…</span>
                  <span className="font-mono animate-pulse">Running</span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-base-elevated">
                  <motion.div
                    className="h-full bg-gradient-to-r from-violet-500 to-cyan-500"
                    initial={{ x: '-100%' }}
                    animate={{ x: '100%' }}
                    transition={{ repeat: Infinity, duration: 1.2, ease: 'linear' }}
                    style={{ width: '50%' }}
                  />
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {optimizedResult && (
            <>
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-4 grid grid-cols-3 gap-2 text-center">
                <Result label="Actual Reduction" value={`${optimizedResult.actualReductionPct}%`} tone="text-violet-400" />
                <Result label="Reduced Tris" value={formatNumber(optimizedResult.originalPolygons - optimizedResult.optimizedPolygons)} tone="text-cyan-400" />
                <Result label="Duration" value={`${optimizedResult.processingTimeMs} ms`} tone="text-success-500" />
              </motion.div>
              <button
                onClick={() => {
                  const url = getAssetDownloadUrl(optimizedResult.newAsset.id);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = `${optimizedResult.newAsset.name.replace(/\s+/g, '_')}.glb`;
                  document.body.appendChild(a);
                  a.click();
                  document.body.removeChild(a);
                  toast({ variant: 'success', title: 'Download started', message: optimizedResult.newAsset.name });
                }}
                className="btn-primary mt-3 w-full"
              >
                <Download className="h-4 w-4" /> Download Optimized GLB ({formatNumber(optimizedResult.optimizedPolygons)} tris)
              </button>
            </>
          )}
        </div>

        <div className="panel p-4">
          <p className="mb-3 text-2xs uppercase tracking-wide text-ink-400">Optimization Profile</p>
          <div className="space-y-2 text-xs">
            <Row label="Original Polygons" value={formatNumber(originalPolys)} />
            <Row label="Achieved Polygons" value={formatNumber(currentOptPolys)} />
            <Row label="Reduction Achieved" value={`${currentReductionPct}%`} accent />
            <Row label="Platform Profile" value={PLATFORMS.find((p) => p.id === platform)?.label ?? ''} />
            <Row label="Saved to Library" value={optimizedResult ? 'Yes' : 'Pending'} />
          </div>
        </div>
      </div>
    </div>
  );
}

function Result({ label, value, tone }: { label: string; value: string; tone: string }) {
  return (
    <div className="rounded-lg border border-border bg-base-elevated p-2.5">
      <p className={`text-base font-bold ${tone}`}>{value}</p>
      <p className="text-2xs text-ink-400">{label}</p>
    </div>
  );
}

function Row({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-ink-400">{label}</span>
      <span className={`font-mono ${accent ? 'text-violet-400' : 'text-ink-100'}`}>{value}</span>
    </div>
  );
}
