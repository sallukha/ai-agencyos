import React from 'react';
import { ArrowUpRight, ArrowDownRight } from 'lucide-react';
import { cn } from '../../utils/helpers';

interface StatCardProps {
  label: string;
  value: string | number;
  change: string;
  trend?: 'up' | 'down' | 'neutral';
  comparison: string;
  icon: React.ReactNode;
  onClick?: () => void;
}

export function StatCard({
  label,
  value,
  change,
  trend = 'up',
  comparison,
  icon,
  onClick,
}: StatCardProps) {
  const Wrapper = onClick ? 'button' : 'div';
  return (
    <Wrapper
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={cn(
        'w-full text-left bg-surface rounded-xl border border-line p-5 transition-colors',
        onClick && 'hover:border-line cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand'
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm font-medium text-muted">{label}</span>
        <div className="h-9 w-9 rounded-lg bg-canvas border border-line flex items-center justify-center text-brand shrink-0">
          {icon}
        </div>
      </div>

      <div className="mt-3 text-2xl sm:text-[28px] font-bold tracking-tight text-ink tabular-nums font-display">
        {value}
      </div>

      <div className="mt-2.5 flex items-center gap-2 text-xs">
        <span
          className={cn(
            'inline-flex items-center gap-0.5 font-semibold tabular-nums',
            trend === 'up' && 'text-emerald-700 dark:text-emerald-300',
            trend === 'down' && 'text-red-600 dark:text-red-400',
            trend === 'neutral' && 'text-muted'
          )}
        >
          {trend === 'up' && <ArrowUpRight className="h-3.5 w-3.5" />}
          {trend === 'down' && <ArrowDownRight className="h-3.5 w-3.5" />}
          {change}
        </span>
        <span className="text-faint" aria-hidden="true">·</span>
        <span className="text-muted truncate">{comparison}</span>
      </div>
    </Wrapper>
  );
}
