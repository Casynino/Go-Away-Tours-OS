import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

/**
 * A band of a public page. Every band lies straight on the live world behind the site (WorldScene): no panel,
 * no background of its own, light text in a narrow column. Put information in small `glass` cards inside it.
 *
 * The tone names from earlier builds (sheet, paper, sand, deep, night) are still accepted so older calls
 * compile, and they all mean the same thing now. "window" is a quiet single line between two bands.
 */
export type SectionTone = 'sheet' | 'sheet-sand' | 'window' | 'night' | 'paper' | 'sand' | 'deep';

const SPACE = {
  none: '',
  md: 'py-7 md:py-9',
  lg: 'py-9 md:py-12',
} as const;

type Props = {
  tone?: SectionTone;
  /** Vertical padding. "none" when the section manages its own. */
  space?: keyof typeof SPACE;
  /** Drop the column so children can run wider (a rail that bleeds, for example). */
  bleed?: boolean;
  /** Kept for older calls; there is no panel to texture any more. */
  texture?: boolean;
  as?: 'section' | 'div' | 'aside';
  id?: string;
  labelledBy?: string;
  /** Goes on the outer element (use it for scroll margins and the like). */
  className?: string;
  /** Goes on the content column. */
  innerClassName?: string;
  children: ReactNode;
};

export function Section({ tone = 'sheet', space = 'lg', bleed = false, as: Tag = 'section', id, labelledBy, className, innerClassName, children }: Props) {
  if (tone === 'window') {
    return (
      <Tag id={id} aria-labelledby={labelledBy} data-surface="dark" className={cn('group/section relative py-4 md:py-6', className)}>
        <div className={cn('column text-center font-display text-[1.3rem] leading-snug text-paper/90 on-world md:text-[1.55rem]', innerClassName)}>{children}</div>
      </Tag>
    );
  }
  return (
    <Tag id={id} aria-labelledby={labelledBy} data-surface="dark" className={cn('group/section relative text-sand', SPACE[space], className)}>
      {bleed ? children : <div className={cn('column', innerClassName)}>{children}</div>}
    </Tag>
  );
}
