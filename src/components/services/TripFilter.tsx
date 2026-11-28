'use client';
// Filter chips for the day trips page. Cards arrive rendered from the server, grouped by how long they take.
// Each group is one swipe rail at every width, so the section stays about a screen high however many trips there are.
// Usage: <TripFilter chips={[{ key, label }]} groups={[{ key, mark, title, hint, cards: [{ id, tags, node }] }]} labels={…} />

import { useState, type ReactNode } from 'react';
import { ArrowRight } from 'lucide-react';
import { Link } from '@/i18n/navigation';
import { cn } from '@/lib/cn';
import { Rail } from '@/components/motion/Rail';

export type FilterChip = { key: string; label: string };

export type FilterGroup = {
  key: string;
  /** The large figure in the margin: "1", "2+". */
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
      <ul aria-label={labels.group} className="-mx-4 flex snap-x gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0 [&::-webkit-scrollbar]:hidden">
        {[{ key: ALL, label: labels.all }, ...chips].map((chip) => {
          const on = chip.key === active;
          return (
            <li key={chip.key || 'all'} className="shrink-0 snap-start">
              <button
                type="button"
                aria-pressed={on}
                onClick={() => setActive(chip.key)}
                className={cn(
                  'min-h-11 whitespace-nowrap rounded-[10px] border px-4 text-[0.95rem] font-semibold transition-colors duration-300',
                  on ? 'border-teal bg-teal text-paper' : 'border-ink/20 text-ink/80 hover:border-ink/45 hover:text-ink',
                )}
              >
                {chip.label}
              </button>
            </li>
          );
        })}
      </ul>

      <div aria-live="polite">
        {visible.map((group) => (
          <section key={`${group.key}-${active}`} className="rise-in mt-10 grid gap-x-10 gap-y-5 lg:mt-14 lg:grid-cols-12" aria-labelledby={`trips-${group.key}`}>
            <header className="flex items-end gap-5 lg:col-span-3 lg:block">
              <p aria-hidden className="font-display text-[clamp(4.5rem,9vw,8rem)] leading-[0.8] text-teal">
                {group.mark}
              </p>
              <div className="lg:mt-5">
                <h3 id={`trips-${group.key}`} className="text-[1.5rem] leading-tight text-ink">
                  {group.title}
                </h3>
                <p className="mt-1.5 max-w-[30ch] text-[0.95rem] leading-relaxed text-ink/70">{group.hint}</p>
              </div>
            </header>
            <div className="min-w-0 lg:col-span-9">
              <Rail
                label={group.title}
                prevLabel={labels.previous}
                nextLabel={labels.next}
                tone="paper"
                progress
                itemClassName="w-[80%] sm:w-[46%] xl:w-[31.5%]"
              >
                {group.cards.map((card) => (
                  <div key={card.id}>{card.node}</div>
                ))}
              </Rail>
            </div>
          </section>
        ))}

        {visible.length === 0 && (
          <div className="relative isolate mt-10 overflow-hidden rounded-[14px] border border-ink/15 bg-sand p-7 sm:p-10">
            <div aria-hidden className="contour-lines absolute inset-0 -z-10" />
            <p className="font-display text-[1.6rem] leading-tight text-ink">{labels.noneTitle}</p>
            <p className="mt-2 max-w-[56ch] leading-relaxed text-ink/75">{labels.noneBody}</p>
            <Link
              href="/plan-your-trip"
              className="group/plan mt-4 inline-flex min-h-11 items-center gap-2 border-b border-teal/40 pb-0.5 font-semibold text-teal transition-colors hover:border-teal"
            >
              {labels.noneAction}
              <ArrowRight aria-hidden className="size-4 transition-transform duration-300 group-hover/plan:translate-x-1" />
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
