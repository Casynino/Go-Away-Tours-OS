'use client';
// Photo gallery for a tour: one swipe rail of small photographs, and a full-screen viewer built on the native
// <dialog> (focus stays inside, Escape closes, focus returns to the photo that opened it).

import { useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, X } from 'lucide-react';
import type { CatalogImage } from '@/lib/catalog';
import { Photo } from '@/components/media/Photo';
import { Rail } from '@/components/motion/Rail';

export type GalleryLabels = {
  /** Accessible name of the rail, e.g. "Photographs". */
  rail: string;
  /** "Open photo {n} of {total}", one per image in order. */
  open: string[];
  /** "{n} of {total}", one per image in order. */
  counter: string[];
  dialog: string;
  close: string;
  previous: string;
  next: string;
};

type Props = { images: CatalogImage[]; fallbackAlt: string; labels: GalleryLabels };

const ROUND_BUTTON =
  'grid size-11 place-items-center rounded-full border border-paper/30 bg-night/60 text-paper transition-colors hover:border-paper hover:bg-night';

export function Gallery({ images, fallbackAlt, labels }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [index, setIndex] = useState<number | null>(null);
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
      <Rail
        label={labels.rail}
        prevLabel={labels.previous}
        nextLabel={labels.next}
        tone="night"
        itemClassName="w-[11.5rem] sm:w-[13.5rem] xl:w-[15rem]"
        gapClassName="gap-2.5 sm:gap-3"
      >
        {images.map((image, i) => (
          <button
            key={`${image.url}-${i}`}
            type="button"
            onClick={() => show(i)}
            aria-label={labels.open[i]}
            className="group relative block aspect-[4/3] w-full overflow-hidden rounded-[14px] ring-1 ring-white/10"
          >
            <Photo
              src={image.url}
              alt={image.alt ?? fallbackAlt}
              fill
              quality={60}
              sizes="15rem"
              className="object-cover transition-transform duration-700 group-hover:scale-[1.05]"
            />
          </button>
        ))}
      </Rail>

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
              <p className="min-w-0 flex-1 text-[0.9375rem] leading-snug text-sand">{current.alt ?? ''}</p>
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
