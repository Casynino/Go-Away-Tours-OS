// Small presentational pieces the service pages share. Nothing here reads data or messages, so the file is
// safe to import from both server pages and the client explorers in this folder.
// Everything sits on the dark live world (see docs/DESIGN.md, REVISION 3): small shapes, light text, sun for the chosen thing.
// Usage: <CardRow label="Safari packages" prevLabel="Previous" nextLabel="Next">{cards}</CardRow>, <ul className={CHIP_ROW}><li><button className={chipClass(on)}>…</button></li></ul>, <PhotoPill>3 trips</PhotoPill>

import { Children, type ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { Rail } from '@/components/motion/Rail';

/** Section heading, the same size as the home page's. */
export const H2 = 'text-balance font-display text-[1.75rem] leading-[1.08] text-paper on-world sm:text-[2.15rem]';
/** A heading inside a glass panel. */
export const H3 = 'font-display text-[1.25rem] leading-[1.15] text-paper';
/** The "see all" link that shares a row with a section heading. */
export const MORE =
  'group/more inline-flex min-h-11 shrink-0 items-center gap-1.5 whitespace-nowrap text-sm font-semibold text-paper transition-colors on-world hover:text-sun';
/** A quiet underlined text link: the secondary action. */
export const QUIET =
  'inline-flex min-h-11 items-center gap-1.5 text-[0.9rem] font-semibold text-paper underline decoration-paper/35 underline-offset-[5px] transition-colors hover:decoration-sun';
/** The one primary action: small, sun on night. */
export const BTN =
  'cta';
/** A small square step button (previous / next). 36px with a 44px tap area. */
export const STEP =
  'group/btn relative grid size-9 place-items-center rounded-[8px] border border-white/15 text-paper transition-colors after:absolute after:-inset-1 hover:border-white/35 hover:bg-mist/10 disabled:opacity-35 disabled:hover:border-white/15 disabled:hover:bg-transparent';

/**
 * One swipe row of chips on phones, running to the edges of the page column (20px gutter);
 * wraps onto further rows from tablets up. Inside a padded panel pass the panel's own bleed instead.
 */
export const CHIP_ROW =
  '-mx-5 flex snap-x gap-1.5 overflow-x-auto scroll-px-5 px-5 py-1.5 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 [&::-webkit-scrollbar]:hidden';

/** A slim chip (32px tall, 44px tap area). `on` is the chosen one. */
export function chipClass(on: boolean, className?: string): string {
  return cn(
    'relative inline-flex h-8 shrink-0 snap-start items-center whitespace-nowrap rounded-[8px] border px-3 text-[0.8125rem] font-semibold leading-none transition-colors after:absolute after:inset-x-0 after:-inset-y-1.5',
    on ? 'border-sun bg-sun text-night' : 'border-white/15 text-sand hover:border-white/35 hover:text-paper',
    className,
  );
}

/** The small dark label that sits on a photograph. */
export function PhotoPill({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span className={cn('inline-flex max-w-full items-center rounded-full bg-night/60 px-2.5 py-1 text-[0.6875rem] font-semibold leading-none text-paper backdrop-blur-sm', className)}>
      <span className="truncate">{children}</span>
    </span>
  );
}

/** The quiet glass card used for "nothing here yet" and "planned to order" notes. */
export const NOTE_CARD = 'glass p-4 sm:p-5';

/**
 * Card widths in a swipe rail: the home page's compact cards, with the next one peeking in. From xl the cards
 * share the row exactly (four, then five on very wide screens), so no strip is left empty at the right.
 */
export const TRIP_ITEM = 'w-[13.5rem] sm:w-[14.75rem] xl:w-[calc((100%-2.25rem)/4)] 2xl:w-[calc((100%-3rem)/5)]';
/** The same, for a rail that shares its row with a side panel. */
export const TRIP_ITEM_NARROW = 'w-[13.5rem] sm:w-[14.75rem] xl:w-[calc((100%-1.5rem)/3)] 2xl:w-[calc((100%-2.25rem)/4)]';
export const RAIL_GAP = 'gap-2.5 sm:gap-3';
/** A plain swipe row on phones that becomes a grid from tablets up (add the grid columns yourself). */
export const SWIPE_TO_GRID =
  '-mx-5 flex snap-x snap-mandatory scroll-px-5 gap-2.5 overflow-x-auto px-5 [scrollbar-width:none] sm:mx-0 sm:grid sm:gap-3 sm:overflow-visible sm:px-0 [&::-webkit-scrollbar]:hidden';

/** Grid columns that share a row's full width between a few photo tiles, so no row ends half empty. */
export function tileCols(count: number): string {
  if (count <= 2) return 'sm:grid-cols-2 lg:grid-cols-3';
  if (count === 3 || (count % 3 === 0 && count % 4 !== 0)) return 'sm:grid-cols-2 lg:grid-cols-3';
  return 'sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4';
}

const FEW_COLS: Record<number, string> = {
  1: 'sm:grid-cols-2 lg:grid-cols-3',
  2: 'sm:grid-cols-2 lg:grid-cols-3',
  3: 'sm:grid-cols-3',
  4: 'sm:grid-cols-2 lg:grid-cols-4',
};

type CardRowProps = {
  children: ReactNode;
  /** Accessible name, already translated. */
  label: string;
  prevLabel: string;
  nextLabel: string;
  /** With this many cards or fewer the row is a grid that fills the width; with more it is a swipe rail. */
  gridUpTo?: 3 | 4;
  itemClassName?: string;
};

/**
 * A row of trip cards. A handful share the full width as a grid (a swipe row on phones);
 * more than that become a rail of compact cards, so the row never grows taller.
 */
export function CardRow({ children, label, prevLabel, nextLabel, gridUpTo = 4, itemClassName = TRIP_ITEM }: CardRowProps) {
  const cards = Children.toArray(children);
  if (cards.length > gridUpTo) {
    return (
      <Rail label={label} prevLabel={prevLabel} nextLabel={nextLabel} tone="night" itemClassName={itemClassName} gapClassName={RAIL_GAP}>
        {cards}
      </Rail>
    );
  }
  return (
    <ul aria-label={label} className={cn(SWIPE_TO_GRID, FEW_COLS[cards.length] ?? FEW_COLS[4])}>
      {cards.map((card, i) => (
        <li key={i} className="w-[13.5rem] shrink-0 snap-start sm:w-auto">
          {card}
        </li>
      ))}
    </ul>
  );
}
