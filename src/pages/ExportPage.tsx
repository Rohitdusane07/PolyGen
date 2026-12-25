import { useMemo, useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Download, FileBox, Loader2, Check, Clock, HardDrive, Settings2, History } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { FORMATS, type AssetFormat, type ExportRecord } from '@/types';
import { formatNumber, formatDate } from '@/lib/storage';
import { EmptyState } from '@/components/ui/Feedback';
import { exportAssetApi, getExportDownloadUrl } from '@/services/api';

const TEX_RES = [256, 512, 1024, 2048] as const;
const OPT_LEVELS = ['None', 'Light', 'Balanced', 'Aggressive'] as const;

export default function ExportPage() {
  const { assets, exports, addExport, toast } = useApp();
  const location = useLocation();
  const initialAssetId = (location.state as { assetId?: string } | null)?.assetId;
  const [assetId, setAssetId] = useState(initialAssetId || assets[0]?.id || '');

  useEffect(() => {
    if (initialAssetId) setAssetId(initialAssetId);
    else if (!assetId && assets[0]?.id) setAssetId(assets[0].id);
  }, [initialAssetId, assets, assetId]);
  const [format, setFormat] = useState<AssetFormat>('GLB');
  const [texRes, setTexRes] = useState(1024);
  const [optLevel, setOptLevel] = useState<(typeof OPT_LEVELS)[number]>('Balanced');
  const [exporting, setExporting] = useState(false);

  const asset = useMemo(() => assets.find((a) => a.id === assetId) ?? assets[0], [assets, assetId]);

  const optFactor = optLevel === 'None' ? 1 : optLevel === 'Light' ? 0.85 : optLevel === 'Balanced' ? 0.65 : 0.4;
  const estPolys = asset ? Math.round(asset.polygons * optFactor) : 0;
  const estSize = asset ? +(asset.fileSizeMb * optFactor * (texRes / 1024)).toFixed(1) : 0;

  const doExport = async () => {
    if (!asset) return;
    setExporting(true);

    try {
      const rec = await exportAssetApi(asset.id, {
        format,
        textureResolution: texRes,
        optimizationLevel: optLevel,
      });

      addExport(rec);

      // Trigger actual file download
      const downloadUrl = getExportDownloadUrl(rec.id);
      const a = document.createElement('a');
      a.href = downloadUrl;
      a.download = `${asset.name.replace(/\s+/g, '_')}.${format.toLowerCase()}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);

      toast({
        variant: 'success',
        title: 'Export complete',
        message: `${asset.name} exported as real ${format} (${rec.fileSizeMb} MB)`,
      });
    } catch (err: unknown) {
      toast({
        variant: 'error',
        title: 'Export failed',
        message: err instanceof Error ? err.message : 'Failed to convert 3D model format.',
      });
    } finally {
      setExporting(false);
    }
  };

  const handleDownloadHistorical = (e: ExportRecord) => {
    const url = getExportDownloadUrl(e.id);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${e.assetName.replace(/\s+/g, '_')}.${e.format.toLowerCase()}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    toast({ variant: 'info', title: 'Download started', message: e.assetName });
  };

  if (!asset) {
    return <EmptyState icon={FileBox} title="Nothing to export" message="Generate or import a 3D model first." />;
  }

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <div>
        <h1 className="text-xl font-bold text-ink-50">Export Center</h1>
        <p className="text-xs text-ink-400">Convert and download actual game-ready 3D formats</p>
      </div>

      <div className="grid gap-3 lg:grid-cols-[1fr_360px]">
        {/* Config */}
        <div className="panel space-y-4 p-5">
          <div>
            <label className="label">Asset</label>
            <select value={asset.id} onChange={(e) => setAssetId(e.target.value)} className="input">
              {assets.map((a) => <option key={a.id} value={a.id}>{a.name} · {formatNumber(a.polygons)} tris</option>)}
            </select>
          </div>

          <div>
            <label className="label">Format</label>
            <div className="grid grid-cols-4 gap-2">
              {FORMATS.map((f) => (
                <button key={f} onClick={() => setFormat(f)}
                  className={`rounded-lg border px-2 py-3 text-center transition ${format === f ? 'border-violet-500/60 bg-violet-600/15 text-violet-300' : 'border-border bg-base-elevated text-ink-300 hover:border-border-strong'}`}>
                  <FileBox className="mx-auto mb-1 h-5 w-5" />
                  <span className="text-xs font-medium">{f}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="label">Texture resolution</label>
            <div className="grid grid-cols-4 gap-2">
              {TEX_RES.map((r) => (
                <button key={r} onClick={() => setTexRes(r)}
                  className={`rounded-lg border py-2 text-center text-xs transition ${texRes === r ? 'border-violet-500/60 bg-violet-600/15 text-violet-300' : 'border-border bg-base-elevated text-ink-300 hover:border-border-strong'}`}>
                  {r}px
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="label">Mesh optimization preset</label>
            <div className="grid grid-cols-4 gap-2">
              {OPT_LEVELS.map((l) => (
                <button key={l} onClick={() => setOptLevel(l)}
                  className={`rounded-lg border py-2 text-center text-xs transition ${optLevel === l ? 'border-cyan-500/60 bg-cyan-500/10 text-cyan-300' : 'border-border bg-base-elevated text-ink-300 hover:border-border-strong'}`}>
                  {l}
                </button>
              ))}
            </div>
          </div>

          {/* Impact preview */}
          <div className="rounded-lg border border-border bg-base-elevated p-3">
            <p className="mb-2 text-2xs uppercase tracking-wide text-ink-400">Target specifications</p>
            <div className="grid grid-cols-3 gap-3 text-center">
              <div>
                <p className="text-lg font-bold text-violet-400">{formatNumber(estPolys)}</p>
                <p className="text-2xs text-ink-400">Polygons</p>
              </div>
              <div>
                <p className="text-lg font-bold text-cyan-400">{estSize} MB</p>
                <p className="text-2xs text-ink-400">File size</p>
              </div>
              <div>
                <p className="text-lg font-bold text-success-500">{format}</p>
                <p className="text-2xs text-ink-400">Format</p>
              </div>
            </div>
          </div>

          <button onClick={doExport} disabled={exporting} className="btn-primary w-full">
            {exporting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
            {exporting ? 'Processing 3D conversion…' : `Export as ${format}`}
          </button>

          <AnimatePresence>
            {exporting && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <div className="mb-1 flex justify-between text-2xs text-ink-400">
                  <span>Converting geometry & baking format…</span>
                  <span className="font-mono animate-pulse">Converting</span>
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
        </div>

        {/* History */}
        <div className="panel flex flex-col p-4">
          <div className="mb-3 flex items-center gap-2">
            <History className="h-4 w-4 text-ink-400" />
            <h2 className="text-sm font-semibold text-ink-50">Export history</h2>
          </div>
          {exports.length === 0 ? (
            <p className="py-8 text-center text-xs text-ink-400">No exports yet.</p>
          ) : (
            <div className="scrollbar-thin max-h-[460px] space-y-2 overflow-y-auto">
              {exports.map((e) => (
                <div key={e.id} className="rounded-lg border border-border bg-base-elevated p-3">
                  <div className="flex items-center justify-between">
                    <p className="truncate text-xs font-medium text-ink-100">{e.assetName}</p>
                    <span className="chip !py-0.5">{e.format}</span>
                  </div>
                  <div className="mt-1.5 flex items-center gap-3 text-2xs text-ink-400">
                    <span className="flex items-center gap-1"><HardDrive className="h-3 w-3" /> {e.fileSizeMb}MB</span>
                    <span className="flex items-center gap-1"><Settings2 className="h-3 w-3" /> {formatNumber(e.polygons)}</span>
                    <span className="flex items-center gap-1"><Clock className="h-3 w-3" /> {formatDate(e.createdAt)}</span>
                  </div>
                  <div className="mt-2 flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <Check className="h-3 w-3 text-success-500" />
                      <span className="text-2xs text-success-500">Ready</span>
                    </div>
                    <button
                      onClick={() => handleDownloadHistorical(e)}
                      className="btn-ghost !py-1 !px-2 text-2xs flex items-center gap-1 text-violet-400 hover:text-violet-300"
                    >
                      <Download className="h-3 w-3" /> Download
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
