import { Suspense, lazy, useMemo, useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Sparkles, Cpu, HardDrive, Clock, ArrowRight, Wand2, Box,
  FolderPlus, Upload, Eye, Zap, GalleryHorizontalEnd, TrendingUp,
  Rocket, ChevronRight, MoreHorizontal,
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { EXAMPLE_PROMPTS } from '@/lib/mockData';
import { formatNumber, formatDate } from '@/lib/storage';
import AssetDetailModal from '@/components/AssetDetailModal';
import CountUp from '@/components/ui/CountUp';
import { fetchDashboardStats, type DashboardStats } from '@/services/api';
import type { Asset } from '@/types';

const Thumbnail3D = lazy(() => import('@/three/Thumbnail3D'));
const Viewer3D = lazy(() => import('@/three/Viewer3D'));

const QUICK_ACTIONS = [
  { label: 'Generate 3D', sub: 'From Prompt', icon: Wand2, to: '/generate', primary: true },
  { label: 'Upload Model', sub: 'Import local file', icon: Upload, to: '/my-assets' },
  { label: 'Open Studio', sub: 'Optimize mesh', icon: Zap, to: '/optimize' },
  { label: 'Explore Gallery', sub: 'Browse all assets', icon: GalleryHorizontalEnd, to: '/gallery' },
];

function MiniSparkline({ color, up }: { color: string; up: boolean }) {
  const pts = up
    ? [60, 45, 50, 32, 42, 28, 35, 20, 25, 10]
    : [10, 25, 20, 35, 28, 42, 32, 48, 42, 60];
  const max = Math.max(...pts);
  const min = Math.min(...pts);
  const h = 32;
  const w = 80;
  const coords = pts.map((p, i) => {
    const x = (i / (pts.length - 1)) * w;
    const y = h - ((p - min) / (max - min || 1)) * h;
    return `${x},${y}`;
  }).join(' ');
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} fill="none">
      <polyline
        points={coords}
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
        opacity={0.8}
      />
    </svg>
  );
}

function RecentAssetCard({ asset, onOpen }: { asset: Asset; onOpen: (a: Asset) => void }) {
  const navigate = useNavigate();
  const kind = asset.geometry && asset.geometry !== 'generic' ? asset.geometry : asset.name;
  return (
    <div
      className="group relative flex flex-col overflow-hidden rounded-xl border border-border bg-base-surface transition hover:border-violet-500/40 hover:shadow-glow cursor-pointer"
      onClick={() => onOpen(asset)}
    >
      <div className="relative aspect-square bg-[#0c0e14]">
        <Suspense fallback={<div className="h-full w-full bg-[#0c0e14]" />}>
          <Thumbnail3D kind={kind} modelUrl={asset.modelUrl} color={asset.color} className="h-full w-full" />
        </Suspense>
        <div className="absolute inset-x-0 bottom-0 flex translate-y-full items-center justify-center gap-1.5 bg-gradient-to-t from-black/90 to-transparent p-2 transition-transform duration-200 group-hover:translate-y-0">
          <button onClick={(e) => { e.stopPropagation(); onOpen(asset); }} className="btn-secondary !py-1 !px-2.5 !text-2xs">
            <Eye className="h-3 w-3" /> View
          </button>
          <button
            onClick={(e) => { e.stopPropagation(); navigate('/optimize', { state: { assetId: asset.id } }); }}
            className="btn-secondary !py-1 !px-2.5 !text-2xs"
          >
            <Zap className="h-3 w-3" /> Studio
          </button>
        </div>
      </div>
      <div className="p-2.5">
        <p className="truncate text-xs font-semibold text-ink-100">{asset.name}</p>
        <div className="mt-1 flex items-center justify-between">
          <span className="text-2xs text-ink-400">{formatDate(asset.createdAt)}</span>
          <span className="chip !px-1.5 !py-0.5 text-2xs">{asset.format}</span>
        </div>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const { assets, toast, user, settings } = useApp();
  const isLight = settings.theme === 'light';
  const navigate = useNavigate();
  const [prompt, setPrompt] = useState('');
  const [selected, setSelected] = useState<Asset | null>(null);
  const [backendStats, setBackendStats] = useState<DashboardStats | null>(null);
  const [workspaceTab, setWorkspaceTab] = useState<'recent' | 'popular' | 'trending'>('recent');

  useEffect(() => {
    let mounted = true;
    fetchDashboardStats().then((s) => { if (mounted) setBackendStats(s); }).catch(() => {});
    return () => { mounted = false; };
  }, [assets]);

  const recent = useMemo(() => [...assets].sort((a, b) => b.createdAt - a.createdAt).slice(0, 8), [assets]);
  const heroAsset = recent[0] ?? null;

  const workspaceAssets = useMemo(() => {
    if (workspaceTab === 'popular') return [...assets].sort((a, b) => b.polygons - a.polygons).slice(0, 3);
    if (workspaceTab === 'trending') return [...assets].filter((a) => a.favorite).slice(0, 3);
    return recent.slice(0, 3);
  }, [assets, workspaceTab, recent]);

  const stats = useMemo(() => {
    if (backendStats) return backendStats;
    const total = assets.length;
    const optimized = assets.filter((a) => a.optimizedFromId || a.quality === 'high' || a.quality === 'ultra').length;
    const storage = assets.reduce((s, a) => s + (a.fileSizeMb || 0), 0);
    const weekAgo = Date.now() - 7 * 86400000;
    const recentCount = assets.filter((a) => a.createdAt > weekAgo).length;
    return {
      totalAssets: total,
      successfulGenerations: total,
      optimizedAssets: optimized,
      totalExports: 0,
      storageUsedMb: Math.round(storage * 10) / 10,
      recentGenerations: recentCount,
    };
  }, [assets, backendStats]);

  const generate = (p?: string) => {
    const text = (p ?? prompt).trim();
    if (!text) {
      toast({ variant: 'warning', title: 'Enter a prompt', message: 'Describe what you want to generate.' });
      return;
    }
    navigate('/generate', { state: { prompt: text, autoStart: true } });
  };

  const STAT_CARDS = [
    {
      key: 'totalAssets', label: 'Total Assets', icon: Box,
      color: 'text-violet-400', glow: '#8B5CF6', pct: '+12%', up: true,
    },
    {
      key: 'optimizedAssets', label: 'Optimized Models', icon: Cpu,
      color: 'text-cyan-400', glow: '#06B6D4', pct: '+8%', up: true,
    },
    {
      key: 'storageUsedMb', label: 'Storage Used (MB)', icon: HardDrive,
      color: 'text-blue-400', glow: '#3B82F6', pct: '+5%', up: true,
    },
    {
      key: 'recentGenerations', label: 'Recent Generations', icon: Clock,
      color: 'text-emerald-400', glow: '#10B981', pct: '+16%', up: true,
    },
  ];

  return (
    <div className="mx-auto max-w-[1400px] space-y-4">

      {/* ── HERO + WORKSPACE ── */}
      <div className="grid gap-4 lg:grid-cols-[1fr_320px]">

        {/* Hero Banner */}
        <section className="hero-banner relative overflow-hidden rounded-2xl border transition-colors" style={{ minHeight: 260 }}>
          {/* Radial glows */}
          <div className={`pointer-events-none absolute -right-20 -top-20 h-80 w-80 rounded-full blur-[80px] ${isLight ? 'bg-violet-400/25' : 'bg-violet-600/20'}`} />
          <div className={`pointer-events-none absolute -bottom-10 left-20 h-60 w-60 rounded-full blur-[70px] ${isLight ? 'bg-cyan-400/20' : 'bg-cyan-600/15'}`} />

          {/* Floating particles */}
          {[...Array(6)].map((_, i) => (
            <motion.div
              key={i}
              className={`pointer-events-none absolute h-2 w-2 rounded-full ${isLight ? 'bg-violet-500/25' : 'bg-violet-400/40'}`}
              style={{ left: `${10 + i * 15}%`, top: `${15 + (i % 3) * 25}%` }}
              animate={{ y: [-6, 6, -6], opacity: [0.4, 0.9, 0.4] }}
              transition={{ duration: 2.5 + i * 0.4, repeat: Infinity, ease: 'easeInOut' }}
            />
          ))}

          <div className="relative grid h-full grid-cols-1 gap-0 md:grid-cols-[1fr_280px]">
            {/* Left text */}
            <div className="flex flex-col justify-center p-7 md:p-8">
              <span className={`mb-3 inline-flex w-fit items-center gap-1.5 rounded-full border px-3 py-1 text-2xs font-semibold ${
                isLight
                  ? 'border-violet-200 bg-white/80 text-violet-700 shadow-sm'
                  : 'border-violet-500/30 bg-violet-500/10 text-violet-300'
              }`}>
                <Sparkles className="h-3 w-3" /> Real AI-Powered 3D Pipeline
              </span>
              <h1 className={`text-3xl font-black leading-[1.1] tracking-tight md:text-4xl ${isLight ? 'text-slate-900' : 'text-white'}`}>
                Turn Ideas Into<br />
                <span className={`bg-gradient-to-r bg-clip-text text-transparent ${
                  isLight
                    ? 'from-violet-600 via-fuchsia-600 to-cyan-600'
                    : 'from-violet-400 via-fuchsia-400 to-cyan-400'
                }`}>
                  Stunning 3D Assets.
                </span>
              </h1>
              <p className={`mt-3 max-w-sm text-sm leading-relaxed ${isLight ? 'text-slate-600' : 'text-ink-400'}`}>
                Generate, texture, optimize, and export game-ready 3D models with the power of AI.
              </p>
              <div className="mt-5 space-y-2.5">
                <div className="relative max-w-lg">
                  <textarea
                    rows={2}
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && (e.metaKey || e.ctrlKey || !e.shiftKey)) {
                        e.preventDefault();
                        generate();
                      }
                    }}
                    placeholder="Paste or type asset description… e.g. A futuristic cyberpunk robot with glowing neon armor"
                    className={`w-full resize-none rounded-xl border px-3.5 py-2.5 text-xs backdrop-blur-md transition focus:outline-none focus:ring-2 focus:ring-violet-500/25 ${
                      isLight
                        ? 'border-slate-200/90 bg-white/85 text-slate-900 placeholder:text-slate-400 focus:border-violet-400 focus:bg-white shadow-sm'
                        : 'border-white/15 bg-white/[0.06] text-white placeholder:text-indigo-300/40 focus:border-violet-500/60 focus:bg-white/[0.09] shadow-inner'
                    }`}
                  />
                  {prompt && (
                    <button
                      type="button"
                      onClick={() => setPrompt('')}
                      className={`absolute right-2.5 top-2.5 rounded-full p-1 text-2xs ${isLight ? 'text-slate-400 hover:bg-slate-100 hover:text-slate-700' : 'text-ink-400 hover:bg-white/10 hover:text-white'}`}
                      title="Clear"
                    >
                      ✕
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <motion.button
                    whileHover={{ scale: 1.03 }}
                    whileTap={{ scale: 0.97 }}
                    onClick={() => generate()}
                    className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 via-indigo-600 to-violet-500 px-5 py-2.5 text-sm font-semibold text-white shadow-glow transition hover:from-violet-500 hover:to-violet-400 active:scale-95"
                  >
                    <Wand2 className="h-4 w-4" /> Generate 3D
                  </motion.button>
                  <span className={`text-2xs ${isLight ? 'text-slate-500' : 'text-indigo-300/50'}`}>
                    Press <kbd className={`rounded border px-1.5 py-0.5 font-mono text-[10px] ${
                      isLight
                        ? 'border-slate-300 bg-white text-slate-700 shadow-sm'
                        : 'border-white/10 bg-white/5 text-indigo-200'
                    }`}>Enter ↵</kbd> to generate
                  </span>
                </div>
              </div>
              {/* Example prompts */}
              <div className="mt-4 flex flex-wrap gap-1.5">
                {EXAMPLE_PROMPTS.slice(0, 4).map((ex) => (
                  <button
                    key={ex.label}
                    onClick={() => { setPrompt(ex.prompt); generate(ex.prompt); }}
                    className={`rounded-full border px-2.5 py-1 text-2xs backdrop-blur transition ${
                      isLight
                        ? 'border-slate-200/90 bg-white/80 text-slate-600 shadow-sm hover:border-violet-300 hover:bg-violet-50 hover:text-violet-700'
                        : 'border-border bg-white/5 text-ink-300 hover:border-violet-500/40 hover:text-violet-300'
                    }`}
                  >
                    {ex.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Hero 3D Viewer */}
            <div className="hidden md:flex items-center justify-center pr-5">
              <div className={`relative h-[228px] w-[248px] overflow-hidden rounded-2xl ${isLight ? 'shadow-xl shadow-violet-900/15 ring-1 ring-slate-900/10' : ''}`}>
                <div className="pointer-events-none absolute inset-0 rounded-full bg-violet-500/15 blur-3xl" />
                <Suspense fallback={<div className="h-full w-full rounded-2xl bg-base-elevated animate-pulse-soft" />}>
                  <Viewer3D
                    kind={heroAsset?.geometry ?? 'crystal'}
                    modelUrl={heroAsset?.modelUrl}
                    color={heroAsset?.color ?? '#8B5CF6'}
                    autoRotate
                    showGrid={false}
                    compact
                    className="h-full w-full rounded-2xl border-0"
                  />
                </Suspense>
              </div>
            </div>
          </div>
        </section>

        {/* Workspace Panel */}
        <section className="flex flex-col overflow-hidden rounded-2xl border border-border bg-base-surface">
          <div className="flex items-center justify-between border-b border-border px-4 py-3">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-violet-400" />
              <span className="text-sm font-semibold text-ink-50">Your Workspace</span>
            </div>
            <button className="btn-ghost h-7 w-7 p-0">
              <MoreHorizontal className="h-4 w-4" />
            </button>
          </div>

          {/* Tabs */}
          <div className="flex border-b border-border">
            {(['recent', 'popular', 'trending'] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setWorkspaceTab(tab)}
                className={`flex-1 py-2 text-xs font-medium capitalize transition ${
                  workspaceTab === tab
                    ? 'border-b-2 border-violet-500 text-violet-300'
                    : 'text-ink-400 hover:text-ink-200'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          <div className="flex-1 space-y-1.5 overflow-y-auto p-3">
            {workspaceAssets.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-2 py-8 text-center">
                <Box className="h-8 w-8 text-ink-500" />
                <p className="text-xs text-ink-400">No assets yet. Generate your first!</p>
                <button onClick={() => navigate('/generate')} className="btn-primary !py-1.5 !text-xs mt-1">
                  <Wand2 className="h-3.5 w-3.5" /> Generate
                </button>
              </div>
            ) : (
              workspaceAssets.map((a) => (
                <div
                  key={a.id}
                  className="group flex items-center gap-3 rounded-lg border border-border bg-base-elevated p-2.5 transition hover:border-violet-500/40 cursor-pointer"
                  onClick={() => setSelected(a)}
                >
                  <div className="h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-[#0c0e14]">
                    <Suspense fallback={<div className="h-full w-full bg-[#0c0e14]" />}>
                      <Thumbnail3D kind={a.geometry && a.geometry !== 'generic' ? a.geometry : a.name} modelUrl={a.modelUrl} color={a.color} className="h-full w-full" />
                    </Suspense>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold text-ink-100">{a.name}</p>
                    <p className="truncate text-2xs text-ink-400">
                      {(a.fileSizeMb || 0).toFixed(1)} MB · {formatDate(a.createdAt)}
                    </p>
                  </div>
                  <button
                    onClick={(e) => { e.stopPropagation(); navigate('/optimize', { state: { assetId: a.id } }); }}
                    className="shrink-0 rounded-lg border border-border bg-base-surface px-2.5 py-1 text-2xs font-medium text-violet-300 opacity-0 transition group-hover:opacity-100 hover:border-violet-500/50"
                  >
                    Open ↗
                  </button>
                </div>
              ))
            )}
          </div>

          <div className="border-t border-border p-3">
            <button onClick={() => navigate('/my-assets')} className="flex w-full items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-medium text-violet-400 transition hover:text-violet-300">
              View all assets <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </section>
      </div>

      {/* ── STAT CARDS ── */}
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {STAT_CARDS.map(({ key, label, icon: Icon, color, glow, pct, up }, i) => (
          <motion.div
            key={key}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.06 }}
            className="relative overflow-hidden rounded-xl border border-border bg-base-surface p-4"
          >
            <div className="pointer-events-none absolute -right-6 -top-6 h-20 w-20 rounded-full blur-2xl opacity-30" style={{ backgroundColor: glow }} />
            <div className="flex items-center justify-between">
              <div className={`flex h-9 w-9 items-center justify-center rounded-lg`} style={{ backgroundColor: `${glow}18` }}>
                <Icon className={`h-4.5 w-4.5 ${color}`} />
              </div>
              <span className={`flex items-center gap-0.5 text-2xs font-semibold ${up ? 'text-emerald-400' : 'text-error-400'}`}>
                {up ? '↑' : '↓'} {pct}
              </span>
            </div>
            <p className="mt-3 text-2xl font-bold text-ink-50">
              <CountUp value={stats[key as keyof typeof stats]} />
              {key === 'storageUsedMb' && <span className="ml-1 text-sm font-normal text-ink-400">MB</span>}
            </p>
            <p className="mt-0.5 text-xs text-ink-400">{label}</p>
            <div className="mt-2 opacity-70">
              <MiniSparkline color={glow} up={up} />
            </div>
          </motion.div>
        ))}
      </section>

      {/* ── RECENT ASSETS + QUICK ACTIONS ── */}
      <div className="grid gap-4 lg:grid-cols-[1fr_280px]">

        {/* Recent Assets */}
        <section>
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Box className="h-4 w-4 text-violet-400" />
              <h2 className="text-base font-bold text-ink-50">Recent Assets</h2>
            </div>
            <button onClick={() => navigate('/my-assets')} className="flex items-center gap-1 text-xs font-medium text-violet-400 hover:text-violet-300 transition">
              View All <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {recent.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-border bg-base-surface py-16 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-violet-500/10">
                <FolderPlus className="h-7 w-7 text-violet-400" />
              </div>
              <div>
                <p className="text-sm font-semibold text-ink-100">No assets yet</p>
                <p className="text-xs text-ink-400">Create your first 3D model using AI generation.</p>
              </div>
              <button onClick={() => navigate('/generate')} className="btn-primary mt-1">
                <Wand2 className="h-4 w-4" /> Generate Asset
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
              {recent.slice(0, 10).map((a) => (
                <RecentAssetCard key={a.id} asset={a} onOpen={setSelected} />
              ))}
            </div>
          )}
        </section>

        {/* Quick Actions */}
        <section className="flex flex-col gap-3">
          <div className="flex items-center gap-2 mb-0">
            <Zap className="h-4 w-4 text-cyan-400" />
            <h2 className="text-base font-bold text-ink-50">Quick Actions</h2>
          </div>

          <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-1">
            {QUICK_ACTIONS.map(({ label, sub, icon: Icon, to, primary }) => (
              <motion.button
                key={label}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => navigate(to)}
                className={`flex items-center gap-3 rounded-xl border p-3 text-left transition ${
                  primary
                    ? 'border-violet-500/40 bg-gradient-to-br from-violet-600/20 to-violet-500/5 hover:from-violet-600/30'
                    : 'border-border bg-base-surface hover:border-border-strong hover:bg-base-elevated'
                }`}
              >
                <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${primary ? 'bg-violet-600' : 'bg-base-elevated'}`}>
                  <Icon className={`h-4.5 w-4.5 ${primary ? 'text-white' : 'text-ink-300'}`} />
                </div>
                <div className="min-w-0">
                  <p className={`text-xs font-semibold ${primary ? 'text-violet-200' : 'text-ink-100'}`}>{label}</p>
                  <p className="text-2xs text-ink-400">{sub}</p>
                </div>
              </motion.button>
            ))}
          </div>

          {/* CTA Banner */}
          <div className="relative mt-auto overflow-hidden rounded-xl border border-violet-500/20 bg-gradient-to-br from-violet-600/15 to-cyan-600/10 p-4">
            <div className="pointer-events-none absolute -right-4 -top-4 h-20 w-20 rounded-full bg-violet-500/20 blur-2xl" />
            <Rocket className="mb-2 h-5 w-5 text-violet-300" />
            <p className="text-xs font-semibold text-ink-50">Let's build something amazing!</p>
            <p className="mt-0.5 text-2xs text-ink-400">Your next 3D masterpiece is just a prompt away.</p>
            <button
              onClick={() => navigate('/generate')}
              className="mt-3 flex h-8 w-8 items-center justify-center rounded-lg bg-violet-600 text-white shadow-glow transition hover:bg-violet-500"
            >
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </section>
      </div>

      {/* Stats footer */}
      <div className="flex flex-wrap items-center gap-4 rounded-xl border border-border bg-base-surface p-3 text-xs text-ink-400">
        <span className="flex items-center gap-1.5"><Box className="h-3.5 w-3.5 text-violet-400" />{formatNumber(assets.length)} total assets</span>
        <span className="flex items-center gap-1.5"><HardDrive className="h-3.5 w-3.5 text-blue-400" />{stats.storageUsedMb} MB stored</span>
        <span className="flex items-center gap-1.5"><Sparkles className="h-3.5 w-3.5 text-cyan-400" />Real AI Text-to-3D Pipeline</span>
        <span className="ml-auto flex items-center gap-1.5">
          Welcome back, <span className="font-semibold text-violet-300">{user.name}</span> 👋
        </span>
      </div>

      <AssetDetailModal asset={selected} onClose={() => setSelected(null)} />
    </div>
  );
}
