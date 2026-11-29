import type { ButtonHTMLAttributes } from 'react';
import { cn } from '@/lib/cn';

/** "link" is the public site's look (words with a line under them, class "cta"); the rest are for the staff dashboard. */
type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'link';
type Size = 'md' | 'sm';

const VARIANTS: Record<Variant, string> = {
  primary: 'bg-sun text-night hover:bg-sun-hover active:bg-sun-active',
  secondary: 'border border-mist/30 text-paper hover:border-mist/60 hover:bg-paper/5',
  ghost: 'text-mist hover:text-paper hover:bg-paper/5',
  danger: 'border border-danger/40 text-danger-soft hover:bg-danger/10',
  link: '',
};
const SIZES: Record<Size, string> = {
  md: 'min-h-11 px-5 text-[0.95rem]',
  sm: 'min-h-9 px-3.5 text-sm',
};

export function buttonClass(variant: Variant = 'primary', size: Size = 'md', className?: string) {
  if (variant === 'link') return cn('cta', className);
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
