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
        'w-full text-left bg-white rounded-xl border border-[#E5E7EB] p-5 transition-colors',
        onClick && 'hover:border-[#CBD5E1] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#635BFF]'
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm font-medium text-[#64748B]">{label}</span>
        <div className="h-9 w-9 rounded-lg bg-[#F8FAFC] border border-[#E5E7EB] flex items-center justify-center text-[#635BFF] shrink-0">
          {icon}
        </div>
      </div>

      <div className="mt-3 text-2xl sm:text-[28px] font-bold tracking-tight text-[#111827] tabular-nums font-display">
        {value}
      </div>

      <div className="mt-2.5 flex items-center gap-2 text-xs">
        <span
          className={cn(
            'inline-flex items-center gap-0.5 font-semibold tabular-nums',
            trend === 'up' && 'text-[#15803D]',
            trend === 'down' && 'text-[#DC2626]',
            trend === 'neutral' && 'text-[#64748B]'
          )}
        >
          {trend === 'up' && <ArrowUpRight className="h-3.5 w-3.5" />}
          {trend === 'down' && <ArrowDownRight className="h-3.5 w-3.5" />}
          {change}
        </span>
        <span className="text-[#94A3B8]" aria-hidden="true">·</span>
        <span className="text-[#64748B] truncate">{comparison}</span>
      </div>
    </Wrapper>
  );
}
