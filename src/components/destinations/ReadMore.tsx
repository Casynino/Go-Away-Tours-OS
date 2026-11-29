'use client';
// Keeps a long text short on phones: the first part shows, the rest fades out until "Read more" is pressed.
// From tablets up the whole text is always shown and the button is hidden. The text stays in the page either way.
// Usage: <ReadMore moreLabel={t('more')} lessLabel={t('less')}>{paragraphs}</ReadMore>

import { useId, useState, type ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/cn';

type Props = { children: ReactNode; moreLabel: string; lessLabel: string; className?: string };

export function ReadMore({ children, moreLabel, lessLabel, className }: Props) {
  const [open, setOpen] = useState(false);
  const id = useId();

  return (
    <div className={className}>
      <div
        id={id}
        className={cn(
          !open &&
            'max-md:max-h-[10.5rem] max-md:overflow-hidden max-md:[mask-image:linear-gradient(to_bottom,#000_55%,transparent)]',
        )}
      >
        {children}
      </div>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((value) => !value)}
        className="mt-1 inline-flex min-h-11 items-center gap-1.5 text-[0.95rem] font-semibold text-teal md:hidden"
      >
        {open ? lessLabel : moreLabel}
        <ChevronDown className={cn('size-4 transition-transform duration-300', open && 'rotate-180')} strokeWidth={1.75} aria-hidden="true" />
      </button>
    </div>
  );
}
