'use client';
// The chips that jump between the parts of a tour page. They float as one pill just under the site header
// and stay there while the page scrolls. Plain anchor links; the script only marks the part on screen and
// keeps its chip in view when the row is wider than a phone.

import { useEffect, useRef, useState } from 'react';
import { observe, prefersReducedMotion } from '@/components/motion/observe';
import { cn } from '@/lib/cn';
import styles from './tours.module.css';

export type SectionNavItem = { id: string; label: string };

type Props = { items: SectionNavItem[]; label: string; className?: string };

export function SectionNav({ items, label, className }: Props) {
  const [active, setActive] = useState<string | null>(null);
  const track = useRef<HTMLUListElement>(null);

  useEffect(() => {
    // A thin band just above the middle of the screen: whichever part crosses it is the current one.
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

  useEffect(() => {
    const list = track.current;
    if (!list || !active || list.scrollWidth <= list.clientWidth) return;
    const chip = list.querySelector<HTMLElement>(`[data-id="${active}"]`);
    if (!chip) return;
    // Only the row moves sideways; the page itself is left alone.
    list.scrollTo({ left: chip.offsetLeft - (list.clientWidth - chip.offsetWidth) / 2, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
  }, [active]);

  return (
    <div
      className={cn(
        'pointer-events-none sticky top-[calc(3.5rem+env(safe-area-inset-top,0px)+0.5rem)] z-30 md:top-[calc(4rem+env(safe-area-inset-top,0px)+0.625rem)] lg:top-[calc(4.25rem+env(safe-area-inset-top,0px)+0.75rem)]',
        className,
      )}
    >
      <nav
        aria-label={label}
        className="pointer-events-auto inline-flex max-w-full overflow-hidden rounded-full border border-ink/8 bg-paper/95 p-1 shadow-card backdrop-blur-md"
      >
        <ul ref={track} className={cn(styles.fadeEndNarrow, 'rail-track relative flex items-center gap-0.5 overflow-x-auto')}>
          {items.map((item) => {
            const current = active === item.id;
            return (
              <li key={item.id} className="shrink-0">
                <a
                  href={`#${item.id}`}
                  data-id={item.id}
                  aria-current={current ? 'true' : undefined}
                  className={cn(
                    'inline-flex h-9 items-center whitespace-nowrap rounded-full px-3.5 text-[0.9rem] font-semibold transition-colors focus-visible:outline-teal md:px-4',
                    current ? 'bg-teal text-paper' : 'text-ink/70 hover:bg-ink/5 hover:text-ink',
                  )}
                >
                  {item.label}
                </a>
              </li>
            );
          })}
          {/* Room for the last chip to come clear of the fade. */}
          <li aria-hidden className="w-3 shrink-0 md:hidden" />
        </ul>
      </nav>
    </div>
  );
}
