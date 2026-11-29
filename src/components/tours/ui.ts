// Small shared class strings for the catalogue and the tour page. Everything here sits on the dark live world
// (see the home page), so the shapes are small: 8px chips, quiet underlined links, modest serif headings.

/** A section heading inside the tour page's content column. */
export const H2 = 'font-display text-[1.5rem] leading-[1.1] text-paper on-world sm:text-[1.85rem]';

/** The title of a small glass card. */
export const H3 = 'font-display text-[1.125rem] leading-tight text-paper';

/** A secondary action: plain underlined words. */
export const QUIET =
  'inline-flex min-h-10 items-center gap-1.5 text-[0.875rem] font-semibold text-paper underline decoration-paper/35 underline-offset-[5px] transition-colors hover:decoration-sun';

/** A slim chip: 32px tall with a 44px tap area. Add CHIP_OFF or CHIP_ON for its colours. */
export const CHIP =
  'relative inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[8px] border px-3 text-[0.8125rem] font-semibold leading-none transition-colors after:absolute after:inset-x-0 after:-inset-y-1.5';
export const CHIP_OFF = 'border-white/15 bg-night/45 text-sand hover:border-white/40 hover:text-paper';
export const CHIP_ON = 'border-sun bg-sun text-night';

/** A text field or select on the dark world. Give it a height where it is used. */
export const CONTROL =
  'w-full rounded-[8px] border border-white/15 bg-night/60 text-[0.875rem] text-paper transition-colors [color-scheme:dark] placeholder:text-mist/60 hover:border-white/35 focus:border-sun focus:outline-none focus:ring-2 focus:ring-sun/25';
