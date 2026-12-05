import React, { useState, useRef, useEffect } from 'react';
import { cn } from '../../utils/helpers';

export interface DropdownOption {
  label: string;
  icon?: React.ReactNode;
  onClick: () => void;
  danger?: boolean;
  dividerBefore?: boolean;
}

interface DropdownProps {
  trigger: React.ReactNode;
  options: DropdownOption[];
  align?: 'left' | 'right';
  className?: string;
}

export function Dropdown({ trigger, options, align = 'right', className }: DropdownProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [open]);

  return (
    <div ref={ref} className={cn('relative inline-block', className)}>
      <div onClick={() => setOpen((o) => !o)} className="cursor-pointer">
        {trigger}
      </div>
      {open && (
        <div
          className={cn(
            'absolute z-40 mt-1.5 w-48 rounded-lg bg-white border border-[#E5E7EB] shadow-lg py-1',
            align === 'right' ? 'right-0' : 'left-0'
          )}
          role="menu"
        >
          {options.map((option, idx) => (
            <React.Fragment key={option.label + idx}>
              {option.dividerBefore && <div className="my-1 border-t border-[#E5E7EB]" />}
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setOpen(false);
                  option.onClick();
                }}
                className={cn(
                  'w-full flex items-center gap-2.5 px-3.5 py-2 text-left text-sm transition-colors',
                  option.danger
                    ? 'text-[#DC2626] hover:bg-red-50'
                    : 'text-[#111827] hover:bg-[#F8FAFC]'
                )}
              >
                {option.icon && <span className="shrink-0 text-current opacity-80">{option.icon}</span>}
                <span className="truncate">{option.label}</span>
              </button>
            </React.Fragment>
          ))}
        </div>
      )}
    </div>
  );
}
