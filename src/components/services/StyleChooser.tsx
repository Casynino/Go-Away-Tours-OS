'use client';
// Safari styles chooser: pick a style, see what it means and the trips we publish for it.
// Phones: a swipe row of chips, a short description, then the trips as a rail.
// Wide screens: a numbered list on the left, a photograph with the description and the rail on the right.
// Usage: <StyleChooser all={…} styles={[{ slug, name, description, countLabel, href, photo }]} cards={[{ category, node }]} labels={…} />

import { useState, type ReactNode } from 'react';
import { ArrowRight } from 'lucide-react';
import { Link } from '@/i18n/navigation';
import { cn } from '@/lib/cn';
import { Scrim } from '@/components/media/Scrim';
import { Rail } from '@/components/motion/Rail';
import { CHIP_ROW, NOTE_CARD, chipClass } from './ui';

export type StyleOption = {
  slug: string;
  name: string;
  description: string | null;
  /** "3 trips", already translated. Empty when there is no published trip in this style. */
  countLabel: string;
  /** Where "see all" goes: the tour list filtered to this style. */
  href: string;
  photo: ReactNode;
};

export type StyleChooserProps = {
  all: Omit<StyleOption, 'slug'>;
  styles: StyleOption[];
  /** Server-rendered package cards, each tagged with its category slug. */
  cards: { id: string; category: string | null; node: ReactNode }[];
  labels: {
    group: string;
    rail: string;
    previous: string;
    next: string;
    seeAll: string;
    toOrderTitle: string;
    toOrderBody: string;
    toOrderAction: string;
  };
};

const ALL = '';

export function StyleChooser({ all, styles, cards, labels }: StyleChooserProps) {
  const [active, setActive] = useState<string>(ALL);
  const current = styles.find((style) => style.slug === active) ?? all;
  const shown = active === ALL ? cards : cards.filter((card) => card.category === active);
  const options = [{ slug: ALL, ...all }, ...styles];

  return (
    <div className="grid gap-x-12 gap-y-4 lg:grid-cols-12 lg:gap-y-7">
      <div className="min-w-0 lg:col-span-4">
        <ul aria-label={labels.group} className={cn(CHIP_ROW, 'lg:sticky lg:top-24 lg:mx-0 lg:block lg:border-t lg:border-ink/10 lg:p-0')}>
          {options.map((option, i) => {
            const on = option.slug === active;
            return (
              <li key={option.slug || 'all'} className="shrink-0 snap-start lg:border-b lg:border-ink/10">
                <button
                  type="button"
                  aria-pressed={on}
                  onClick={() => setActive(option.slug)}
                  className={cn(
                    // A chip below lg; a row of the numbered list from lg.
                    'group/style max-lg:chip',
                    on && 'max-lg:chip-active',
                    'lg:flex lg:min-h-12 lg:w-full lg:items-center lg:gap-4 lg:py-2.5 lg:text-left lg:transition-colors lg:duration-300',
                    on ? 'lg:text-teal' : 'lg:text-ink/75 lg:hover:text-ink',
                  )}
                >
                  <span aria-hidden className={cn('hidden w-7 text-[0.8125rem] tabular-nums lg:block', on ? 'text-teal' : 'text-ink/40')}>
                    {String(i).padStart(2, '0')}
                  </span>
                  <span className="lg:font-display lg:text-[1.35rem] lg:leading-tight">{option.name}</span>
                  <span
                    aria-hidden
                    className={cn(
                      'ml-auto hidden h-px w-10 origin-right bg-sun transition-transform duration-500 ease-out-soft lg:block',
                      on ? 'scale-x-100' : 'scale-x-0 group-hover/style:scale-x-50',
                    )}
                  />
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="min-w-0 lg:col-span-8" aria-live="polite">
        {/* Plain text on a phone; from tablets up the same words sit on the style's photograph. */}
        <div className="relative isolate sm:flex sm:aspect-[16/9] sm:flex-col sm:justify-end sm:overflow-hidden sm:rounded-card sm:bg-deep sm:shadow-card lg:aspect-[2/1]">
          <div key={active || 'all'} className="absolute inset-0 -z-20 hidden animate-[svc-settle_0.9s_var(--ease-out-soft)_both] sm:block">
            {current.photo}
          </div>
          <Scrim kind="foot" className="-z-10 hidden h-[78%] sm:block" />
          <div key={`text-${active || 'all'}`} className="rise-in sm:p-7 lg:max-w-[82%] lg:p-8">
            <div className="flex items-baseline justify-between gap-4 sm:block">
              <h3 className="text-[1.375rem] leading-[1.1] text-ink sm:text-[clamp(1.75rem,3.2vw,2.5rem)] sm:leading-[1.05] sm:text-paper">{current.name}</h3>
              {current.countLabel && (
                <p className="shrink-0 text-[0.8125rem] font-semibold text-teal sm:order-first sm:mb-2 sm:flex sm:items-center sm:gap-2.5 sm:text-paper">
                  <span aria-hidden className="hidden h-px w-5 bg-sun sm:block" />
                  {current.countLabel}
                </p>
              )}
            </div>
            {current.description && (
              <p className="mt-1.5 line-clamp-3 max-w-[54ch] leading-relaxed text-ink/75 sm:mt-3 sm:line-clamp-none sm:text-paper/90">{current.description}</p>
            )}
            {shown.length > 0 && (
              <Link
                href={current.href}
                className="group/see mt-1 inline-flex min-h-11 items-center gap-1.5 text-[0.94rem] font-semibold text-teal transition-colors hover:text-forest sm:mt-2 sm:text-paper sm:hover:text-sun"
              >
                {labels.seeAll}
                <ArrowRight aria-hidden className="size-4 transition-transform duration-300 group-hover/see:translate-x-1" />
              </Link>
            )}
          </div>
        </div>

        <div className="mt-3 sm:mt-6">
          {shown.length > 0 ? (
            <Rail
              key={active || 'all'}
              label={labels.rail}
              prevLabel={labels.previous}
              nextLabel={labels.next}
              tone="paper"
              progress
              itemClassName="w-[78%] sm:w-[44%]"
            >
              {shown.map((card) => (
                <div key={card.id} className="h-full">
                  {card.node}
                </div>
              ))}
            </Rail>
          ) : (
            <div className={NOTE_CARD}>
              <div aria-hidden className="contour-lines absolute inset-0 -z-10" />
              <p className="font-display text-[1.375rem] leading-tight text-ink">{labels.toOrderTitle}</p>
              <p className="mt-2 max-w-[58ch] leading-relaxed text-ink/75">{labels.toOrderBody}</p>
              <Link
                href="/plan-your-trip"
                className="group/plan mt-2 inline-flex min-h-11 items-center gap-1.5 text-[0.94rem] font-semibold text-teal transition-colors hover:text-forest"
              >
                {labels.toOrderAction}
                <ArrowRight aria-hidden className="size-4 transition-transform duration-300 group-hover/plan:translate-x-1" />
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
