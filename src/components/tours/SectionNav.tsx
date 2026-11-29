'use client';
// The chips that jump between the parts of a tour page: one slim dark strip of 8px chips that stays just
// under the site header while the page scrolls. Plain anchor links; the script only marks the part on screen
// and keeps its chip in view when the row is wider than a phone.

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
        'pointer-events-none sticky top-[calc(3.5rem+env(safe-area-inset-top,0px)+0.5rem)] z-20 md:top-[calc(4rem+env(safe-area-inset-top,0px)+0.5rem)] lg:top-20',
        className,
      )}
    >
      <nav aria-label={label} className="pointer-events-auto inline-flex max-w-full overflow-hidden rounded-[10px] border border-white/10 bg-night/85 p-1 backdrop-blur-md">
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
                    'relative inline-flex h-8 items-center whitespace-nowrap rounded-[8px] px-3 text-[0.8125rem] font-semibold transition-colors after:absolute after:inset-x-0 after:-inset-y-1.5',
                    current ? 'bg-sun text-night' : 'text-sand hover:bg-mist/10 hover:text-paper',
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
