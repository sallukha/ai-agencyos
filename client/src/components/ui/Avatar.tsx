import { useState } from 'react';
import { cn, getInitials } from '../../utils/helpers';

interface AvatarProps {
  src?: string;
  name: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  accentColor?: string;
  className?: string;
}

const SIZE_CLASSES = {
  xs: 'h-6 w-6 text-[10px]',
  sm: 'h-8 w-8 text-xs',
  md: 'h-9 w-9 text-xs',
  lg: 'h-11 w-11 text-sm',
};

export function Avatar({ src, name, size = 'md', accentColor, className }: AvatarProps) {
  const [imgError, setImgError] = useState(false);

  if (src && !imgError) {
    return (
      <img
        src={src}
        alt={name}
        referrerPolicy="no-referrer"
        onError={() => setImgError(true)}
        className={cn(
          'rounded-full object-cover shrink-0 border border-[#E5E7EB]',
          SIZE_CLASSES[size],
          className
        )}
      />
    );
  }

  return (
    <div
      aria-label={name}
      style={accentColor ? { backgroundColor: `${accentColor}16`, color: accentColor } : undefined}
      className={cn(
        'rounded-full shrink-0 flex items-center justify-center font-semibold tracking-tight select-none border border-black/5',
        !accentColor && 'bg-[#EEF2FF] text-[#635BFF]',
        SIZE_CLASSES[size],
        className
      )}
    >
      {getInitials(name)}
    </div>
  );
}
