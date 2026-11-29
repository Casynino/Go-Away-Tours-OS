'use client';
// The questions page body: a search box and slim topic chips (in a side column on wide screens, above the
// answers on phones and tablets), and the answers as grouped glass accordions of native <details> rows, one
// open at a time. Everything is server-rendered and readable without JavaScript: the chips are then plain
// links to each topic. The script adds the live search and turns the chips into a filter.

import { useId, useMemo, useState, type MouseEvent, type ReactNode } from 'react';
import { ChevronDown, Search, X } from 'lucide-react';
import { cn } from '@/lib/cn';
import { CHIP, CHIP_HIT, CHIP_ON } from './ui';

export type FaqExplorerItem = { id: string; question: string; paragraphs: string[] };
export type FaqExplorerGroup = { id: string; label: string; items: FaqExplorerItem[] };

export type FaqExplorerLabels = {
  topics: string;
  /** The chip that shows every topic. */
  all: string;
  searchLabel: string;
  searchPlaceholder: string;
  clear: string;
  /** Result counts by number of matches, prepared on the server: index = count (0 … total). */
  counts: string[];
  /** Shown when nothing matches; "{query}" is replaced with what was typed. */
  none: string;
  noneHint: string;
};

type Props = {
  groups: FaqExplorerGroup[];
  labels: FaqExplorerLabels;
  /** Link shown with the "nothing matches" message. */
  askLink: ReactNode;
  /** A small card under the chips on wide screens and after the answers on phones ("still have a question?"). */
  aside?: ReactNode;
  /** Small print under the answers. */
  footnote?: string;
};

const LIST_ID = 'faq-list';
const ALL = 'all';

/** Lower case, accents removed, so "sante" finds "santé". */
function fold(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();
}

/**
 * Two columns for very wide screens. Each group goes to the shorter column so they end near the same line.
 * Below that width the two wrappers dissolve and `order` puts the groups back in their own sequence.
 */
function intoColumns<T extends { items: unknown[] }>(groups: T[]): { group: T; order: number }[][] {
  const columns: { group: T; order: number }[][] = [[], []];
  const height = [0, 0];
  groups.forEach((group, order) => {
    const at = height[0] <= height[1] ? 0 : 1;
    columns[at].push({ group, order });
    // A title is about as tall as one question.
    height[at] += group.items.length + 1.2;
  });
  return columns;
}

export function FaqExplorer({ groups, labels, askLink, aside, footnote }: Props) {
  const [query, setQuery] = useState('');
  const [topic, setTopic] = useState<string>(ALL);
  const inputId = useId();
  const statusId = useId();

  // Searchable text is prepared once, not on every keystroke.
  const index = useMemo(
    () => new Map(groups.flatMap((g) => g.items.map((item) => [item.id, fold(`${item.question} ${item.paragraphs.join(' ')}`)] as const))),
    [groups],
  );

  const needle = fold(query.trim());
  const visible = useMemo(() => {
    const inTopic = topic === ALL ? groups : groups.filter((g) => g.id === topic);
    if (!needle) return inTopic;
    const words = needle.split(/\s+/);
    return inTopic
      .map((g) => ({ ...g, items: g.items.filter((item) => words.every((w) => index.get(item.id)?.includes(w))) }))
      .filter((g) => g.items.length > 0);
  }, [groups, index, needle, topic]);

  const total = groups.reduce((sum, g) => sum + g.items.length, 0);
  const count = visible.reduce((sum, g) => sum + g.items.length, 0);
  const countText = (n: number) => labels.counts[Math.min(n, labels.counts.length - 1)] ?? '';
  const columns = intoColumns(visible).filter((column) => column.length > 0);

  const choose = (id: string) => (event: MouseEvent<HTMLAnchorElement>) => {
    // Without the script the chip is a link to its topic; with it, the list is filtered in place.
    event.preventDefault();
    setTopic(id);
  };

  const chips = [{ id: ALL, label: labels.all, size: total }, ...groups.map((g) => ({ id: g.id, label: g.label, size: g.items.length }))];

  return (
    <div className="flex flex-col gap-y-4 lg:grid lg:grid-cols-[18.5rem_minmax(0,1fr)] lg:items-start lg:gap-x-8 xl:grid-cols-[21rem_minmax(0,1fr)] xl:gap-x-10">
      {/* On phones this wrapper dissolves, so the card for "still have a question" can come after the answers. */}
      <div className="max-lg:contents lg:sticky lg:top-24 lg:flex lg:flex-col lg:gap-5">
        <div className="order-1 min-w-0">
          <label htmlFor={inputId} className="sr-only lg:not-sr-only lg:mb-3 lg:block lg:font-display lg:text-[1.3rem] lg:leading-tight lg:text-paper lg:on-world">
            {labels.searchLabel}
          </label>
          <div className="relative">
            <Search aria-hidden className="pointer-events-none absolute left-3.5 top-1/2 z-10 size-4 -translate-y-1/2 text-mist" strokeWidth={1.75} />
            <input
              id={inputId}
              type="search"
              inputMode="search"
              enterKeyHint="search"
              autoComplete="off"
              spellCheck={false}
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                // A search looks through every topic.
                setTopic(ALL);
              }}
              placeholder={labels.searchPlaceholder}
              aria-describedby={statusId}
              className="field h-11 appearance-none !pl-10 !pr-11 backdrop-blur-md [&::-webkit-search-cancel-button]:hidden"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label={labels.clear}
                className="absolute right-0 top-1/2 z-10 flex size-11 -translate-y-1/2 items-center justify-center rounded-[8px] text-mist transition-colors hover:text-paper"
              >
                <X aria-hidden className="size-4" />
              </button>
            )}
          </div>

          <nav aria-label={labels.topics} className="mt-1.5 lg:mt-2.5">
            {/* One swipe row on phones and tablets; the chips wrap beside the answers on wide screens. */}
            <ul className="rail-track -mx-5 flex gap-x-2 overflow-x-auto px-5 lg:mx-0 lg:flex-wrap lg:overflow-visible lg:px-0">
              {chips.map((chip) => {
                const active = chip.id === topic;
                return (
                  <li key={chip.id} className="shrink-0">
                    <a href={`#${chip.id === ALL ? LIST_ID : chip.id}`} onClick={choose(chip.id)} aria-current={active ? 'true' : undefined} className={CHIP_HIT}>
                      <span className={cn(CHIP, active && CHIP_ON)}>
                        {chip.label}
                        <span aria-hidden className={cn('text-xs font-normal tabular-nums', active ? 'text-night/70' : 'text-mist')}>
                          {chip.size}
                        </span>
                      </span>
                    </a>
                  </li>
                );
              })}
            </ul>
          </nav>
        </div>

        {aside && <div className="order-3 min-w-0">{aside}</div>}
      </div>

      <div id={LIST_ID} className="order-2 min-w-0 scroll-mt-24">
        <p id={statusId} role="status" aria-live="polite" className={needle ? 'mb-2.5 text-[0.8125rem] text-mist on-world' : 'sr-only'}>
          {needle ? countText(count) : ''}
        </p>

        {visible.length === 0 ? (
          <div className="glass p-4 sm:p-5">
            <p className="font-display text-[1.2rem] leading-snug text-paper sm:text-[1.35rem]">{labels.none.replace('{query}', query.trim())}</p>
            <p className="mt-1.5 text-[0.9375rem] leading-relaxed text-sand/85">{labels.noneHint}</p>
            <div className="mt-4">{askLink}</div>
          </div>
        ) : (
          <div className="flex flex-col gap-5 2xl:flex-row 2xl:items-start 2xl:gap-6">
            {columns.map((column, at) => (
              <div key={at} className="max-2xl:contents 2xl:flex 2xl:min-w-0 2xl:flex-1 2xl:flex-col 2xl:gap-6">
                {column.map(({ group, order }) => (
                  <section key={group.id} id={group.id} style={{ order }} className="scroll-mt-24">
                    <div className="flex items-baseline justify-between gap-4 px-0.5">
                      <h2 className="font-display text-[1.2rem] leading-tight text-paper on-world sm:text-[1.3rem]">{group.label}</h2>
                      <span className="shrink-0 text-xs tabular-nums text-mist on-world">{countText(group.items.length)}</span>
                    </div>
                    <div className="glass mt-2 overflow-hidden">
                      {group.items.map((item) => (
                        <details key={item.id} name="faq" className="group/faq border-b border-white/10 last:border-b-0">
                          <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-4 px-4 py-2.5 text-paper transition-colors hover:text-sun focus-visible:-outline-offset-2 group-open/faq:text-sun sm:px-5 [&::-webkit-details-marker]:hidden">
                            <h3 className="font-sans text-[0.9375rem] font-semibold leading-snug tracking-normal">{item.question}</h3>
                            <ChevronDown
                              aria-hidden
                              strokeWidth={1.75}
                              className="size-4 shrink-0 text-mist transition-transform duration-300 ease-out-soft group-open/faq:rotate-180 group-open/faq:text-sun motion-reduce:transition-none"
                            />
                          </summary>
                          <div className="max-w-[68ch] space-y-2.5 px-4 pb-4 text-[0.9375rem] leading-relaxed text-sand/90 motion-safe:group-open/faq:animate-[rise-in_0.45s_cubic-bezier(0.22,1,0.36,1)_both] sm:px-5">
                            {item.paragraphs.map((paragraph, i) => (
                              <p key={i} className="whitespace-pre-line">
                                {paragraph}
                              </p>
                            ))}
                          </div>
                        </details>
                      ))}
                    </div>
                  </section>
                ))}
              </div>
            ))}
          </div>
        )}

        {footnote && <p className="mt-4 max-w-[68ch] px-0.5 text-xs leading-relaxed text-mist on-world">{footnote}</p>}
      </div>
    </div>
  );
}
