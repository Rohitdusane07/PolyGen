import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, AlertCircle, Info, XCircle, X } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import type { IconType } from '@/types';

const ICONS: Record<string, IconType> = {
  success: CheckCircle2,
  error: XCircle,
  info: Info,
  warning: AlertCircle,
};

const COLORS: Record<string, string> = {
  success: 'text-success-500',
  error: 'text-error-500',
  info: 'text-cyan-400',
  warning: 'text-warning-500',
};

export default function ToastContainer() {
  const { toasts, dismissToast } = useApp();
  return (
    <div className="pointer-events-none fixed bottom-5 right-5 z-[100] flex w-80 flex-col gap-2">
      <AnimatePresence>
        {toasts.map((t) => {
          const Icon = ICONS[t.variant] ?? Info;
          return (
            <motion.div
              key={t.id}
              initial={{ opacity: 0, x: 30, scale: 0.95 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: 30, scale: 0.95 }}
              transition={{ duration: 0.2 }}
              className="pointer-events-auto flex items-start gap-3 rounded-lg border border-border bg-base-elevated p-3 shadow-surface"
            >
              <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${COLORS[t.variant]}`} />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-ink-100">{t.title}</p>
                {t.message && <p className="mt-0.5 text-xs text-ink-300">{t.message}</p>}
              </div>
              <button onClick={() => dismissToast(t.id)} className="text-ink-400 hover:text-ink-100">
                <X className="h-4 w-4" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
