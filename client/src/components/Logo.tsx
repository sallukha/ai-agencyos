type Props = { size?: number; fixed?: boolean; className?: string };

export default function Logo({ size = 32, fixed = false, className = '' }: Props) {
  return (
    <img
      src="/logo.svg"
      width={size}
      height={size}
      alt="Postwells"
      className={`shrink-0 ${fixed ? '' : 'dark:invert'} ${className}`}
    />
  );
}
