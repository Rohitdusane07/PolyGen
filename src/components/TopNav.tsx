import { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { Search, Bell, Sun, Moon, Plus } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { formatDate } from '@/lib/storage';

const WORKSPACE_LABELS: Record<string, string> = {
  '/': 'Dashboard',
  '/generate': 'Generation Workspace',
  '/my-assets': 'My Assets',
  '/gallery': 'Asset Gallery',
  '/optimize': 'Optimization Studio',
  '/export': 'Export Center',
  '/settings': 'Settings',
};

export default function TopNav() {
  const { settings, updateSettings, assets, user } = useApp();
  const navigate = useNavigate();
  const location = useLocation();
  const [query, setQuery] = useState('');
  const [notifOpen, setNotifOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [results, setResults] = useState<typeof assets>([]);
  const searchRef = useRef<HTMLInputElement>(null);

  const isLight = settings.theme === 'light';
  const workspace = WORKSPACE_LABELS[location.pathname] ?? 'Workspace';

  useEffect(() => {
    if (!query.trim()) { setResults([]); return; }
    const q = query.toLowerCase();
    setResults(assets.filter((a) => a.name.toLowerCase().includes(q) || a.prompt.toLowerCase().includes(q)).slice(0, 5));
  }, [query, assets]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') { e.preventDefault(); setSearchOpen(true); searchRef.current?.focus(); }
      if (e.key === 'Escape') setSearchOpen(false);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  const recentNotifs = assets.slice(0, 3);

  return (
    <header className="studio-topbar sticky top-0 z-20 flex h-14 items-center gap-3 border-b px-4 backdrop-blur-xl transition-colors">
      <div className="flex items-center gap-2">
        <span className={`text-sm font-bold ${isLight ? 'text-slate-900' : 'text-white'}`}>{workspace}</span>
        <span className={`hidden text-2xs sm:inline ${isLight ? 'text-slate-400' : 'text-indigo-400/60'}`}>/ PolyGen AI</span>
      </div>

      <div className="relative ml-auto hidden flex-1 max-w-sm md:block">
        <div className="relative">
          <Search className={`pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 ${isLight ? 'text-slate-400' : 'text-indigo-400/50'}`} />
          <input
            ref={searchRef}
            value={query}
            onChange={(e) => { setQuery(e.target.value); setSearchOpen(true); }}
            onFocus={() => setSearchOpen(true)}
            onBlur={() => setTimeout(() => setSearchOpen(false), 150)}
            placeholder="Search assets, prompts…"
            className={`w-full rounded-xl border py-2 pl-9 pr-16 text-sm backdrop-blur transition focus:outline-none focus:ring-2 focus:ring-violet-500/25 ${
              isLight
                ? 'border-slate-200 bg-slate-100/80 text-slate-900 placeholder:text-slate-400 focus:border-violet-400 focus:bg-white'
                : 'border-[#1e2030] bg-white/5 text-white placeholder:text-indigo-400/40 focus:border-violet-500/60'
            }`}
          />
          <kbd className={`absolute right-2.5 top-1/2 -translate-y-1/2 rounded border px-1.5 py-0.5 text-2xs font-mono ${
            isLight
              ? 'border-slate-200 bg-white text-slate-500 shadow-sm'
              : 'border-[#2a2d40] bg-black/20 text-indigo-400/50'
          }`}>
            Ctrl K
          </kbd>
        </div>
        {searchOpen && results.length > 0 && (
          <div className={`absolute mt-1.5 w-full overflow-hidden rounded-xl border shadow-xl ${
            isLight ? 'border-slate-200 bg-white' : 'border-[#1e2030] bg-[#0d0b1e]'
          }`}>
            {results.map((a) => (
              <Link
                key={a.id}
                to="/my-assets"
                className={`flex items-center gap-3 px-3 py-2 transition ${isLight ? 'hover:bg-slate-50' : 'hover:bg-white/5'}`}
              >
                <div className="h-7 w-7 rounded-md shadow-inner" style={{ backgroundColor: a.color || '#8B5CF6' }} />
                <div className="min-w-0 flex-1">
                  <p className={`truncate text-xs font-medium ${isLight ? 'text-slate-900' : 'text-white'}`}>{a.name}</p>
                  <p className={`truncate text-2xs ${isLight ? 'text-slate-500' : 'text-indigo-400/60'}`}>{a.prompt}</p>
                </div>
                <span className={`text-2xs ${isLight ? 'text-slate-400' : 'text-indigo-400/50'}`}>{formatDate(a.createdAt)}</span>
              </Link>
            ))}
          </div>
        )}
      </div>

      <div className="ml-auto flex items-center gap-1.5 md:ml-0">
        <button
          onClick={() => updateSettings({ theme: settings.theme === 'dark' ? 'light' : 'dark' })}
          className={`flex h-9 w-9 items-center justify-center rounded-xl border border-transparent transition ${
            isLight
              ? 'text-slate-600 hover:border-slate-200 hover:bg-slate-100 hover:text-violet-600'
              : 'text-indigo-300/70 hover:bg-white/5 hover:text-white'
          }`}
          title={isLight ? 'Switch to dark mode' : 'Switch to light mode'}
        >
          {settings.theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>

        <div className="relative">
          <button
            onClick={() => setNotifOpen((n) => !n)}
            className={`relative flex h-9 w-9 items-center justify-center rounded-xl border border-transparent transition ${
              isLight
                ? 'text-slate-600 hover:border-slate-200 hover:bg-slate-100 hover:text-violet-600'
                : 'text-indigo-300/70 hover:bg-white/5 hover:text-white'
            }`}
            title="Notifications"
          >
            <Bell className="h-4 w-4" />
            {recentNotifs.length > 0 && (
              <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-violet-500 ring-2 ring-white/20" />
            )}
          </button>
          {notifOpen && (
            <>
              <div className="fixed inset-0 z-10" onClick={() => setNotifOpen(false)} />
              <div className={`absolute right-0 top-11 z-20 w-72 overflow-hidden rounded-xl border p-2 shadow-xl ${
                isLight ? 'border-slate-200 bg-white' : 'border-[#1e2030] bg-[#0d0b1e]'
              }`}>
                <p className={`px-2 py-1.5 text-2xs font-medium uppercase tracking-widest ${isLight ? 'text-slate-400' : 'text-indigo-400/50'}`}>Recent Activity</p>
                {recentNotifs.length === 0 ? (
                  <p className={`px-2 py-3 text-xs ${isLight ? 'text-slate-400' : 'text-indigo-400/40'}`}>No recent activity</p>
                ) : (
                  recentNotifs.map((a) => (
                    <div key={a.id} className={`flex items-start gap-2 rounded-lg px-2 py-2 ${isLight ? 'hover:bg-slate-50' : 'hover:bg-white/5'}`}>
                      <div className="mt-1 h-2 w-2 shrink-0 rounded-full bg-violet-500" />
                      <div className="min-w-0">
                        <p className={`truncate text-xs ${isLight ? 'text-slate-800' : 'text-white'}`}><span className="font-medium">{a.name}</span> generated</p>
                        <p className={`text-2xs ${isLight ? 'text-slate-400' : 'text-indigo-400/50'}`}>{formatDate(a.createdAt)}</p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </>
          )}
        </div>

        <button
          onClick={() => navigate('/generate')}
          className="ml-1 hidden items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-glow transition hover:from-violet-500 hover:to-indigo-500 sm:inline-flex"
        >
          <Plus className="h-4 w-4" /> New Generation
        </button>
        <button
          onClick={() => navigate('/generate')}
          className="ml-1 flex h-9 w-9 items-center justify-center rounded-xl bg-violet-600 text-white shadow-glow transition hover:bg-violet-500 sm:hidden"
        >
          <Plus className="h-4 w-4" />
        </button>

        <button
          onClick={() => navigate('/settings')}
          className="ml-1 flex h-9 w-9 items-center justify-center rounded-full text-xs font-bold text-white shadow-sm ring-2 ring-violet-500/30 transition hover:ring-violet-400"
          style={{ backgroundColor: user.avatarColor || '#7C3AED' }}
          title={`${user.name} — Settings`}
        >
          {user.name.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase() || 'U'}
        </button>
      </div>
    </header>
  );
}
