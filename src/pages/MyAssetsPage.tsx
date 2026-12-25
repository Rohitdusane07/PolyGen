import { useMemo, useState, useRef } from 'react';
import { Search, FolderOpen, ArrowUpDown, Heart, Upload, Loader2, RotateCcw } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { CATEGORIES, FORMATS, type Asset } from '@/types';
import AssetCard from '@/components/AssetCard';
import AssetDetailModal from '@/components/AssetDetailModal';
import { EmptyState } from '@/components/ui/Feedback';
import { uploadAsset } from '@/services/api';

type Sort = 'newest' | 'oldest' | 'name' | 'polygons';

export default function MyAssetsPage() {
  const { assets, addAsset, refreshAssets, toast } = useApp();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<string>('all');
  const [format, setFormat] = useState<string>('all');
  const [sort, setSort] = useState<Sort>('newest');
  const [favOnly, setFavOnly] = useState(false);
  const [selected, setSelected] = useState<Asset | null>(null);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const filtered = useMemo(() => {
    let list = [...assets];
    if (query.trim()) {
      const q = query.toLowerCase();
      list = list.filter((a) => a.name.toLowerCase().includes(q) || a.prompt.toLowerCase().includes(q));
    }
    if (category !== 'all') list = list.filter((a) => a.category === category);
    if (format !== 'all') list = list.filter((a) => a.format === format);
    if (favOnly) list = list.filter((a) => a.favorite);
    list.sort((a, b) => {
      if (sort === 'newest') return b.createdAt - a.createdAt;
      if (sort === 'oldest') return a.createdAt - b.createdAt;
      if (sort === 'name') return a.name.localeCompare(b.name);
      return b.polygons - a.polygons;
    });
    return list;
  }, [assets, query, category, format, sort, favOnly]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('file', file);
    formData.append('name', file.name.replace(/\.[^/.]+$/, ''));
    formData.append('category', 'prop');
    formData.append('style', 'Imported');

    setUploading(true);
    try {
      const imported = await uploadAsset(formData);
      addAsset(imported);
      toast({ variant: 'success', title: 'Asset imported', message: imported.name });
    } catch (err: unknown) {
      toast({ variant: 'error', title: 'Import failed', message: err instanceof Error ? err.message : 'Could not parse 3D file.' });
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-5">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-ink-50">My Assets</h1>
          <p className="text-xs text-ink-400">{filtered.length} of {assets.length} assets</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={async () => {
              await refreshAssets();
              toast({ variant: 'info', title: 'Library refreshed', message: 'Loaded latest 3D assets from backend.' });
            }}
            className="btn-ghost flex items-center gap-1.5"
            title="Refresh assets from server"
          >
            <RotateCcw className="h-4 w-4" /> Refresh
          </button>
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileUpload}
            accept=".glb,.gltf,.obj,.stl"
            className="hidden"
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
            className="btn-secondary flex items-center gap-2"
          >
            {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
            {uploading ? 'Importing…' : 'Import 3D Model'}
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="panel flex flex-col gap-3 p-3 md:flex-row md:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search assets…" className="input pl-9" />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button onClick={() => setFavOnly((f) => !f)} className={`btn-secondary !py-1.5 ${favOnly ? '!border-error-500/50 !text-error-500' : ''}`}>
            <Heart className={`h-3.5 w-3.5 ${favOnly ? 'fill-current' : ''}`} /> Favorites
          </button>
          <select value={category} onChange={(e) => setCategory(e.target.value)} className="input !w-auto !py-1.5">
            <option value="all">All categories</option>
            {CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
          </select>
          <select value={format} onChange={(e) => setFormat(e.target.value)} className="input !w-auto !py-1.5">
            <option value="all">All formats</option>
            {FORMATS.map((f) => <option key={f} value={f}>{f}</option>)}
          </select>
          <div className="flex items-center gap-1.5">
            <ArrowUpDown className="h-3.5 w-3.5 text-ink-400" />
            <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} className="input !w-auto !py-1.5">
              <option value="newest">Newest</option>
              <option value="oldest">Oldest</option>
              <option value="name">Name</option>
              <option value="polygons">Polygons</option>
            </select>
          </div>
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState icon={FolderOpen} title="No assets found" message="Try adjusting your filters or import/generate a new model." />
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {filtered.map((a) => <AssetCard key={a.id} asset={a} onOpen={setSelected} />)}
        </div>
      )}

      <AssetDetailModal asset={selected} onClose={() => setSelected(null)} />
    </div>
  );
}
