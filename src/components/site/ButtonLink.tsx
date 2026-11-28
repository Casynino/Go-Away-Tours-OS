import type { ComponentProps, ReactNode } from 'react';
import { Link } from '@/i18n/navigation';
import { buttonClass } from '@/components/ui/Button';
import { cn } from '@/lib/cn';

type Variant = 'primary' | 'secondary' | 'ghost';

// On paper and sand the night-tone buttons lose contrast, so the colours are swapped for ink and teal.
const PAPER: Record<Variant, string> = {
  primary: '!bg-teal !text-paper hover:!bg-forest active:!bg-deep',
  secondary: '!border-ink/25 !text-ink hover:!border-ink/55 hover:!bg-ink/5',
  ghost: '!text-teal hover:!bg-teal/10 hover:!text-forest',
};

type Props = Omit<ComponentProps<typeof Link>, 'className' | 'children'> & {
  variant?: Variant;
  size?: 'md' | 'sm';
  /** "paper" for buttons that sit on a light section. */
  tone?: 'night' | 'paper';
  className?: string;
  children: ReactNode;
};

/** A locale-aware link that looks like a button. */
export function ButtonLink({ variant = 'primary', size = 'md', tone = 'night', className, children, ...rest }: Props) {
  return (
    <Link className={buttonClass(variant, size, cn(tone === 'paper' && PAPER[variant], className))} {...rest}>
      {children}
    </Link>
  );
}
