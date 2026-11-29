'use client';
// "Ways in", for wide screens: pick a kind of trip from the list and its photograph wipes in on the stage, with
// one line about it and a link. Hover or focus chooses, and so does a click. Every link is in the page from the
// start; only the chosen one is shown. Phones and tablets get <QuickTiles> instead.

import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { Link } from '@/i18n/navigation';
import type { PhotoName } from '@/lib/media';
import { cn } from '@/lib/cn';
import { Photo } from '@/components/media/Photo';
import { Scrim } from '@/components/media/Scrim';
import styles from './home.module.css';

export type Way = {
  key: string;
  name: string;
  /** A shorter name for the small tiles, when the full one is long. */
  short?: string;
  text: string;
  cta: string;
  /** A path, or a path with a query for a filtered catalogue view. */
  href: string | { pathname: string; query: Record<string, string> };
  photo: PhotoName;
  /** A different photograph for the small upright tile, when the stage one loses its subject at that size. */
  tile?: PhotoName;
  /** Tailwind object-position class when the default centre crops badly. */
  focus?: string;
};

export function WaysIn({ ways, label, className }: { ways: Way[]; label: string; className?: string }) {
  const [active, setActive] = useState(0);
  const [previous, setPrevious] = useState<number | null>(null);
  const total = String(ways.length).padStart(2, '0');

  const select = (index: number) => {
    if (index === active) return;
    setPrevious(active);
    setActive(index);
  };

  return (
    <div className={cn('grid grid-cols-12 items-stretch gap-10 xl:gap-14', className)}>
      <ul aria-label={label} className="col-span-5 flex flex-col justify-end">
        {ways.map((way, index) => {
          const on = index === active;
          return (
            <li key={way.key} className="border-b border-ink/10 first:border-t">
              <button
                type="button"
                aria-pressed={on}
                onClick={() => select(index)}
                onFocus={() => select(index)}
                onPointerEnter={(event) => {
                  if (event.pointerType === 'mouse') select(index);
                }}
                className="group relative flex w-full items-baseline gap-4 py-4 text-left xl:py-[1.125rem]"
              >
                <span className={cn('w-7 text-sm tabular-nums transition-colors', on ? 'text-teal' : 'text-ink/45')} aria-hidden="true">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <span
                  className={cn(
                    'whitespace-nowrap font-display text-[clamp(1.75rem,2.7vw,2.6rem)] leading-none transition-colors duration-300',
                    on ? 'text-ink' : 'text-ink/45 group-hover:text-ink/70',
                  )}
                >
                  {way.name}
                </span>
                <ArrowRight
                  className={cn(
                    'ml-auto size-5 self-center text-teal transition-[transform,opacity] duration-500 ease-out-soft',
                    on ? 'opacity-100' : '-translate-x-3 opacity-0',
                  )}
                  strokeWidth={1.5}
                  aria-hidden="true"
                />
                <span className={cn(styles.mark, 'absolute inset-x-0 -bottom-px h-0.5 bg-sun')} data-on={on} aria-hidden="true" />
              </button>
            </li>
          );
        })}
      </ul>

      <div className="relative isolate col-span-7 min-h-[32rem] overflow-hidden rounded-card bg-deep text-paper shadow-card-lg [transform:translateZ(0)]">
        {ways.map((way, index) => (
          <div
            key={way.key}
            className={cn('absolute inset-0', index === active ? cn('z-20', styles.wipe) : index === previous ? 'z-10' : 'z-0')}
            aria-hidden={index !== active}
          >
            <div className={cn('absolute inset-0', styles.settle)}>
              <Photo name={way.photo} fill quality={60} sizes="(min-width: 1024px) 56vw, 1px" className={way.focus} />
            </div>
          </div>
        ))}
        {/* Only the foot of the picture is shaded, where the words stand. */}
        <Scrim kind="foot" className="z-30 h-[68%]" />

        <div className="absolute inset-x-0 bottom-0 z-40 p-9 xl:p-10">
          {ways.map((way, index) => (
            <div key={way.key} hidden={index !== active} className="rise-in max-w-[30rem]">
              <p className="tabular-nums text-[0.8125rem] text-paper/85" aria-hidden="true">
                {String(index + 1).padStart(2, '0')}
                <span className="text-paper/55"> / {total}</span>
              </p>
              <h3 className="mt-2 text-[clamp(1.9rem,3vw,2.6rem)] leading-[1.04]">{way.name}</h3>
              <p className="mt-2.5 text-[1.0625rem] leading-relaxed text-paper/90">{way.text}</p>
              <Link
                href={way.href}
                className="group/go mt-5 inline-flex min-h-11 items-center gap-2 rounded-full bg-paper px-5 text-[0.95rem] font-semibold text-night transition-colors hover:bg-sun"
              >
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
