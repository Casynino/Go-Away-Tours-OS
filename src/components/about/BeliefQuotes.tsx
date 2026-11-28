'use client';
// "What we believe" on the About page: one statement at a time, set large like a pull-quote, over a pinned
// photograph that changes with it. Swipe on touch, or use the two buttons. Without JavaScript the statements
// are still all there in a row that scrolls sideways.
// Usage: <BeliefQuotes headingId="beliefs-heading" heading={<SectionHeading … />} beliefs={[{ key, title, body, photo }]} labels={…} />

import { useRef, useState, type ReactNode } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { PhotoName } from '@/lib/media';
import { cn } from '@/lib/cn';
import { Photo } from '@/components/media/Photo';
import { prefersReducedMotion } from '@/components/motion/observe';

export type Belief = { key: string; title: string; body: string; photo: PhotoName };

type Props = {
  headingId: string;
  heading: ReactNode;
  beliefs: Belief[];
  labels: { list: string; previous: string; next: string };
};

const two = (n: number) => String(n).padStart(2, '0');

export function BeliefQuotes({ headingId, heading, beliefs, labels }: Props) {
  const track = useRef<HTMLOListElement>(null);
  const [active, setActive] = useState(0);
  const last = beliefs.length - 1;

  // Setting the same index again costs nothing, so this needs no throttling.
  function onScroll() {
    const el = track.current;
    if (!el || el.clientWidth === 0) return;
    setActive(Math.min(last, Math.max(0, Math.round(el.scrollLeft / el.clientWidth))));
  }

  function show(index: number) {
    const el = track.current;
    if (!el) return;
    el.scrollTo({ left: index * el.clientWidth, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
  }

  const arrow =
    'grid size-11 place-items-center rounded-[10px] border border-mist/30 text-paper transition-colors hover:border-mist/70 hover:bg-paper/5 disabled:cursor-default disabled:opacity-35 disabled:hover:border-mist/30 disabled:hover:bg-transparent';

  return (
    <section aria-labelledby={headingId} className="relative isolate overflow-clip bg-night text-sand">
      {beliefs.map((belief, i) => (
        <div
          key={belief.key}
          aria-hidden
          className={cn(
            'absolute inset-0 -z-20 transition-[opacity,transform] duration-[1200ms] ease-out-soft',
            i === active ? 'scale-100 opacity-100' : 'scale-[1.04] opacity-0',
          )}
        >
          <Photo name={belief.photo} alt="" fill quality={60} sizes="100vw" />
        </div>
      ))}
      <div aria-hidden className="absolute inset-0 -z-10 bg-linear-to-r from-night/95 via-night/85 to-night/60" />

      <div className="mx-auto grid max-w-7xl gap-x-12 gap-y-10 px-safe py-16 md:py-24 lg:grid-cols-12 lg:px-10 lg:py-28">
        <div className="lg:col-span-4">{heading}</div>

        <div className="min-w-0 lg:col-span-7 lg:col-start-6">
          <ol
            ref={track}
            aria-label={labels.list}
            onScroll={onScroll}
            className="flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {beliefs.map((belief) => (
              <li key={belief.key} className="w-full shrink-0 snap-start pr-6">
                <span aria-hidden className="block h-px w-14 bg-sun" />
                <h3 className="mt-6 max-w-[13ch] text-[clamp(2.3rem,5.6vw,4.5rem)] leading-[1] text-paper">{belief.title}</h3>
                <p className="mt-6 max-w-[54ch] text-[1.0625rem] leading-relaxed text-sand/90">{belief.body}</p>
              </li>
            ))}
          </ol>

          <div className="mt-8 flex items-center justify-between gap-6 border-t pt-4 hairline">
            <p aria-hidden className="flex items-baseline gap-2 tabular-nums text-mist">
              <span className="font-display text-[1.6rem] leading-none text-sun">{two(active + 1)}</span>
              <span className="text-sm">/ {two(beliefs.length)}</span>
            </p>
            <div className="flex gap-2">
              <button type="button" aria-label={labels.previous} disabled={active === 0} onClick={() => show(active - 1)} className={arrow}>
                <ChevronLeft aria-hidden className="size-5" strokeWidth={1.5} />
              </button>
              <button type="button" aria-label={labels.next} disabled={active === last} onClick={() => show(active + 1)} className={arrow}>
                <ChevronRight aria-hidden className="size-5" strokeWidth={1.5} />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
