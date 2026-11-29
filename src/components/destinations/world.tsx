// Small shared pieces for pages that sit straight on the live world (destinations, about, team): the same
// heading, link, button and chip shapes as the home page, kept in one place so the four pages match.
// Usage: <h2 className={H2}><TwoTone text={t('title')} /></h2> · <Link className={QUIET} …> · <a className={PRIMARY} …>

import type { ReactNode } from 'react';

/** Section heading: display serif, modest size, light on the world. */
export const H2 = 'font-display text-[1.75rem] leading-[1.08] text-paper on-world sm:text-[2.15rem]';
/** The "see all" link that sits on the heading's row, at the right. */
export const MORE = 'group inline-flex min-h-11 shrink-0 items-center gap-1.5 whitespace-nowrap text-sm font-semibold text-paper on-world hover:text-sun';
/** The one primary action, for a plain <a> (ButtonLink covers routed links). */
export const PRIMARY = 'cta';
/** A quiet underlined text link for the secondary action. */
export const QUIET =
  'inline-flex min-h-11 items-center gap-1.5 text-[0.9rem] font-semibold text-paper underline decoration-paper/35 underline-offset-[5px] transition-colors on-world hover:decoration-sun';
/** A slim chip. The pseudo-element keeps the touch target at 44px while the chip itself stays 32px tall. */
export const CHIP =
  "relative inline-flex h-8 shrink-0 items-center rounded-[8px] border border-white/15 bg-night/35 px-3 text-[0.8125rem] font-medium text-sand transition-colors before:absolute before:inset-x-0 before:-inset-y-1.5 before:content-[''] hover:border-white/35 hover:text-paper";
/** One small label above a block. */
export const LABEL = 'text-[0.8125rem] font-medium text-sun';

type TwoToneProps = {
  text: string;
  /** A part of the text to set in the accent colour (a place name, for example). Falls back to the closing words. */
  accent?: string;
};

/**
 * A heading in two tones, as on the home page: the closing part of the title is set in the sun colour.
 * With `accent` that exact part is coloured; otherwise the part after the last comma, or the last word or two.
 */
export function TwoTone({ text, accent }: TwoToneProps): ReactNode {
  const sun = (part: string) => <span className="text-sun">{part}</span>;

  if (accent) {
    const at = text.indexOf(accent);
    if (at !== -1) {
      return (
        <>
          {text.slice(0, at)}
          {sun(accent)}
          {text.slice(at + accent.length)}
        </>
      );
    }
  }

  const comma = text.lastIndexOf(', ');
  if (comma > 0) {
    const tail = text.slice(comma + 2);
    if (tail.split(/\s+/).length <= 5) {
      return (
        <>
          {text.slice(0, comma + 2)}
          {sun(tail)}
        </>
      );
    }
  }

  const words = text.trim().split(/\s+/);
  if (words.length < 2) return text;
  const take = words.length >= 4 ? 2 : 1;
  return (
    <>
      {words.slice(0, -take).join(' ')} {sun(words.slice(-take).join(' '))}
    </>
  );
}
