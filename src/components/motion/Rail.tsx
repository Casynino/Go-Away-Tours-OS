'use client';
// Horizontal scroll-snap carousel: free swipe on touch with the next card peeking in, small round prev/next buttons
// over the edges on mouse devices, arrow keys when focused, and an optional slim position line.
// Usage: <Rail label="Safari packages" itemClassName="w-[82%] sm:w-[46%] lg:w-[31%]" progress>{cards}</Rail>

import { Children, useCallback, useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/cn';
import { prefersReducedMotion } from './observe';
import styles from './Rail.module.css';

export type RailProps = {
  children: ReactNode;
  /** Accessible name for the carousel, already translated. */
  label: string;
  prevLabel?: string;
  nextLabel?: string;
  /** Width (and anything else) for each slide. Each child is wrapped in an <li>. */
  itemClassName?: string;
  /** Tailwind gap class for the track. */
  gapClassName?: string;
  /** Let the track run to the screen edges past the page padding (px-safe / lg:px-10). */
  bleed?: boolean;
  /** Show a slim position line under the track. */
  progress?: boolean;
  /** Where the position line sits. 'start' (default) lines up with the cards, 'center' suits a centred phone layout. */
  progressAlign?: 'start' | 'center';
  /** 'night' for dark sections, 'paper' for light ones. Colours the position line; the buttons are ivory on both. */
  tone?: 'night' | 'paper';
  className?: string;
};

type Edges = { start: boolean; end: boolean };

export function Rail({
  children,
  label,
  prevLabel = 'Previous',
  nextLabel = 'Next',
  itemClassName = 'w-[82%] sm:w-[46%] lg:w-[31%]',
  gapClassName = 'gap-4 lg:gap-6',
  bleed = false,
  progress = false,
  progressAlign = 'start',
  tone = 'night',
  className,
}: RailProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLUListElement>(null);
  // "start"/"end" are true when there is nothing more to scroll that way. Both true means it all fits.
  const [edges, setEdges] = useState<Edges>({ start: true, end: false });

  const measure = useCallback(() => {
    const track = trackRef.current;
    const root = rootRef.current;
    if (!track || !root) return;
    const max = track.scrollWidth - track.clientWidth;
    const left = Math.abs(track.scrollLeft);
    const start = left <= 2;
    const end = left >= max - 2;
    // The position bar is driven by CSS variables so scrolling never re-renders React.
    root.style.setProperty('--rail-thumb', String(max > 0 ? track.clientWidth / track.scrollWidth : 1));
    root.style.setProperty('--rail-pos', String(max > 0 ? left / max : 0));
    track.dataset.start = String(start);
    track.dataset.end = String(end);
    setEdges((prev) => (prev.start === start && prev.end === end ? prev : { start, end }));
  }, []);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    let frame = 0;
    const onScroll = () => {
      if (!frame) {
        frame = requestAnimationFrame(() => {
          frame = 0;
          measure();
        });
      }
    };
    track.addEventListener('scroll', onScroll, { passive: true });
    // ResizeObserver reports once on observe, which gives the first measurement.
    const resize = new ResizeObserver(onScroll);
    resize.observe(track);
    return () => {
      track.removeEventListener('scroll', onScroll);
      resize.disconnect();
      if (frame) cancelAnimationFrame(frame);
    };
  }, [measure]);

  const scrollByPage = (direction: 1 | -1) => {
    const track = trackRef.current;
    if (!track) return;
    const first = track.firstElementChild;
    const step = first instanceof HTMLElement ? first.offsetWidth : track.clientWidth;
    // Move by whole slides, as many as fit, so snapping lands cleanly.
    const count = Math.max(1, Math.floor(track.clientWidth / Math.max(step, 1)));
    const rtl = getComputedStyle(track).direction === 'rtl' ? -1 : 1;
    track.scrollBy({ left: direction * rtl * step * count, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
  };

  const onKeyDown = (event: KeyboardEvent<HTMLUListElement>) => {
    if (event.target !== event.currentTarget) return;
    const track = event.currentTarget;
    const behavior: ScrollBehavior = prefersReducedMotion() ? 'auto' : 'smooth';
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      scrollByPage(1);
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      scrollByPage(-1);
    } else if (event.key === 'Home') {
      event.preventDefault();
      track.scrollTo({ left: 0, behavior });
    } else if (event.key === 'End') {
      event.preventDefault();
      track.scrollTo({ left: track.scrollWidth, behavior });
    }
  };

  const fits = edges.start && edges.end;

  return (
    <div ref={rootRef} role="group" aria-roledescription="carousel" aria-label={label} className={cn('rail relative', styles.root, className)}>
      {/* flow-root keeps the track's negative margins inside this box, so the buttons centre on the cards. */}
      <div className="relative flow-root">
        <ul
          ref={trackRef}
          tabIndex={0}
          onKeyDown={onKeyDown}
          className={cn('rail-track flex overflow-x-auto', styles.track, bleed ? 'rail-bleed' : styles.inset, gapClassName)}
        >
          {Children.map(children, (child) =>
            child === null || child === undefined || child === false ? null : (
              <li className={cn('shrink-0 snap-start', itemClassName)}>{child}</li>
            ),
          )}
        </ul>

        {/* Buttons are for mouse and trackpad; touch screens swipe. Each one disappears when there is nothing that way. */}
        {!fits && (
          <>
            <button type="button" onClick={() => scrollByPage(-1)} disabled={edges.start} aria-label={prevLabel} className={cn(styles.arrow, styles.prev)}>
              <ChevronLeft className="size-[1.125rem]" strokeWidth={1.75} aria-hidden="true" />
            </button>
            <button type="button" onClick={() => scrollByPage(1)} disabled={edges.end} aria-label={nextLabel} className={cn(styles.arrow, styles.next)}>
              <ChevronRight className="size-[1.125rem]" strokeWidth={1.75} aria-hidden="true" />
            </button>
          </>
        )}
      </div>

      {progress && !fits && (
        <div
          className={cn(
            styles.progress,
            'mt-5 w-20 sm:w-28',
            progressAlign === 'center' && 'mx-auto',
            tone === 'night' ? 'bg-paper/20 text-sun' : 'bg-ink/12 text-teal',
          )}
          aria-hidden="true"
        >
          <span className={styles.thumb} />
        </div>
      )}
    </div>
  );
}
