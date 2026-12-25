import { useMemo, useState, Suspense, lazy } from 'react';
import { Search, GalleryHorizontalEnd, Check, Download, X, SlidersHorizontal, Heart } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { CATEGORIES } from '@/types';
import { formatNumber, formatDate } from '@/lib/storage';
import { EmptyState } from '@/components/ui/Feedback';
import StatusBadge from '@/components/ui/StatusBadge';
import AssetDetailModal from '@/components/AssetDetailModal';
import type { Asset } from '@/types';
import { bulkDownloadAssetsApi } from '@/services/api';

const Thumbnail3D = lazy(() => import('@/three/Thumbnail3D'));

const SORTS = ['Newest', 'Popular', 'A–Z', 'Polygons'] as const;

export default function GalleryPage() {
  const { assets, toast, toggleFavorite } = useApp();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('all');
  const [sort, setSort] = useState<(typeof SORTS)[number]>('Newest');
  const [selectMode, setSelectMode] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [modalAsset, setModalAsset] = useState<Asset | null>(null);

  const filtered = useMemo(() => {
    let list = [...assets];
    if (query.trim()) {
      const q = query.toLowerCase();
      list = list.filter((a) => a.name.toLowerCase().includes(q) || a.prompt.toLowerCase().includes(q));
    }
    if (category !== 'all') list = list.filter((a) => a.category === category);
    if (sort === 'Newest') list.sort((a, b) => b.createdAt - a.createdAt);
    if (sort === 'A–Z') list.sort((a, b) => a.name.localeCompare(b.name));
    if (sort === 'Polygons') list.sort((a, b) => b.polygons - a.polygons);
    if (sort === 'Popular') list.sort((a, b) => Number(b.favorite) - Number(a.favorite));
    return list;
  }, [assets, query, category, sort]);

  const toggle = (id: string) => {
    setSelected((prev) => {
      const n = new Set(prev);
      if (n.has(id)) n.delete(id); else n.add(id);
      return n;
    });
  };

  const bulkDownload = async () => {
    if (selected.size === 0) return;
    try {
      toast({ variant: 'info', title: `Preparing archive for ${selected.size} models…` });
      await bulkDownloadAssetsApi(Array.from(selected));
      toast({ variant: 'success', title: `Downloaded ${selected.size} assets`, message: 'Saved as ZIP archive bundle' });
      setSelectMode(false);
      setSelected(new Set());
    } catch (err: unknown) {
      toast({ variant: 'error', title: 'Bulk download failed', message: err instanceof Error ? err.message : 'Could not package archive.' });
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-5">
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-xl font-bold text-ink-50">Asset Gallery</h1>
          <p className="text-xs text-ink-400">Browse the community and personal library</p>
        </div>
        <button onClick={() => { setSelectMode((s) => !s); setSelected(new Set()); }}
          className={`btn-secondary ${selectMode ? '!border-violet-500/50 !text-violet-300' : ''}`}>
          <SlidersHorizontal className="h-4 w-4" /> {selectMode ? 'Exit selection' : 'Select'}
        </button>
      </div>

      {/* Filters */}
      <div className="panel flex flex-col gap-3 p-3 lg:flex-row lg:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search gallery…" className="input pl-9" />
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <button onClick={() => setCategory('all')} className={`chip ${category === 'all' ? '!border-violet-500/50 !text-violet-300' : ''}`}>All</button>
          {CATEGORIES.map((c) => (
            <button key={c.id} onClick={() => setCategory(c.id)} className={`chip ${category === c.id ? '!border-violet-500/50 !text-violet-300' : ''}`}>{c.label}</button>
          ))}
          <select value={sort} onChange={(e) => setSort(e.target.value as (typeof SORTS)[number])} className="input !w-auto !py-1.5">
            {SORTS.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      </div>

      {/* Bulk bar */}
      {selectMode && (
        <div className="panel flex items-center justify-between p-3">
          <span className="text-sm text-ink-200">{selected.size} selected</span>
          <div className="flex gap-2">
            <button onClick={() => setSelected(new Set())} className="btn-ghost !py-1.5"><X className="h-3.5 w-3.5" /> Clear</button>
            <button onClick={bulkDownload} disabled={selected.size === 0} className="btn-primary !py-1.5">
              <Download className="h-3.5 w-3.5" /> Download ZIP bundle
            </button>
          </div>
        </div>
      )}

      {/* Grid */}
      {filtered.length === 0 ? (
        <EmptyState icon={GalleryHorizontalEnd} title="No gallery assets" message="Try searching for something else." />
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {filtered.map((a) => {
            const isSel = selected.has(a.id);
            return (
              <div
                key={a.id}
                onClick={() => {
                  if (selectMode) toggle(a.id);
                  else setModalAsset(a);
                }}
                className={`group relative cursor-pointer overflow-hidden rounded-xl border bg-base-surface transition ${
                  isSel ? 'border-violet-500 ring-2 ring-violet-500/30' : 'border-border hover:border-border-strong hover:shadow-surface'
                }`}
              >
                <div className="relative aspect-square w-full bg-[#0c0e14]" style={{ backgroundColor: '#0c0e14' }}>
                  <Suspense fallback={<div className="h-full w-full bg-[#0c0e14]" />}>
                    <Thumbnail3D kind={a.geometry && a.geometry !== 'generic' ? a.geometry : a.name} modelUrl={a.modelUrl} color={a.color} className="h-full w-full" />
                  </Suspense>
                  <div className="absolute left-2 top-2">
                    <StatusBadge status={a.status} />
                  </div>
                  {selectMode ? (
                    <div className={`absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded-full border ${isSel ? 'border-violet-500 bg-violet-600 text-white' : 'border-border bg-black/50 text-transparent'}`}>
                      <Check className="h-3.5 w-3.5" />
                    </div>
                  ) : (
                    <button
                      onClick={(e) => { e.stopPropagation(); toggleFavorite(a.id); }}
                      className={`absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full backdrop-blur transition ${
                        a.favorite ? 'bg-error-500/20 text-error-500' : 'bg-black/30 text-ink-300 hover:text-ink-100'
                      }`}
                    >
                      <Heart className={`h-3.5 w-3.5 ${a.favorite ? 'fill-current' : ''}`} />
                    </button>
                  )}
                </div>
                <div className="p-3">
                  <p className="truncate text-xs font-semibold text-ink-100">{a.name}</p>
                  <p className="truncate text-2xs text-ink-400">{a.prompt}</p>
                  <div className="mt-2 flex items-center justify-between text-2xs text-ink-400">
                    <span>{formatNumber(a.polygons)} tris</span>
                    <span>{formatDate(a.createdAt)}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <AssetDetailModal asset={modalAsset} onClose={() => setModalAsset(null)} />
    </div>
  );
}
