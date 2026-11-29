// Class strings shared by the journal pages (travel guide, questions, reviews). Everything sits on the dark
// live world, so shapes stay small: slim chips, a plain "see all" link, a quiet underlined secondary link.

/** A section title set straight on the world. */
export const H2 = 'font-display text-[1.75rem] leading-[1.08] text-paper on-world sm:text-[2.15rem]';
/** A smaller title, for a block inside a column. */
export const H3 = 'font-display text-[1.3rem] leading-[1.12] text-paper on-world sm:text-[1.45rem]';
/** The "see all" link at the right of a title row. */
export const MORE = 'group/more inline-flex min-h-11 shrink-0 items-center gap-1.5 whitespace-nowrap text-sm font-semibold text-paper on-world hover:text-sun';
/** A secondary action: underlined text, not a second button. */
export const QUIET =
  'inline-flex min-h-10 items-center gap-1.5 text-[0.9rem] font-semibold text-paper underline decoration-paper/35 underline-offset-[5px] transition-colors hover:decoration-sun';

/** The link around a chip: 44px tall so it is easy to tap, while the chip itself stays slim. */
export const CHIP_HIT = 'group/chip inline-flex min-h-11 items-center rounded-[8px]';
/** The slim chip drawn inside that link. */
export const CHIP =
  'inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-[8px] border border-white/15 bg-night/45 px-3 text-[0.8125rem] font-semibold text-sand transition-colors group-hover/chip:border-white/35';
export const CHIP_ON = '!border-sun !bg-sun !text-night';
