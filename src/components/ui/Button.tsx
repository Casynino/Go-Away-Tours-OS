import type { ButtonHTMLAttributes } from 'react';
import { cn } from '@/lib/cn';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';
type Size = 'md' | 'sm';

const VARIANTS: Record<Variant, string> = {
  primary: 'bg-sun text-night hover:bg-[#f2b556] active:bg-[#dc9530]',
  secondary: 'border border-mist/30 text-paper hover:border-mist/60 hover:bg-white/5',
  ghost: 'text-mist hover:text-paper hover:bg-white/5',
  danger: 'border border-[#f08a6b]/40 text-[#f6a58c] hover:bg-[#f08a6b]/10',
};
const SIZES: Record<Size, string> = {
  md: 'min-h-11 px-5 text-[0.95rem]',
  sm: 'min-h-9 px-3.5 text-sm',
};

export function buttonClass(variant: Variant = 'primary', size: Size = 'md', className?: string) {
  return cn(
    'inline-flex items-center justify-center gap-2 rounded-[10px] font-semibold transition-colors',
    'disabled:cursor-not-allowed disabled:opacity-55',
    VARIANTS[variant],
    SIZES[size],
    className,
  );
}

type Props = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: Size };

export function Button({ variant, size, className, type = 'button', ...rest }: Props) {
  return <button type={type} className={buttonClass(variant, size, className)} {...rest} />;
}
