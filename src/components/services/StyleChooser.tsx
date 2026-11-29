'use client';
// Safari styles chooser: pick a style, see what it means and the trips we publish for it.
// A row of slim chips (it swipes sideways on phones), then one row: a small glass card with the style's
// photograph and description, and beside it the trips as a rail of compact cards.
// Usage: <StyleChooser all={…} styles={[{ slug, name, description, countLabel, href, photo }]} cards={[{ category, node }]} labels={…} />

import { useState, type ReactNode } from 'react';
import { ArrowRight } from 'lucide-react';
import { Link } from '@/i18n/navigation';
import { CHIP_ROW, CardRow, H3, QUIET, TRIP_ITEM_NARROW, chipClass } from './ui';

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
    <div>
      <ul aria-label={labels.group} className={CHIP_ROW}>
        {options.map((option) => {
          const on = option.slug === active;
          return (
            <li key={option.slug || 'all'} className="shrink-0 snap-start">
              <button type="button" aria-pressed={on} onClick={() => setActive(option.slug)} className={chipClass(on)}>
                {option.name}
              </button>
            </li>
          );
        })}
      </ul>

      <div className="mt-3 grid gap-3 lg:grid-cols-[minmax(0,19rem)_minmax(0,1fr)] xl:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]" aria-live="polite">
        {/* What the chosen style means. */}
        <div className="glass flex overflow-hidden lg:flex-col">
          <div className="relative w-[34%] shrink-0 overflow-hidden max-sm:hidden lg:h-32 lg:w-full xl:h-36">
            <div key={active || 'all'} className="absolute inset-0 animate-[svc-settle_0.9s_var(--ease-out-soft)_both] motion-reduce:animate-none">
              {current.photo}
            </div>
          </div>
          <div key={`text-${active || 'all'}`} className="rise-in flex min-w-0 grow flex-col p-4 sm:p-5">
            <div className="flex items-baseline justify-between gap-3">
              <h3 className={H3}>{current.name}</h3>
              {current.countLabel && <p className="shrink-0 text-[0.75rem] font-medium text-sun">{current.countLabel}</p>}
            </div>
            {current.description && <p className="mt-1.5 line-clamp-3 text-[0.9063rem] leading-relaxed text-sand/85 sm:line-clamp-none lg:line-clamp-4">{current.description}</p>}
            {shown.length > 0 && (
              <Link href={current.href} className={`${QUIET} mt-auto self-start pt-1`}>
                {labels.seeAll}
                <ArrowRight aria-hidden className="size-4" />
              </Link>
            )}
          </div>
        </div>

        {/* Its trips. */}
        <div className="min-w-0">
          {shown.length > 0 ? (
            <CardRow key={active || 'all'} label={labels.rail} prevLabel={labels.previous} nextLabel={labels.next} gridUpTo={3} itemClassName={TRIP_ITEM_NARROW}>
              {shown.map((card) => (
                <div key={card.id} className="h-full">
                  {card.node}
                </div>
              ))}
            </CardRow>
          ) : (
            <div className="glass flex h-full flex-col justify-center p-4 sm:p-5">
              <p className={H3}>{labels.toOrderTitle}</p>
              <p className="mt-1.5 max-w-[58ch] text-[0.9063rem] leading-relaxed text-sand/85">{labels.toOrderBody}</p>
              <Link href="/plan-your-trip" className={`${QUIET} self-start`}>
                {labels.toOrderAction}
                <ArrowRight aria-hidden className="size-4" />
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
