import type { ComponentProps, ReactNode } from 'react';
import { Link } from '@/i18n/navigation';
import { cn } from '@/lib/cn';

type Variant = 'primary' | 'secondary' | 'ghost';
/** "auto" follows the Section the button sits in. "night" and "paper" force light or ink colours. */
type Tone = 'auto' | 'night' | 'paper';

// Every public surface is the dark world now, so `tone` is kept only so older calls compile.

type Props = Omit<ComponentProps<typeof Link>, 'className' | 'children'> & {
  variant?: Variant;
  size?: 'md' | 'sm';
  tone?: Tone;
  /** Full width on phones, for a button that closes a sheet or a card. */
  fullOnPhone?: boolean;
  className?: string;
  children: ReactNode;
};

/** A locale-aware call to action: plain words with a line under them (no box). `size` is kept for older calls. */
export function ButtonLink({ variant = 'primary', fullOnPhone = false, className, children, ...rest }: Props) {
  return (
    <Link
      className={cn('cta', variant !== 'primary' && '!text-paper', fullOnPhone && 'max-md:w-full', className)}
      {...rest}
    >
      {children}
    </Link>
  );
}
