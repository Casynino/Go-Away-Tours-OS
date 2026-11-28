'use client';
// Safari styles chooser: pick a style on the left, see what it means and the trips we publish for it.
// Usage: <StyleChooser all={…} styles={[{ slug, name, description, countLabel, href, photo }]} cards={[{ category, node }]} labels={…} />

import { useState, type ReactNode } from 'react';
import { ArrowRight } from 'lucide-react';
import { Link } from '@/i18n/navigation';
import { cn } from '@/lib/cn';
import { Rail } from '@/components/motion/Rail';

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
    <div className="grid gap-x-12 gap-y-7 lg:grid-cols-12">
      <div className="lg:col-span-4">
        <ul
          aria-label={labels.group}
          className="-mx-4 flex snap-x gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] lg:mx-0 lg:block lg:overflow-visible lg:border-t lg:border-ink/15 lg:px-0 lg:pb-0 [&::-webkit-scrollbar]:hidden"
        >
          {options.map((option, i) => {
            const on = option.slug === active;
            return (
              <li key={option.slug || 'all'} className="shrink-0 snap-start lg:border-b lg:border-ink/15">
                <button
                  type="button"
                  aria-pressed={on}
                  onClick={() => setActive(option.slug)}
                  className={cn(
                    'group/style relative flex min-h-11 items-center gap-4 whitespace-nowrap rounded-[10px] border px-4 text-[0.95rem] font-semibold transition-colors duration-300',
                    'lg:w-full lg:rounded-none lg:border-0 lg:px-0 lg:py-3 lg:text-left lg:font-normal',
                    on ? 'border-teal bg-teal text-paper lg:bg-transparent lg:text-teal' : 'border-ink/20 text-ink/80 hover:border-ink/45 lg:hover:text-ink',
                  )}
                >
                  <span aria-hidden className={cn('hidden w-7 text-[0.8125rem] tabular-nums lg:block', on ? 'text-teal' : 'text-ink/45')}>
                    {String(i).padStart(2, '0')}
                  </span>
                  <span className="lg:font-display lg:text-[1.45rem] lg:leading-tight">{option.name}</span>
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
        <div className="relative isolate flex aspect-[4/5] flex-col justify-end overflow-hidden rounded-[14px] bg-deep text-paper sm:aspect-[16/9]">
          <div key={active || 'all'} className="absolute inset-0 -z-20 animate-[svc-settle_0.9s_var(--ease-out-soft)_both]">
            {current.photo}
          </div>
          <div aria-hidden className="card-scrim absolute inset-0 -z-10" />
          <div key={`text-${active || 'all'}`} className="rise-in p-6 sm:p-8 lg:max-w-[80%]">
            {current.countLabel && (
              <p className="flex items-center gap-2.5 text-[0.8125rem] font-semibold text-paper">
                <span aria-hidden className="h-px w-5 bg-sun" />
                {current.countLabel}
              </p>
            )}
            <h3 className="mt-2 text-[clamp(1.75rem,3.4vw,2.6rem)] leading-[1.05] text-paper">{current.name}</h3>
            {current.description && <p className="mt-3 max-w-[52ch] leading-relaxed text-sand">{current.description}</p>}
            {shown.length > 0 && (
              <Link
                href={current.href}
                className="group/see mt-4 inline-flex min-h-11 items-center gap-2 border-b border-sun/60 pb-0.5 font-semibold text-paper transition-colors hover:border-sun"
              >
                {labels.seeAll}
                <ArrowRight aria-hidden className="size-4 transition-transform duration-300 group-hover/see:translate-x-1" />
              </Link>
            )}
          </div>
        </div>

        <div className="mt-6">
          {shown.length > 0 ? (
            <Rail
              key={active || 'all'}
              label={labels.rail}
              prevLabel={labels.previous}
              nextLabel={labels.next}
              tone="paper"
              progress
              itemClassName="w-[80%] sm:w-[46%] lg:w-[38%]"
            >
              {shown.map((card) => (
                <div key={card.id}>{card.node}</div>
              ))}
            </Rail>
          ) : (
            <div className="relative isolate overflow-hidden rounded-[14px] border border-ink/15 bg-sand p-6 sm:p-8">
              <div aria-hidden className="contour-lines absolute inset-0 -z-10" />
              <p className="font-display text-[1.5rem] leading-tight text-ink">{labels.toOrderTitle}</p>
              <p className="mt-2 max-w-[58ch] leading-relaxed text-ink/75">{labels.toOrderBody}</p>
              <Link
                href="/plan-your-trip"
                className="group/plan mt-4 inline-flex min-h-11 items-center gap-2 border-b border-teal/40 pb-0.5 font-semibold text-teal transition-colors hover:border-teal"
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
