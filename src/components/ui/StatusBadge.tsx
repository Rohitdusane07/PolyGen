import { CheckCircle2, Loader2, AlertCircle, FileEdit } from 'lucide-react';
import type { AssetStatus, IconType } from '@/types';

const MAP: Record<AssetStatus, { label: string; cls: string; Icon: IconType }> = {
  completed: { label: 'Completed', cls: 'text-success-500 bg-success-500/10 border-success-500/20', Icon: CheckCircle2 },
  processing: { label: 'Processing', cls: 'text-warning-500 bg-warning-500/10 border-warning-500/20', Icon: Loader2 },
  failed: { label: 'Failed', cls: 'text-error-500 bg-error-500/10 border-error-500/20', Icon: AlertCircle },
  draft: { label: 'Draft', cls: 'text-ink-300 bg-base-elevated border-border', Icon: FileEdit },
};

export default function StatusBadge({ status, small }: { status: AssetStatus; small?: boolean }) {
  const { label, cls, Icon } = MAP[status];
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-2xs font-medium ${cls} ${small ? '' : ''}`}>
      <Icon className={`h-3 w-3 ${status === 'processing' ? 'animate-spin' : ''}`} />
      {label}
    </span>
  );
}
