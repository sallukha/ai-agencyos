import { CheckCircle2, Clock, PauseCircle, AlertCircle, Loader2 } from 'lucide-react';
import { cn } from '../../utils/helpers';

export type StatusVariant =
  | 'active'
  | 'paused'
  | 'onboarding'
  | 'uploaded'
  | 'indexed'
  | 'processing'
  | 'failed'
  | 'pending'
  | 'approved'
  | 'changes_requested'
  | 'rejected'
  | 'cancelled'
  | 'connected'
  | 'disconnected';

interface StatusBadgeProps {
  status: StatusVariant;
  className?: string;
}

const STATUS_MAP: Record<
  StatusVariant,
  { label: string; textClass: string; icon: React.ComponentType<{ className?: string }> }
> = {
  active: { label: 'Active', textClass: 'text-emerald-700 dark:text-emerald-300', icon: CheckCircle2 },
  uploaded: { label: 'Uploaded', textClass: 'text-muted', icon: Clock },
  indexed: { label: 'Indexed', textClass: 'text-emerald-700 dark:text-emerald-300', icon: CheckCircle2 },
  approved: { label: 'Approved', textClass: 'text-emerald-700 dark:text-emerald-300', icon: CheckCircle2 },
  connected: { label: 'Connected', textClass: 'text-emerald-700 dark:text-emerald-300', icon: CheckCircle2 },
  paused: { label: 'Paused', textClass: 'text-muted', icon: PauseCircle },
  disconnected: { label: 'Not Connected', textClass: 'text-muted', icon: PauseCircle },
  onboarding: { label: 'Onboarding', textClass: 'text-brand', icon: Clock },
  pending: { label: 'Pending Review', textClass: 'text-amber-700 dark:text-amber-300', icon: Clock },
  processing: { label: 'Processing', textClass: 'text-brand', icon: Loader2 },
  changes_requested: { label: 'Changes Requested', textClass: 'text-red-600 dark:text-red-400', icon: AlertCircle },
  failed: { label: 'Failed', textClass: 'text-red-600 dark:text-red-400', icon: AlertCircle },
  rejected: { label: 'Rejected', textClass: 'text-red-600 dark:text-red-400', icon: AlertCircle },
  cancelled: { label: 'Cancelled', textClass: 'text-muted', icon: PauseCircle },
};

export function StatusBadge({ status, className }: StatusBadgeProps) {
  const config = STATUS_MAP[status];
  const Icon = config.icon;
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap shrink-0',
        config.textClass,
        className
      )}
    >
      <Icon className={cn('h-3.5 w-3.5 shrink-0', status === 'processing' && 'animate-spin')} />
      <span>{config.label}</span>
    </span>
  );
}
