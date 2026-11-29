// A traveller's own rating, set as a figure in the journal's serif ("5 / 5"). Only rendered when the
// testimonial really has one. No star icons: the owner does not want them anywhere in the interface.

import { cn } from '@/lib/cn';

type Props = { rating: number; label: string; className?: string };

export function Rating({ rating, label, className }: Props) {
  const value = Math.min(5, Math.max(0, Math.round(rating)));
  return (
    <span role="img" aria-label={label} className={cn('inline-flex items-baseline gap-1', className)}>
      <span aria-hidden className="font-display text-[1.25rem] leading-none text-sun">
        {value}
      </span>
      <span aria-hidden className="text-xs text-mist">
        / 5
      </span>
    </span>
  );
}
