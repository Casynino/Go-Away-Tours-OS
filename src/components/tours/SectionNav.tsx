'use client';
// Sticky "on this page" bar for the tour page (tablet and up). Plain anchor links; the script only marks
// which section is on screen.

import { useEffect, useState, type ReactNode } from 'react';
import { observe } from '@/components/motion/observe';
import { cn } from '@/lib/cn';

export type SectionNavItem = { id: string; label: string };

type Props = { items: SectionNavItem[]; label: string; children?: ReactNode };

export function SectionNav({ items, label, children }: Props) {
  const [active, setActive] = useState<string | null>(null);

  useEffect(() => {
    // A thin band just above the middle of the screen: whichever section crosses it is the current one.
    const stops = items.flatMap((item) => {
      const el = document.getElementById(item.id);
      if (!el) return [];
      return [
        observe(
          el,
          (entry) => {
            if (entry.isIntersecting) setActive(item.id);
          },
          { rootMargin: '-40% 0px -55% 0px' },
        ),
      ];
    });
    return () => stops.forEach((stop) => stop());
  }, [items]);

  return (
    <div className="sticky top-[calc(4.75rem+env(safe-area-inset-top,0px))] z-30 hidden border-b border-ink/12 bg-paper/95 text-ink backdrop-blur-md md:block">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-6 px-safe lg:px-10">
        <nav aria-label={label}>
          <ul className="flex items-center gap-x-6 lg:gap-x-8">
            {items.map((item) => (
              <li key={item.id}>
                <a
                  href={`#${item.id}`}
                  aria-current={active === item.id ? 'true' : undefined}
                  className={cn(
                    'inline-flex min-h-14 items-center border-b-2 text-[0.95rem] font-semibold transition-colors focus-visible:outline-teal',
                    active === item.id ? 'border-teal text-ink' : 'border-transparent text-ink/60 hover:text-ink',
                  )}
                >
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        {children && <div className="flex shrink-0 items-center gap-5">{children}</div>}
      </div>
    </div>
  );
}
