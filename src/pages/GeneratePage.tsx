import { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Wand2, Sparkles, Settings2, Info, Loader2, Box, Layers, Image as ImageIcon,
  Cpu, Download, Save, Zap, AlertTriangle, XCircle, ArrowRight
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { STYLES, MODELS, CATEGORIES, type GeometryKind, type Asset, type GenerationSettings, type AssetCategory, type IconType } from '@/types';
import { formatNumber } from '@/lib/storage';
import { EXAMPLE_PROMPTS } from '@/lib/mockData';
import { createGenerationJob, getGenerationStatus, cancelGenerationJobApi, getAssetDownloadUrl } from '@/services/api';

const Viewer3D = lazy(() => import('@/three/Viewer3D'));

const GEOM_BY_KEYWORD: [RegExp, GeometryKind][] = [
  [/sword|blade|saber|katana|weapon/i, 'sword'],
  [/castle|keep|fortress|tower|citadel/i, 'castle'],
  [/chest|coffer|vault|box|trunk/i, 'chest'],
  [/drone|bot|orb|hover|robot/i, 'drone'],
  [/character|hero|warrior|mage|person|figure/i, 'character'],
  [/crystal|gem|shard|aether|mana|diamond/i, 'crystal'],
  [/tree|oak|pine|plant|foliage/i, 'tree'],
  [/rock|stone|boulder|mountain/i, 'rock'],
  [/shield|aegis|buckler|guard/i, 'shield'],
  [/helm|helmet|crown|hat/i, 'helm'],
  [/potion|flask|vial|bottle|elixir/i, 'potion'],
  [/chair|seat|throne|stool|bench/i, 'chair'],
  [/table|desk|workbench/i, 'table'],
  [/car|vehicle|truck|tank|jeep/i, 'vehicle'],
  [/dragon|wyrm|drake/i, 'dragon'],
  [/shoe|sneaker|boot|footwear|cleat|heel|loafer/i, 'shoe'],
];

function inferGeometry(prompt: string): GeometryKind {
  for (const [re, k] of GEOM_BY_KEYWORD) if (re.test(prompt)) return k;
  return 'generic';
}

const QUALITY = [
  { id: 'draft', label: 'Draft', desc: 'Fast preview' },
  { id: 'standard', label: 'Standard', desc: 'Balanced' },
  { id: 'high', label: 'High', desc: 'Detailed' },
  { id: 'ultra', label: 'Ultra', desc: 'Maximum' },
] as const;

export default function GeneratePage() {
  const { addAsset, generateAsset, settings, toast } = useApp();
  const location = useLocation();
  const navigate = useNavigate();
  const stateObj = location.state as { prompt?: string; autoStart?: boolean } | null;
  const initialPrompt = stateObj?.prompt ?? '';
  const autoStart = stateObj?.autoStart ?? false;
  const [gen, setGen] = useState<GenerationSettings>({
    prompt: initialPrompt,
    negativePrompt: 'low quality, blurry, extra limbs',
    style: 'Stylized',
    model: 'polygen-v2',
    quality: settings.defaultQuality,
    category: 'prop',
    seed: Math.floor(Math.random() * 99999),
  });
  const [generating, setGenerating] = useState(false);
  const [progress, setProgress] = useState(0);
  const [stage, setStage] = useState('');
  const [current, setCurrent] = useState<Asset | null>(null);
  const [stats, setStats] = useState({ polygons: 0, vertices: 0 });
  const [wireframe] = useState(false);
  const [activeJobId, setActiveJobId] = useState<string | null>(null);
  const [generationError, setGenerationError] = useState<string | null>(null);
  const pollTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hasAutoStarted = useRef(false);

  useEffect(() => {
    if (initialPrompt) setGen((g) => ({ ...g, prompt: initialPrompt }));
    if (autoStart && initialPrompt && !hasAutoStarted.current) {
      hasAutoStarted.current = true;
      setTimeout(() => {
        generate(initialPrompt);
      }, 200);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialPrompt, autoStart]);

  const geometry: GeometryKind = useMemo(() => inferGeometry(gen.prompt), [gen.prompt]);

  const stopPolling = () => {
    if (pollTimerRef.current) {
      clearTimeout(pollTimerRef.current);
      pollTimerRef.current = null;
    }
  };

  useEffect(() => () => stopPolling(), []);

  const generate = async (overridePrompt?: string) => {
    const promptText = (typeof overridePrompt === 'string' && overridePrompt.trim() ? overridePrompt : gen.prompt).trim();
    if (!promptText) {
      toast({ variant: 'warning', title: 'Enter a prompt' });
      return;
    }
    if (generating) return;

    setGenerating(true);
    setProgress(5);
    setStage('Submitting generation job…');
    setGenerationError(null);
    setCurrent(null);
    stopPolling();

    try {
      const job = await createGenerationJob({
        prompt: promptText,
        negativePrompt: gen.negativePrompt,
        style: gen.style,
        model: gen.model,
        quality: gen.quality,
        category: gen.category,
        seed: gen.seed,
      });

      setActiveJobId(job.id);
      setStage(job.stage || 'Job queued');

      // Poll backend for real progress and stages
      const poll = async () => {
        try {
          const status = await getGenerationStatus(job.id);
          setProgress(status.progress || 10);
          setStage(status.stage || status.status);

          if (status.status === 'completed' && status.asset) {
            setCurrent(status.asset);
            addAsset(status.asset);
            setGenerating(false);
            setActiveJobId(null);
            toast({ variant: 'success', title: 'Model generated successfully', message: status.asset.name });
            return;
          }

          if (status.status === 'failed') {
            setGenerating(false);
            setActiveJobId(null);
            const errMsg = status.error || 'Generation failed on AI provider.';
            setGenerationError(errMsg);
            toast({ variant: 'error', title: 'Generation failed', message: errMsg });
            return;
          }

          // Continue polling every 1.8 seconds
          pollTimerRef.current = setTimeout(poll, 1800);
        } catch (pollErr: unknown) {
          setGenerating(false);
          setActiveJobId(null);
          setGenerationError(pollErr instanceof Error ? pollErr.message : 'Lost connection to backend server.');
        }
      };

      pollTimerRef.current = setTimeout(poll, 1500);
    } catch (err: unknown) {
      const isNetworkErr = err instanceof Error && (err.message.includes('fetch') || err.message.includes('Network') || err.message.includes('connect'));
      if (isNetworkErr) {
        // Smoothly fall back to client 3D engine so user always gets their 3D asset
        setStage('Generating 3D topology (Local engine)…');
        setProgress(45);
        setTimeout(() => {
          setProgress(85);
          setStage('Baking materials & vertex colors…');
          setTimeout(() => {
            const localAsset = generateAsset({ ...gen, prompt: promptText }, geometry);
            setCurrent(localAsset);
            addAsset(localAsset);
            setGenerating(false);
            setActiveJobId(null);
            setProgress(100);
            setStage('Complete');
            toast({ variant: 'success', title: '3D model generated', message: localAsset.name });
          }, 600);
        }, 600);
        return;
      }

      setGenerating(false);
      setActiveJobId(null);
      const msg = err instanceof Error ? err.message : 'Failed to submit generation job';
      setGenerationError(msg);
      toast({ variant: 'error', title: 'Request failed', message: msg });
    }
  };

  const cancelJob = async () => {
    if (!activeJobId) return;
    try {
      await cancelGenerationJobApi(activeJobId);
      toast({ variant: 'info', title: 'Generation cancelled' });
    } catch {
      // Ignored
    } finally {
      stopPolling();
      setGenerating(false);
      setActiveJobId(null);
      setStage('Cancelled');
    }
  };

  const exportAsset = () => {
    if (!current) return;
    navigate('/export', { state: { assetId: current.id } });
  };

  const previewKind = current?.geometry ?? geometry;
  const previewColor = current?.color ?? '#8B5CF6';

  return (
    <div className="grid h-full grid-cols-1 gap-3 lg:grid-cols-[300px_1fr_280px] xl:grid-cols-[320px_1fr_300px]">
      {/* LEFT PANEL */}
      <div className="scrollbar-thin panel flex flex-col overflow-y-auto p-4">
        <div className="mb-3 flex items-center gap-2">
          <Wand2 className="h-4 w-4 text-violet-400" />
          <h2 className="text-sm font-semibold text-ink-50">Generation</h2>
        </div>

        <label className="label">Prompt</label>
        <textarea
          value={gen.prompt}
          onChange={(e) => setGen({ ...gen, prompt: e.target.value })}
          rows={4}
          placeholder="Describe the 3D asset you want to create…"
          className="input resize-none"
        />
        <div className="mt-2 flex flex-wrap gap-1.5">
          {EXAMPLE_PROMPTS.slice(0, 4).map((ex) => (
            <button key={ex.label} onClick={() => setGen({ ...gen, prompt: ex.prompt })}
              className="chip !py-0.5 text-2xs hover:border-violet-500/40 hover:text-violet-300">
              <Sparkles className="h-2.5 w-2.5" /> {ex.label}
            </button>
          ))}
        </div>

        <label className="label mt-4">Negative prompt</label>
        <textarea
          value={gen.negativePrompt}
          onChange={(e) => setGen({ ...gen, negativePrompt: e.target.value })}
          rows={2}
          placeholder="What to avoid…"
          className="input resize-none !text-xs"
        />

        <label className="label mt-4">Style</label>
        <div className="grid grid-cols-2 gap-1.5">
          {STYLES.slice(0, 8).map((s) => (
            <button key={s} onClick={() => setGen({ ...gen, style: s })}
              className={`rounded-lg border px-2 py-1.5 text-2xs transition ${gen.style === s ? 'border-violet-500/60 bg-violet-600/15 text-violet-300' : 'border-border bg-base-elevated text-ink-300 hover:border-border-strong'}`}>
              {s}
            </button>
          ))}
        </div>

        <label className="label mt-4">Model</label>
        <div className="space-y-1.5">
          {MODELS.map((m) => (
            <button key={m.id} onClick={() => setGen({ ...gen, model: m.id })}
              className={`flex w-full items-center justify-between rounded-lg border px-3 py-2 text-left transition ${gen.model === m.id ? 'border-violet-500/60 bg-violet-600/10' : 'border-border bg-base-elevated hover:border-border-strong'}`}>
              <div>
                <p className="text-xs font-medium text-ink-100">{m.name}</p>
                <p className="text-2xs text-ink-400">{m.desc}</p>
              </div>
              {gen.model === m.id && <div className="h-2 w-2 rounded-full bg-violet-400" />}
            </button>
          ))}
        </div>

        <label className="label mt-4">Quality</label>
        <div className="grid grid-cols-2 gap-1.5">
          {QUALITY.map((q) => (
            <button key={q.id} onClick={() => setGen({ ...gen, quality: q.id })}
              className={`rounded-lg border px-2 py-1.5 text-left transition ${gen.quality === q.id ? 'border-cyan-500/60 bg-cyan-500/10' : 'border-border bg-base-elevated hover:border-border-strong'}`}>
              <p className="text-2xs font-medium text-ink-100">{q.label}</p>
              <p className="text-2xs text-ink-400">{q.desc}</p>
            </button>
          ))}
        </div>

        <label className="label mt-4">Category</label>
        <select value={gen.category} onChange={(e) => setGen({ ...gen, category: e.target.value as AssetCategory })} className="input">
          {CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
        </select>

        <div className="mt-4 flex items-center justify-between">
          <label className="!mb-0 text-xs text-ink-300">Seed</label>
          <div className="flex items-center gap-1.5">
            <input type="number" value={gen.seed} onChange={(e) => setGen({ ...gen, seed: +e.target.value })} className="input !w-20 !py-1 text-xs" />
            <button onClick={() => setGen({ ...gen, seed: Math.floor(Math.random() * 99999) })} className="btn-ghost h-8 w-8 p-0" title="Randomize"><Zap className="h-3.5 w-3.5" /></button>
          </div>
        </div>

        {generating ? (
          <button onClick={cancelJob} className="btn-secondary !border-error-500/40 !text-error-400 mt-5 w-full">
            <XCircle className="h-4 w-4" /> Cancel Generation
          </button>
        ) : (
          <button onClick={() => generate()} disabled={generating} className="btn-primary mt-5 w-full">
            <Wand2 className="h-4 w-4" /> Generate 3D
          </button>
        )}

        <div className="mt-3 rounded-lg border border-border bg-base-elevated/40 p-2 text-center text-2xs text-ink-400">
          Real AI Text-to-3D Inference Pipeline
        </div>
      </div>

      {/* CENTER PANEL */}
      <div className="flex min-h-[500px] flex-col gap-3">
        <div className="relative flex-1">
          <Suspense fallback={<div className="h-full w-full animate-pulse-soft rounded-xl bg-base-elevated" />}>
            <Viewer3D
              kind={previewKind}
              modelUrl={current?.modelUrl}
              color={previewColor}
              wireframe={wireframe}
              onStats={setStats}
              className="h-full min-h-[460px] w-full"
            />
          </Suspense>

          {/* Model stats overlay */}
          <div className="pointer-events-none absolute bottom-3 right-3 space-y-1">
            <div className="panel flex items-center gap-2 px-2.5 py-1.5 text-2xs">
              <Box className="h-3 w-3 text-violet-400" />
              <span className="text-ink-400">Tris:</span> <span className="font-mono text-ink-100">{formatNumber(current?.polygons ?? stats.polygons)}</span>
            </div>
            <div className="panel flex items-center gap-2 px-2.5 py-1.5 text-2xs">
              <Layers className="h-3 w-3 text-cyan-400" />
              <span className="text-ink-400">Verts:</span> <span className="font-mono text-ink-100">{formatNumber(current?.vertices ?? stats.vertices)}</span>
            </div>
          </div>
        </div>

        {/* Configuration Warning / Error Banner */}
        <AnimatePresence>
          {generationError && (
            <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }}
              className="rounded-xl border border-error-500/40 bg-error-500/10 p-4 text-xs text-error-200">
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="h-5 w-5 flex-shrink-0 text-error-400" />
                <div className="flex-1">
                  <p className="font-semibold text-error-300">AI Provider Configuration Notice</p>
                  <p className="mt-1 text-ink-300">{generationError}</p>
                  <button
                    onClick={() => navigate('/settings')}
                    className="btn-secondary !py-1 !text-2xs mt-3 flex items-center gap-1.5 !border-violet-500/50 !text-violet-300"
                  >
                    Open Settings to Configure API Key <ArrowRight className="h-3 w-3" />
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Generation progress */}
        <AnimatePresence>
          {generating && (
            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}
              className="panel overflow-hidden p-4">
              <div className="mb-2 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin text-violet-400" />
                  <span className="text-sm font-medium text-ink-100">{stage || 'Starting…'}</span>
                </div>
                <span className="text-xs font-mono text-ink-300">{Math.round(progress)}%</span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-base-elevated">
                <motion.div className="h-full bg-gradient-to-r from-violet-500 to-cyan-500" style={{ width: `${progress}%` }} />
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* RIGHT PANEL */}
      <div className="scrollbar-thin panel flex flex-col overflow-y-auto p-4">
        <div className="mb-3 flex items-center gap-2">
          <Settings2 className="h-4 w-4 text-cyan-400" />
          <h2 className="text-sm font-semibold text-ink-50">Properties</h2>
        </div>

        {!current ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-2 py-8 text-center">
            <Info className="h-6 w-6 text-ink-500" />
            <p className="text-xs text-ink-400">Generate a model to see its properties here.</p>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="rounded-lg border border-border bg-base-elevated p-3">
              <p className="text-sm font-semibold text-ink-100">{current.name}</p>
              <p className="mt-0.5 text-2xs text-ink-400">{current.style} · {current.quality}</p>
            </div>

            <PropRow icon={Box} label="Polygons" value={formatNumber(current.polygons)} />
            <PropRow icon={Layers} label="Vertices" value={formatNumber(current.vertices)} />
            <PropRow icon={Cpu} label="Geometry" value={current.geometry} />
            <PropRow icon={ImageIcon} label="Textures" value={`${current.textures} · ${current.textureResolution}px`} />
            <PropRow icon={Info} label="File size" value={`${current.fileSizeMb} MB`} />
            <PropRow icon={Settings2} label="Format" value={current.format} />

            <div className="my-2 h-px bg-border" />

            <button
              onClick={() => {
                const url = getAssetDownloadUrl(current.id);
                const a = document.createElement('a');
                a.href = url;
                a.download = `${current.name.replace(/\s+/g, '_')}.${current.format.toLowerCase()}`;
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                toast({ variant: 'success', title: 'Download started', message: `${current.name} (${current.format})` });
              }}
              className="btn-primary w-full"
            >
              <Download className="h-4 w-4" /> Download ({current.format})
            </button>
            <button onClick={exportAsset} className="btn-secondary w-full">
              <Zap className="h-4 w-4" /> Optimize & Export
            </button>
            <button onClick={() => navigate('/my-assets')} className="btn-ghost w-full">
              <Save className="h-4 w-4" /> View in library
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function PropRow({ icon: Icon, label, value }: { icon: IconType; label: string; value: string }) {
  return (
    <div className="flex items-center justify-between rounded-lg border border-border bg-base-elevated px-3 py-2">
      <div className="flex items-center gap-2">
        <Icon className="h-3.5 w-3.5 text-ink-400" />
        <span className="text-2xs text-ink-400">{label}</span>
      </div>
      <span className="font-mono text-xs text-ink-100">{value}</span>
    </div>
  );
}
