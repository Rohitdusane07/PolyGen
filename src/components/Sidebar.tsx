import { NavLink, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard, Wand2, FolderOpen, GalleryHorizontalEnd, SlidersHorizontal,
  Download, Settings, ChevronLeft, ChevronRight, Boxes,
} from 'lucide-react';
import { useApp } from '@/context/AppContext';

const NAV = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/generate', label: 'Generate 3D', icon: Wand2 },
  { to: '/my-assets', label: 'My Assets', icon: FolderOpen },
  { to: '/gallery', label: 'Asset Gallery', icon: GalleryHorizontalEnd },
  { to: '/optimize', label: 'Optimization Studio', icon: SlidersHorizontal },
  { to: '/export', label: 'Export Center', icon: Download },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export default function Sidebar({ collapsed, onToggle }: { collapsed: boolean; onToggle: () => void }) {
  const { assets, user, settings } = useApp();
  const navigate = useNavigate();
  const totalAssets = assets.length;
  const isLight = settings.theme === 'light';

  return (
    <aside
      className={`studio-sidebar relative z-30 flex shrink-0 flex-col border-r transition-all duration-200 ${
        collapsed ? 'w-[68px]' : 'w-[224px]'
      }`}
    >
      {/* Logo */}
      <div className={`flex h-14 items-center gap-2.5 border-b px-4 ${isLight ? 'border-slate-200/80' : 'border-[#1e2030]'}`}>
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-violet-500 to-indigo-600 shadow-glow">
          <Boxes className="h-4 w-4 text-white" strokeWidth={2.5} />
        </div>
        <AnimatePresence>
          {!collapsed && (
            <motion.div
              initial={{ opacity: 0, width: 0 }}
              animate={{ opacity: 1, width: 'auto' }}
              exit={{ opacity: 0, width: 0 }}
              className="overflow-hidden whitespace-nowrap"
            >
              <p className={`text-sm font-bold tracking-tight ${isLight ? 'text-slate-900' : 'text-white'}`}>
                PolyGen<span className={isLight ? 'text-violet-600' : 'text-violet-400'}> AI</span>
              </p>
              <p className={`-mt-0.5 text-2xs ${isLight ? 'text-slate-500' : 'text-indigo-400/70'}`}>Text-to-3D Studio</p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Nav */}
      <nav className="flex-1 space-y-1 overflow-y-auto p-2.5 pt-3">
        {NAV.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            title={collapsed ? label : undefined}
            className={({ isActive }) =>
              `group flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-150 ${
                isActive
                  ? isLight
                    ? 'bg-gradient-to-r from-violet-600/12 to-indigo-500/8 text-violet-700 border border-violet-200/90 shadow-sm'
                    : 'bg-violet-600/20 text-violet-200 shadow-sm border border-violet-500/20'
                  : isLight
                    ? 'text-slate-600 hover:bg-slate-100/90 hover:text-slate-900 border border-transparent'
                    : 'text-indigo-300/70 hover:bg-white/5 hover:text-white border border-transparent'
              } ${collapsed ? 'justify-center' : ''}`
            }
          >
            {({ isActive }) => (
              <>
                <Icon
                  className={`h-4 w-4 shrink-0 transition-transform group-hover:scale-110 ${
                    isActive
                      ? isLight ? 'text-violet-600' : 'text-violet-300'
                      : isLight ? 'text-slate-400 group-hover:text-violet-500' : 'text-indigo-400/60'
                  }`}
                />
                <AnimatePresence>
                  {!collapsed && (
                    <motion.span
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="whitespace-nowrap"
                    >
                      {label}
                    </motion.span>
                  )}
                </AnimatePresence>
              </>
            )}
          </NavLink>
        ))}
      </nav>

      {/* User card */}
      <div className={`border-t p-2.5 ${isLight ? 'border-slate-200/80' : 'border-[#1e2030]'}`}>
        <button
          onClick={() => navigate('/settings')}
          className={`flex w-full items-center gap-2.5 rounded-xl p-2 text-left transition ${
            isLight ? 'hover:bg-slate-100/90' : 'hover:bg-white/5'
          } ${collapsed ? 'justify-center' : ''}`}
          title={collapsed ? `${user.name} — Settings` : undefined}
        >
          <div
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white shadow-sm ring-2 ring-violet-500/20"
            style={{ backgroundColor: user.avatarColor || '#7C3AED' }}
          >
            {user.name.charAt(0).toUpperCase()}
          </div>
          <AnimatePresence>
            {!collapsed && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="min-w-0 flex-1"
              >
                <p className={`truncate text-xs font-semibold ${isLight ? 'text-slate-900' : 'text-white'}`}>{user.name}</p>
                <p className={`truncate text-2xs ${isLight ? 'text-slate-500' : 'text-indigo-400/70'}`}>
                  {user.role}
                </p>
              </motion.div>
            )}
          </AnimatePresence>
          <AnimatePresence>
            {!collapsed && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className={`shrink-0 rounded-md border px-1.5 py-0.5 text-2xs font-medium ${
                  isLight
                    ? 'border-violet-200 bg-violet-50 text-violet-700'
                    : 'border-indigo-400/30 text-indigo-300'
                }`}
              >
                {totalAssets}
              </motion.div>
            )}
          </AnimatePresence>
        </button>
      </div>

      {/* Collapse toggle */}
      <button
        onClick={onToggle}
        className={`absolute -right-3 top-16 z-40 flex h-6 w-6 items-center justify-center rounded-full border shadow-md transition ${
          isLight
            ? 'border-slate-200 bg-white text-slate-500 hover:border-violet-300 hover:text-violet-600'
            : 'border-[#2a2d40] bg-[#111428] text-indigo-300 hover:text-white'
        }`}
        aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
      >
        {collapsed ? <ChevronRight className="h-3.5 w-3.5" /> : <ChevronLeft className="h-3.5 w-3.5" />}
      </button>
    </aside>
  );
}
