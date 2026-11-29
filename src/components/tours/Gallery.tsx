'use client';
// Photo gallery for a tour: a mosaic from tablets up, a swipe row of rounded photos on phones, and a full-screen viewer built on
// the native <dialog> (focus stays inside, Escape closes, focus returns to the photo that opened it).

import { useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, X } from 'lucide-react';
import type { CatalogImage } from '@/lib/catalog';
import { Photo } from '@/components/media/Photo';
import { cn } from '@/lib/cn';

export type GalleryLabels = {
  /** "Open photo {n} of {total}", one per image in order. */
  open: string[];
  /** "{n} of {total}", one per image in order. */
  counter: string[];
  /** "+{count} more", already filled in; empty when every photo has a tile. */
  more: string;
  dialog: string;
  close: string;
  previous: string;
  next: string;
};

type Props = { images: CatalogImage[]; fallbackAlt: string; labels: GalleryLabels };

const MAX_TILES = 5;

// Where each tile sits in the 12-column, two-row mosaic, by how many tiles there are.
const MOSAIC: Record<number, string[]> = {
  1: ['md:col-span-12 md:row-span-2'],
  2: ['md:col-span-7 md:row-span-2', 'md:col-span-5 md:row-span-2'],
  3: ['md:col-span-7 md:row-span-2', 'md:col-span-5', 'md:col-span-5'],
  4: ['md:col-span-7 md:row-span-2', 'md:col-span-5', 'md:col-span-2', 'md:col-span-3'],
  5: ['md:col-span-6 md:row-span-2', 'md:col-span-3', 'md:col-span-3', 'md:col-span-2', 'md:col-span-4'],
};

const ROUND_BUTTON =
  'grid size-11 place-items-center rounded-full border border-paper/30 bg-night/60 text-paper transition-colors hover:border-paper hover:bg-night';

export function Gallery({ images, fallbackAlt, labels }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [index, setIndex] = useState<number | null>(null);

  const tiles = images.slice(0, MAX_TILES);
  const spans = MOSAIC[tiles.length] ?? MOSAIC[MAX_TILES];
  const total = images.length;

  function show(i: number) {
    setIndex(i);
    if (dialog.current && !dialog.current.open) dialog.current.showModal();
  }
  function step(by: number) {
    setIndex((current) => (current === null ? current : (current + by + total) % total));
  }

  const current = index === null ? null : images[index];

  return (
    <>
      <ul
        className={cn(
          'rail-track -mx-4 flex snap-x snap-mandatory scroll-px-4 gap-2.5 overflow-x-auto px-4 md:mx-0 md:grid md:grid-cols-12 md:grid-rows-2 md:gap-3 md:overflow-visible md:px-0',
          tiles.length === 1 ? 'md:h-[24rem] lg:h-[28rem]' : 'md:h-[27rem] lg:h-[31rem]',
        )}
      >
        {tiles.map((image, i) => {
          const hiddenCount = i === tiles.length - 1 ? total - tiles.length : 0;
          return (
            <li
              key={`${image.url}-${i}`}
              className={cn('aspect-[4/3] shrink-0 snap-start md:aspect-auto md:w-auto', tiles.length === 1 ? 'w-full' : 'w-[80%] sm:w-[56%]', spans[i])}
            >
              <button
                type="button"
                onClick={() => show(i)}
                aria-label={labels.open[i]}
                className="group relative block size-full overflow-hidden rounded-[18px] bg-sand focus-visible:outline-teal md:rounded-[20px]"
              >
                <Photo
                  src={image.url}
                  alt={image.alt ?? fallbackAlt}
                  fill
                  quality={60}
                  sizes={i === 0 ? '(min-width: 768px) 56vw, 84vw' : '(min-width: 768px) 38vw, 84vw'}
                  className="transition-transform duration-[1100ms] ease-out-soft group-hover:scale-[1.04]"
                />
                {hiddenCount > 0 && (
                  <span className="absolute bottom-3 right-3 rounded-full bg-paper/95 px-3.5 py-1.5 text-[0.875rem] font-semibold text-ink shadow-card">{labels.more}</span>
                )}
              </button>
            </li>
          );
        })}
      </ul>

      <dialog
        ref={dialog}
        aria-label={labels.dialog}
        onClose={() => setIndex(null)}
        onKeyDown={(event) => {
          if (event.key === 'ArrowRight') step(1);
          if (event.key === 'ArrowLeft') step(-1);
        }}
        onClick={(event) => {
          // A click on the dark surround (the dialog element itself) closes the viewer.
          if (event.target === event.currentTarget) event.currentTarget.close();
        }}
        className="m-0 h-dvh max-h-none w-screen max-w-none bg-night/95 p-0 text-paper backdrop:bg-night"
      >
        {current && index !== null && (
          <div className="pointer-events-none flex h-full flex-col px-safe pb-safe pt-safe">
            <div className="pointer-events-auto flex items-center justify-between gap-4 py-3">
              <p className="text-sm text-mist" aria-live="polite">
                {labels.counter[index]}
              </p>
              <button type="button" onClick={() => dialog.current?.close()} aria-label={labels.close} className={ROUND_BUTTON} autoFocus>
                <X aria-hidden className="size-5" strokeWidth={1.5} />
              </button>
            </div>

            <figure className="relative min-h-0 flex-1">
              <Photo key={current.url} src={current.url} alt={current.alt ?? fallbackAlt} fill sizes="100vw" className="rise-in !bg-transparent !object-contain" />
            </figure>

            <div className="pointer-events-auto flex items-center justify-between gap-4 py-4">
              <p className="min-w-0 flex-1 text-[0.95rem] leading-snug text-sand">{current.alt ?? ''}</p>
              {total > 1 && (
                <div className="flex shrink-0 gap-2">
                  <button type="button" onClick={() => step(-1)} aria-label={labels.previous} className={ROUND_BUTTON}>
                    <ArrowLeft aria-hidden className="size-5" strokeWidth={1.5} />
                  </button>
                  <button type="button" onClick={() => step(1)} aria-label={labels.next} className={ROUND_BUTTON}>
                    <ArrowRight aria-hidden className="size-5" strokeWidth={1.5} />
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </dialog>
    </>
  );
}
