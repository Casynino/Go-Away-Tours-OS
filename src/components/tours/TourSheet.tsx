// The ivory panels of a tour page. They are the same surface as the shared <Section> sheets, but sized by the
// column they sit in (the tour page keeps a booking card beside its content on wide screens).

import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

type Tone = 'paper' | 'sand' | 'night';

type SheetProps = {
  tone?: Tone;
  id?: string;
  labelledBy?: string;
  className?: string;
  children: ReactNode;
};

/** One panel. Carries `data-surface` like <Section>, so shared buttons and headings pick their own ink. */
export function TourSheet({ tone = 'paper', id, labelledBy, className, children }: SheetProps) {
  const dark = tone === 'night';
  return (
    <section
      id={id}
      aria-labelledby={labelledBy}
      data-surface={dark ? 'dark' : 'light'}
      className={cn(
        'group/section sheet relative isolate overflow-clip px-4 py-8 md:px-8 md:py-11 lg:px-10 lg:py-12',
        tone === 'sand' && 'sheet-sand',
        dark ? 'sheet-night text-sand' : 'text-ink',
        className,
      )}
    >
      <div aria-hidden className={cn('pointer-events-none absolute inset-0 -z-10', dark ? 'contour-lines-light' : 'paper-grain opacity-[0.14]')} />
      {children}
    </section>
  );
}

type HeadProps = {
  id: string;
  title: string;
  /** One short line under the title, from tablets up. */
  intro?: string;
  /** Sits at the right of the title row: a count, a small action. */
  aside?: ReactNode;
  className?: string;
};

/** The header row of a panel: one clear title, with an optional small item at the right. */
export function SheetHead({ id, title, intro, aside, className }: HeadProps) {
  return (
    <div className={cn('flex items-end justify-between gap-x-5 gap-y-2', className)}>
      <div className="min-w-0">
        <h2 id={id} className="text-[1.625rem] leading-[1.1] text-ink group-data-[surface=dark]/section:text-paper md:text-[2rem] lg:text-[2.25rem]">
          {title}
        </h2>
        {intro && <p className="mt-2 hidden max-w-[52ch] text-ink/70 group-data-[surface=dark]/section:text-mist md:block">{intro}</p>}
      </div>
      {aside && <div className="shrink-0 pb-0.5">{aside}</div>}
    </div>
  );
}
