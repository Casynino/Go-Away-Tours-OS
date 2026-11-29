// A gradient that darkens only the part of a photo or video where text sits. Never a flat dark wash.
// Usage (inside a relative box, above the picture and below the text): <Scrim kind="foot" />
//   foot       bottom band, for a title and a few lines across the width (default height 62% of the box)
//   foot-soft  the same, lighter, for a card title
//   corner     bottom left, for a text block that sits low and left (a plain foot on phones)
//   head       a light shade along the top, under the site header

import { cn } from '@/lib/cn';
import styles from './scrim.module.css';

export type ScrimKind = 'foot' | 'foot-soft' | 'corner' | 'head';

export type ScrimProps = {
  kind?: ScrimKind;
  /** Position and size overrides, e.g. "h-[45%]" or "z-[5]". */
  className?: string;
};

const KINDS: Record<ScrimKind, string> = {
  foot: cn(styles.foot, 'inset-x-0 bottom-0 h-[62%]'),
  'foot-soft': cn(styles.footSoft, 'inset-x-0 bottom-0 h-[58%]'),
  corner: cn(styles.corner, 'inset-0'),
  head: cn(styles.head, 'inset-x-0 top-0 h-32'),
};

export function Scrim({ kind = 'foot', className }: ScrimProps) {
  return <div aria-hidden="true" className={cn('absolute', KINDS[kind], className)} />;
}
