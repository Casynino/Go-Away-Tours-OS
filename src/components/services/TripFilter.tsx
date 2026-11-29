'use client';
// Filter chips for the day trips page. Cards arrive rendered from the server, grouped by how long they take.
// Each group is one swipe rail of compact cards at every width, so the section stays short however many trips there are.
// Usage: <TripFilter chips={[{ key, label }]} groups={[{ key, mark, title, hint, cards: [{ id, tags, node }] }]} labels={…} />

import { useState, type ReactNode } from 'react';
import { ArrowRight } from 'lucide-react';
import { Link } from '@/i18n/navigation';
import { CHIP_ROW, CardRow, H3, QUIET, chipClass } from './ui';

export type FilterChip = { key: string; label: string };

export type FilterGroup = {
  key: string;
  /** The number of days, in a small sun badge: "1", "2+". */
  mark: string;
  title: string;
  hint: string;
  cards: { id: string; tags: string[]; node: ReactNode }[];
};

export type TripFilterProps = {
  chips: FilterChip[];
  groups: FilterGroup[];
  labels: { group: string; all: string; noneTitle: string; noneBody: string; noneAction: string; previous: string; next: string };
};

const ALL = '';

export function TripFilter({ chips, groups, labels }: TripFilterProps) {
  const [active, setActive] = useState(ALL);
  const visible = groups
    .map((group) => ({ ...group, cards: active === ALL ? group.cards : group.cards.filter((card) => card.tags.includes(active)) }))
    .filter((group) => group.cards.length > 0);

  return (
    <div>
      <ul aria-label={labels.group} className={CHIP_ROW}>
        {[{ key: ALL, label: labels.all }, ...chips].map((chip) => {
          const on = chip.key === active;
          return (
            <li key={chip.key || 'all'} className="shrink-0 snap-start">
              <button type="button" aria-pressed={on} onClick={() => setActive(chip.key)} className={chipClass(on)}>
                {chip.label}
              </button>
            </li>
          );
        })}
      </ul>

      <div aria-live="polite">
        {visible.map((group) => (
          <section key={`${group.key}-${active}`} className="rise-in mt-5 first:mt-3" aria-labelledby={`trips-${group.key}`}>
            <header className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span aria-hidden className="grid h-6 min-w-6 place-items-center rounded-full bg-sun px-1.5 text-[0.75rem] font-bold tabular-nums text-night">
                {group.mark}
              </span>
              <h3 id={`trips-${group.key}`} className={`${H3} on-world`}>
                {group.title}
              </h3>
              <p className="text-[0.8438rem] text-mist on-world max-sm:hidden">{group.hint}</p>
            </header>
            <div className="mt-3">
              <CardRow label={group.title} prevLabel={labels.previous} nextLabel={labels.next}>
                {group.cards.map((card) => (
                  <div key={card.id} className="h-full">
                    {card.node}
                  </div>
                ))}
              </CardRow>
            </div>
          </section>
        ))}

        {visible.length === 0 && (
          <div className="glass mt-3 max-w-[40rem] p-4 sm:p-5">
            <p className={H3}>{labels.noneTitle}</p>
            <p className="mt-1.5 text-[0.9375rem] leading-relaxed text-sand/85">{labels.noneBody}</p>
            <Link href="/plan-your-trip" className={QUIET}>
              {labels.noneAction}
              <ArrowRight aria-hidden className="size-4" />
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
