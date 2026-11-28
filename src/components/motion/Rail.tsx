'use client';
// Horizontal scroll-snap carousel: free swipe on touch, prev/next buttons on mouse devices, arrow keys when focused.
// Usage: <Rail label="Safari packages" itemClassName="w-[82%] sm:w-[46%] lg:w-[31%]" progress>{cards}</Rail>

import { Children, useCallback, useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/cn';
import { prefersReducedMotion } from './observe';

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
  /** Show a thin position bar under the track. */
  progress?: boolean;
  /** 'night' for dark sections, 'paper' for light ones. */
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
  const buttonTone =
    tone === 'night'
      ? 'border-mist/30 text-paper hover:border-mist/70 hover:bg-paper/5'
      : 'border-ink/20 text-ink hover:border-ink/50 hover:bg-ink/5';

  return (
    <div ref={rootRef} role="group" aria-roledescription="carousel" aria-label={label} className={cn('rail relative', className)}>
      <ul
        ref={trackRef}
        tabIndex={0}
        onKeyDown={onKeyDown}
        className={cn('rail-track flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain', bleed && 'rail-bleed', gapClassName)}
      >
        {Children.map(children, (child) =>
          child === null || child === undefined || child === false ? null : (
            <li className={cn('shrink-0 snap-start', itemClassName)}>{child}</li>
          ),
        )}
      </ul>

      {(progress || !fits) && (
        <div className={cn('mt-5 flex items-center gap-5', fits && 'hidden')}>
          {progress ? (
            <div className={cn('rail-progress h-0.5 flex-1', tone === 'night' ? 'bg-mist/20 text-sun' : 'bg-ink/15 text-teal')} aria-hidden="true">
              <span className="rail-progress-thumb" />
            </div>
          ) : (
            <span className="flex-1" />
          )}
          {/* Buttons are for mouse and trackpad; touch screens swipe. */}
          <div className="hidden gap-2 [@media(pointer:fine)]:flex">
            <button
              type="button"
              onClick={() => scrollByPage(-1)}
              disabled={edges.start}
              aria-label={prevLabel}
              className={cn(
                'group/btn grid size-11 place-items-center rounded-[10px] border transition-colors disabled:cursor-default disabled:opacity-35',
                buttonTone,
              )}
            >
              <ChevronLeft className="size-5 transition-transform duration-300 group-enabled/btn:group-hover/btn:-translate-x-0.5" strokeWidth={1.5} />
            </button>
            <button
              type="button"
              onClick={() => scrollByPage(1)}
              disabled={edges.end}
              aria-label={nextLabel}
              className={cn(
                'group/btn grid size-11 place-items-center rounded-[10px] border transition-colors disabled:cursor-default disabled:opacity-35',
                buttonTone,
              )}
            >
              <ChevronRight className="size-5 transition-transform duration-300 group-enabled/btn:group-hover/btn:translate-x-0.5" strokeWidth={1.5} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
