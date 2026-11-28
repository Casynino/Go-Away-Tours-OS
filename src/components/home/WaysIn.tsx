'use client';
// "Ways in": pick a kind of trip from the list and its photograph wipes in on the stage, with one line about it
// and a link. Hover or focus chooses on a computer, a tap chooses on touch. Every link is in the page from the
// start; only the chosen one is shown.

import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { Link } from '@/i18n/navigation';
import type { PhotoName } from '@/lib/media';
import { cn } from '@/lib/cn';
import { Photo } from '@/components/media/Photo';
import styles from './home.module.css';

export type Way = {
  key: string;
  name: string;
  text: string;
  cta: string;
  /** A path, or a path with a query for a filtered catalogue view. */
  href: string | { pathname: string; query: Record<string, string> };
  photo: PhotoName;
  /** Tailwind object-position class when the default centre crops badly. */
  focus?: string;
};

export function WaysIn({ ways, label }: { ways: Way[]; label: string }) {
  const [active, setActive] = useState(0);
  const [previous, setPrevious] = useState<number | null>(null);
  const total = String(ways.length).padStart(2, '0');

  const select = (index: number) => {
    if (index === active) return;
    setPrevious(active);
    setActive(index);
  };

  return (
    <div className="grid gap-6 lg:grid-cols-12 lg:gap-12">
      <ul
        aria-label={label}
        className="-mx-4 flex gap-7 overflow-x-auto px-4 [scrollbar-width:none] lg:col-span-5 lg:mx-0 lg:block lg:self-end lg:overflow-visible lg:px-0 [&::-webkit-scrollbar]:hidden"
      >
        {ways.map((way, index) => {
          const on = index === active;
          return (
            <li key={way.key} className="shrink-0 lg:border-b lg:border-ink/12 lg:first:border-t">
              <button
                type="button"
                aria-pressed={on}
                onClick={() => select(index)}
                onFocus={() => select(index)}
                onPointerEnter={(event) => {
                  if (event.pointerType === 'mouse') select(index);
                }}
                className="group relative flex min-h-11 w-full items-baseline gap-4 py-2 text-left lg:py-[1.125rem]"
              >
                <span className={cn('hidden w-7 text-sm tabular-nums transition-colors lg:inline', on ? 'text-teal' : 'text-ink/40')} aria-hidden="true">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <span
                  className={cn(
                    'whitespace-nowrap font-display text-[1.45rem] leading-none transition-colors duration-300 lg:text-[clamp(2rem,3.3vw,3rem)]',
                    on ? 'text-ink' : 'text-ink/40 group-hover:text-ink/70',
                  )}
                >
                  {way.name}
                </span>
                <ArrowRight
                  className={cn(
                    'ml-auto hidden size-5 self-center text-teal transition-[transform,opacity] duration-500 ease-out-soft lg:block',
                    on ? 'opacity-100' : '-translate-x-3 opacity-0',
                  )}
                  strokeWidth={1.5}
                  aria-hidden="true"
                />
                <span className={cn(styles.mark, 'absolute inset-x-0 bottom-0 h-0.5 bg-sun lg:-bottom-px')} data-on={on} aria-hidden="true" />
              </button>
            </li>
          );
        })}
      </ul>

      <div className="relative isolate aspect-[4/5] overflow-hidden rounded-[14px] bg-deep text-paper sm:aspect-[16/11] lg:col-span-7 lg:aspect-auto lg:min-h-[35rem]">
        {ways.map((way, index) => (
          <div
            key={way.key}
            className={cn('absolute inset-0', index === active ? cn('z-20', styles.wipe) : index === previous ? 'z-10' : 'z-0')}
            aria-hidden={index !== active}
          >
            <div className={cn('absolute inset-0', styles.settle)}>
              <Photo name={way.photo} fill quality={60} sizes="(min-width: 1024px) 56vw, 100vw" className={way.focus} />
            </div>
          </div>
        ))}
        <div className="card-scrim pointer-events-none absolute inset-0 z-30" aria-hidden="true" />

        <div className="absolute inset-x-0 bottom-0 z-40 p-5 sm:p-8 lg:p-10">
          {ways.map((way, index) => (
            <div key={way.key} hidden={index !== active} className="rise-in max-w-[30rem]">
              <p className="tabular-nums text-[0.8125rem] text-sand/85" aria-hidden="true">
                {String(index + 1).padStart(2, '0')}
                <span className="text-paper/50"> / {total}</span>
              </p>
              <h3 className="mt-2 text-[clamp(1.9rem,3.4vw,2.9rem)] leading-[1.02]">{way.name}</h3>
              <p className="mt-3 text-[1.0625rem] leading-relaxed text-sand">{way.text}</p>
              <Link href={way.href} className="group/go mt-3 inline-flex min-h-11 items-center gap-2 border-b border-sun/60 font-semibold text-paper transition-colors hover:border-sun">
                {way.cta}
                <ArrowRight className="size-4 transition-transform duration-500 ease-out-soft group-hover/go:translate-x-1" aria-hidden="true" />
              </Link>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
