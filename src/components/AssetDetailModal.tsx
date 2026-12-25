import { Suspense, lazy } from 'react';
import { Download, Heart, Wand2, Copy, X, Box, Layers, Image as ImageIcon, Cpu, Hash, SlidersHorizontal, Share2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { Asset, IconType } from '@/types';
import { formatDate, formatNumber } from '@/lib/storage';
import { useApp } from '@/context/AppContext';
import { getAssetDownloadUrl } from '@/services/api';
import Modal from './ui/Modal';
import StatusBadge from './ui/StatusBadge';

const Viewer3D = lazy(() => import('@/three/Viewer3D'));

const ROWS: { icon: IconType; label: string; render: (a: Asset) => string }[] = [
  { icon: Box, label: 'Polygons', render: (a) => `${formatNumber(a.polygons)} tris` },
  { icon: Layers, label: 'Vertices', render: (a) => formatNumber(a.vertices) },
  { icon: ImageIcon, label: 'Textures', render: (a) => `${a.textures} · ${a.textureResolution}px` },
  { icon: Cpu, label: 'Quality', render: (a) => a.quality },
  { icon: Hash, label: 'Style', render: (a) => a.style },
];

export default function AssetDetailModal({ asset, onClose }: { asset: Asset | null; onClose: () => void }) {
  const { toggleFavorite, toast } = useApp();

  if (!asset) return null;

  const download = () => {
    const url = getAssetDownloadUrl(asset.id);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${asset.name.replace(/\s+/g, '_')}.${asset.format.toLowerCase()}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    toast({ variant: 'success', title: 'Download started', message: `${asset.name} (${asset.format})` });
  };

  return (
    <Modal open={!!asset} onClose={onClose} title="Asset details" size="xl"
      footer={
        <div className="flex flex-wrap items-center justify-end gap-2 w-full">
          <button onClick={() => toggleFavorite(asset.id)} className="btn-secondary">
            <Heart className={`h-4 w-4 ${asset.favorite ? 'fill-current text-error-500' : ''}`} /> {asset.favorite ? 'Favorited' : 'Favorite'}
          </button>
          <Link to="/generate" state={{ prompt: asset.prompt }} onClick={onClose} className="btn-secondary">
            <Wand2 className="h-4 w-4" /> Remix
          </Link>
          <Link to="/optimize" state={{ assetId: asset.id }} onClick={onClose} className="btn-secondary">
            <SlidersHorizontal className="h-4 w-4" /> Optimize
          </Link>
          <Link to="/export" state={{ assetId: asset.id }} onClick={onClose} className="btn-secondary">
            <Share2 className="h-4 w-4" /> Export
          </Link>
          <button onClick={download} className="btn-primary">
            <Download className="h-4 w-4" /> Download
          </button>
        </div>
      }
    >
      <div className="grid gap-5 md:grid-cols-2">
        <div>
          <Suspense fallback={<div className="aspect-square w-full animate-pulse-soft rounded-lg bg-base-elevated" />}>
            <Viewer3D kind={asset.geometry} modelUrl={asset.modelUrl} color={asset.color} className="aspect-square w-full" />
          </Suspense>
        </div>
        <div className="flex flex-col gap-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-ink-50">{asset.name}</h2>
              <div className="mt-1.5 flex items-center gap-2">
                <StatusBadge status={asset.status} />
                <span className="chip">{asset.format}</span>
                <span className="chip">{asset.category}</span>
              </div>
            </div>
          </div>

          <div className="rounded-lg border border-border bg-base-elevated p-3">
            <p className="mb-1 text-2xs uppercase tracking-wide text-ink-400">Prompt</p>
            <p className="text-sm text-ink-100">{asset.prompt}</p>
            {asset.negativePrompt && (
              <p className="mt-2 text-xs text-ink-400"><span className="text-ink-500">Negative: </span>{asset.negativePrompt}</p>
            )}
            <button onClick={() => { navigator.clipboard?.writeText(asset.prompt); toast({ variant: 'info', title: 'Prompt copied' }); }}
              className="mt-2 inline-flex items-center gap-1 text-2xs text-violet-400 hover:text-violet-300">
              <Copy className="h-3 w-3" /> Copy prompt
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {ROWS.map(({ icon: Icon, label, render }) => (
              <div key={label} className="flex items-center gap-2.5 rounded-lg border border-border bg-base-elevated px-3 py-2.5">
                <Icon className="h-4 w-4 text-ink-400" />
                <div>
                  <p className="text-2xs uppercase tracking-wide text-ink-400">{label}</p>
                  <p className="text-sm font-medium text-ink-100">{render(asset)}</p>
                </div>
              </div>
            ))}
            <div className="flex items-center gap-2.5 rounded-lg border border-border bg-base-elevated px-3 py-2.5">
              <Box className="h-4 w-4 text-ink-400" />
              <div>
                <p className="text-2xs uppercase tracking-wide text-ink-400">File size</p>
                <p className="text-sm font-medium text-ink-100">{asset.fileSizeMb} MB</p>
              </div>
            </div>
            <div className="flex items-center gap-2.5 rounded-lg border border-border bg-base-elevated px-3 py-2.5">
              <X className="h-4 w-4 text-ink-400" />
              <div>
                <p className="text-2xs uppercase tracking-wide text-ink-400">Created</p>
                <p className="text-sm font-medium text-ink-100">{formatDate(asset.createdAt)}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Modal>
  );
}
