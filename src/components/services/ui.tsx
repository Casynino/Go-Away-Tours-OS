// Small presentational pieces the service pages share. Nothing here reads data or messages, so the file is
// safe to import from both server pages and the client explorers in this folder.
// Usage: <ul className={CHIP_ROW}><li><button className={chipClass(on)}>…</button></li></ul>, <PhotoPill>3 trips</PhotoPill>

import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

/**
 * One swipe row of chips on phones, running to the edges of the sheet (sections pad 16px below lg);
 * wraps onto further rows from tablets up.
 */
export const CHIP_ROW =
  '-mx-4 flex snap-x gap-2 overflow-x-auto scroll-px-4 px-4 py-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 [&::-webkit-scrollbar]:hidden';

/** A slim chip (36px tall, 44px tap area). `on` is the chosen one. */
export function chipClass(on: boolean, className?: string): string {
  return cn('chip shrink-0 snap-start', on && 'chip-active', className);
}

/** The small ivory label that sits on a photograph. */
export function PhotoPill({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex min-h-7 max-w-full items-center rounded-full bg-paper/95 px-2.5 text-xs font-semibold leading-none text-ink shadow-[0_1px_2px_rgb(13_31_31/0.12)]',
        className,
      )}
    >
      <span className="truncate">{children}</span>
    </span>
  );
}

/** The quiet card used for "nothing here yet" and "planned to order" notes on a sheet. */
export const NOTE_CARD = 'relative isolate overflow-hidden rounded-[20px] border border-ink/8 bg-sand/60 p-5 sm:rounded-card sm:p-7';
