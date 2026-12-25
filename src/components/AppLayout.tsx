import { useState, useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import Sidebar from './Sidebar';
import TopNav from './TopNav';
import ToastContainer from './ui/ToastContainer';
import { useApp } from '@/context/AppContext';

export default function AppLayout() {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const { settings } = useApp();

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  return (
    <div className="flex h-screen overflow-hidden">
      <div className="hidden md:block">
        <Sidebar collapsed={collapsed} onToggle={() => setCollapsed((c) => !c)} />
      </div>

      {/* Mobile sidebar */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 z-40 bg-black/60 md:hidden" onClick={() => setMobileOpen(false)} />
            <motion.div initial={{ x: -240 }} animate={{ x: 0 }} exit={{ x: -240 }} transition={{ type: 'tween', duration: 0.2 }}
              className="fixed left-0 top-0 z-50 h-full md:hidden">
              <Sidebar collapsed={false} onToggle={() => setMobileOpen(false)} />
            </motion.div>
          </>
        )}
      </AnimatePresence>

      <div className="flex min-w-0 flex-1 flex-col">
        <TopNav />
        <main
          key={location.pathname}
          className={`scrollbar-thin flex-1 overflow-y-auto p-4 md:p-6 ${settings.reduceMotion ? '' : 'animate-fade-in'}`}
        >
          <Outlet />
        </main>
      </div>

      <ToastContainer />

      {/* Mobile menu trigger */}
      <button
        onClick={() => setMobileOpen(true)}
        className="fixed bottom-5 left-5 z-30 flex h-11 w-11 items-center justify-center rounded-full bg-violet-600 text-white shadow-glow md:hidden"
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 12h18M3 6h18M3 18h18"/></svg>
      </button>
    </div>
  );
}
