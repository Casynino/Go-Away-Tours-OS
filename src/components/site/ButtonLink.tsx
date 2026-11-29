import type { ComponentProps, ReactNode } from 'react';
import { Link } from '@/i18n/navigation';
import { buttonClass } from '@/components/ui/Button';
import { cn } from '@/lib/cn';

type Variant = 'primary' | 'secondary' | 'ghost';
/** "auto" follows the Section the button sits in. "night" and "paper" force light or ink colours. */
type Tone = 'auto' | 'night' | 'paper';

// On ivory the outlined and quiet buttons need ink, and the primary may be teal instead of sun.
const PAPER: Record<Variant, string> = {
  primary: '!bg-teal !text-paper hover:!bg-forest active:!bg-deep',
  secondary: '!border-ink/20 !text-ink hover:!border-ink/50 hover:!bg-ink/5',
  ghost: '!text-teal hover:!bg-teal/10 hover:!text-forest',
};

// The same swap, made only when the nearest Section is a light sheet. The primary stays sun on every surface.
const AUTO: Record<Variant, string> = {
  primary: '',
  secondary:
    'group-data-[surface=light]/section:!border-ink/20 group-data-[surface=light]/section:!text-ink group-data-[surface=light]/section:hover:!border-ink/50 group-data-[surface=light]/section:hover:!bg-ink/5',
  ghost:
    'group-data-[surface=light]/section:!text-teal group-data-[surface=light]/section:hover:!bg-teal/10 group-data-[surface=light]/section:hover:!text-forest',
};

type Props = Omit<ComponentProps<typeof Link>, 'className' | 'children'> & {
  variant?: Variant;
  size?: 'md' | 'sm';
  tone?: Tone;
  /** Full width on phones, for a button that closes a sheet or a card. */
  fullOnPhone?: boolean;
  className?: string;
  children: ReactNode;
};

/** A locale-aware link that looks like a button: one height, fully rounded. */
export function ButtonLink({ variant = 'primary', size = 'md', tone = 'auto', fullOnPhone = false, className, children, ...rest }: Props) {
  return (
    <Link
      className={buttonClass(
        variant,
        size,
        cn('!rounded-full', tone === 'paper' ? PAPER[variant] : tone === 'auto' && AUTO[variant], fullOnPhone && 'max-md:w-full', className),
      )}
      {...rest}
    >
      {children}
    </Link>
  );
}
