import { useState, Suspense, lazy } from 'react';
import { Heart, Download, MoreVertical, Eye, Trash2, Copy, Wand2, SlidersHorizontal } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { Asset } from '@/types';
import { formatDate } from '@/lib/storage';
import { useApp } from '@/context/AppContext';
import { getAssetDownloadUrl } from '@/services/api';
import StatusBadge from './ui/StatusBadge';

const Thumbnail3D = lazy(() => import('@/three/Thumbnail3D'));

function inferKind(name: string, category: string): import('@/types').GeometryKind {
  const n = name.toLowerCase();
  if (n.includes('robot') || n.includes('android') || n.includes('mech') || n.includes('cyber')) return 'robot';
  if (n.includes('dragon') || n.includes('drake') || n.includes('wyrm')) return 'dragon';
  if (n.includes('sword') || n.includes('blade') || n.includes('saber') || category === 'weapon') return 'sword';
  if (n.includes('castle') || n.includes('keep') || n.includes('fortress') || n.includes('tower')) return 'castle';
  if (n.includes('chest') || n.includes('coffer') || n.includes('vault') || n.includes('crate')) return 'chest';
  if (n.includes('drone') || n.includes('ship') || n.includes('flyer')) return 'drone';
  if (n.includes('tree') || n.includes('oak') || n.includes('pine') || n.includes('wood') || n.includes('forest')) return 'tree';
  if (n.includes('shield') || n.includes('aegis') || n.includes('bulwark')) return 'shield';
  if (n.includes('character') || n.includes('hero') || category === 'character') return 'character';
  if (n.includes('crystal') || n.includes('gem') || n.includes('shard') || n.includes('mana')) return 'crystal';
  if (n.includes('rock') || n.includes('boulder')) return 'rock';
  if (n.includes('helm') || n.includes('helmet')) return 'helm';
  if (n.includes('potion') || n.includes('flask')) return 'potion';
  if (n.includes('chair') || n.includes('seat') || n.includes('stool')) return 'chair';
  if (n.includes('table') || n.includes('desk')) return 'table';
  if (n.includes('car') || n.includes('vehicle') || category === 'vehicle') return 'vehicle';
  if (n.includes('shoe') || n.includes('sneaker') || n.includes('boot')) return 'shoe';
  return 'crystal';
}

export default function AssetCard({ asset, onOpen }: { asset: Asset; onOpen: (a: Asset) => void }) {
  const { toggleFavorite, deleteAsset, toast } = useApp();
  const [menu, setMenu] = useState(false);
  const kind = (asset.geometry && asset.geometry !== 'generic') ? asset.geometry : inferKind(asset.name, asset.category);

  const handleDownload = () => {
    const url = getAssetDownloadUrl(asset.id);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${asset.name.replace(/\s+/g, '_')}.${asset.format.toLowerCase()}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    toast({ variant: 'success', title: 'Download started', message: `${asset.name} (${asset.format})` });
    setMenu(false);
  };

  return (
    <div className="group relative flex flex-col overflow-hidden rounded-xl border border-border bg-base-surface transition-all duration-200 hover:border-border-strong hover:shadow-surface">
      <div className="relative aspect-[4/3] w-full bg-[#0c0e14]" style={{ backgroundColor: '#0c0e14' }}>
        <Suspense fallback={<div className="h-full w-full bg-[#0c0e14]" />}>
          <Thumbnail3D kind={kind} modelUrl={asset.modelUrl} color={asset.color} className="h-full w-full" />
        </Suspense>
        <div className="absolute left-2 top-2">
          <StatusBadge status={asset.status} />
        </div>
        <button
          onClick={() => toggleFavorite(asset.id)}
          className={`absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full backdrop-blur transition ${
            asset.favorite ? 'bg-error-500/20 text-error-500' : 'bg-black/30 text-ink-300 hover:text-ink-100'
          }`}
        >
          <Heart className={`h-3.5 w-3.5 ${asset.favorite ? 'fill-current' : ''}`} />
        </button>
        <div className="absolute inset-x-0 bottom-0 flex translate-y-full items-center justify-center gap-2 bg-gradient-to-t from-black/80 to-transparent p-3 transition-transform duration-200 group-hover:translate-y-0">
          <button onClick={() => onOpen(asset)} className="btn-secondary !py-1.5 !text-2xs">
            <Eye className="h-3.5 w-3.5" /> View
          </button>
          <button onClick={handleDownload} className="btn-secondary !py-1.5 !text-2xs">
            <Download className="h-3.5 w-3.5" /> Download
          </button>
        </div>
      </div>

      <div className="flex flex-1 flex-col p-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-ink-100">{asset.name}</p>
            <p className="mt-0.5 text-2xs text-ink-400">{formatDate(asset.createdAt)} · {asset.format}</p>
          </div>
          <div className="relative">
            <button onClick={() => setMenu((m) => !m)} className="btn-ghost h-7 w-7 p-0">
              <MoreVertical className="h-4 w-4" />
            </button>
            {menu && (
              <>
                <div className="fixed inset-0 z-10" onClick={() => setMenu(false)} />
                <div className="absolute right-0 top-8 z-20 w-40 rounded-lg border border-border bg-base-elevated p-1 shadow-surface">
                  <button onClick={() => { onOpen(asset); setMenu(false); }} className="flex w-full items-center gap-2 rounded px-2 py-1.5 text-xs text-ink-200 hover:bg-base-hover">
                    <Eye className="h-3.5 w-3.5" /> View details
                  </button>
                  <Link to="/generate" state={{ prompt: asset.prompt }} onClick={() => setMenu(false)} className="flex w-full items-center gap-2 rounded px-2 py-1.5 text-xs text-ink-200 hover:bg-base-hover">
                    <Wand2 className="h-3.5 w-3.5" /> Remix prompt
                  </Link>
                  <Link to="/optimize" state={{ assetId: asset.id }} onClick={() => setMenu(false)} className="flex w-full items-center gap-2 rounded px-2 py-1.5 text-xs text-ink-200 hover:bg-base-hover">
                    <SlidersHorizontal className="h-3.5 w-3.5" /> Optimize mesh
                  </Link>
                  <button onClick={handleDownload} className="flex w-full items-center gap-2 rounded px-2 py-1.5 text-xs text-ink-200 hover:bg-base-hover">
                    <Download className="h-3.5 w-3.5" /> Download
                  </button>
                  <button onClick={() => { navigator.clipboard?.writeText(asset.prompt); toast({ variant: 'info', title: 'Prompt copied' }); setMenu(false); }} className="flex w-full items-center gap-2 rounded px-2 py-1.5 text-xs text-ink-200 hover:bg-base-hover">
                    <Copy className="h-3.5 w-3.5" /> Copy prompt
                  </button>
                  <div className="my-1 h-px bg-border" />
                  <button onClick={() => { deleteAsset(asset.id); toast({ variant: 'warning', title: 'Asset deleted', message: asset.name }); setMenu(false); }} className="flex w-full items-center gap-2 rounded px-2 py-1.5 text-xs text-error-500 hover:bg-error-500/10">
                    <Trash2 className="h-3.5 w-3.5" /> Delete
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
