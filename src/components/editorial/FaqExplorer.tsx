'use client';
// The questions page body: a search box and topic chips (beside the answers on wide screens, above them on
// phones and tablets), and the answers as grouped lists of native <details> rows, one open at a time.
// Everything is server-rendered and readable without JavaScript: the chips are then plain links to each
// topic. The script adds the live search and turns the chips into a filter.

import { useId, useMemo, useState, type MouseEvent, type ReactNode } from 'react';
import { ChevronDown, Search, X } from 'lucide-react';
import { Reveal } from '@/components/motion/Reveal';
import { cn } from '@/lib/cn';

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
  /** One short handwritten phrase under the chips (wide screens only). */
  note?: string;
  /** Link shown with the "nothing matches" message. */
  askLink: ReactNode;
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

export function FaqExplorer({ groups, labels, note, askLink, footnote }: Props) {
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

  const choose = (id: string) => (event: MouseEvent<HTMLAnchorElement>) => {
    // Without the script the chip is a link to its topic; with it, the list is filtered in place.
    event.preventDefault();
    setTopic(id);
  };

  const chips = [{ id: ALL, label: labels.all, size: total }, ...groups.map((g) => ({ id: g.id, label: g.label, size: g.items.length }))];

  return (
    <div className="grid grid-cols-1 gap-x-12 gap-y-5 md:gap-y-7 lg:grid-cols-12">
      <aside className="min-w-0 lg:sticky lg:top-24 lg:col-span-4 lg:self-start">
        <label
          htmlFor={inputId}
          className="sr-only lg:not-sr-only lg:mb-4 lg:block lg:font-display lg:text-[clamp(1.75rem,2.4vw,2.25rem)] lg:leading-[1.08] lg:text-ink"
        >
          {labels.searchLabel}
        </label>
        <div className="relative">
          <Search aria-hidden className="pointer-events-none absolute left-4 top-1/2 size-[1.125rem] -translate-y-1/2 text-ink/45" strokeWidth={1.75} />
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
            className="h-12 w-full appearance-none rounded-full border border-ink/12 bg-paper pl-11 pr-12 text-base text-ink shadow-card transition-colors placeholder:text-ink/45 hover:border-ink/30 focus:border-teal focus:outline-2 focus:outline-offset-2 focus:outline-teal [&::-webkit-search-cancel-button]:hidden"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label={labels.clear}
              className="absolute right-0.5 top-1/2 flex size-11 -translate-y-1/2 items-center justify-center rounded-full text-ink/55 transition-colors hover:text-ink focus-visible:outline-teal"
            >
              <X aria-hidden className="size-4" />
            </button>
          )}
        </div>

        <nav aria-label={labels.topics} className="mt-3 lg:mt-5">
          {/* One swipe row on phones and tablets; the chips wrap beside the answers on wide screens. */}
          <ul className="rail-track -mx-4 flex gap-2 overflow-x-auto px-4 py-1 lg:mx-0 lg:flex-wrap lg:overflow-visible lg:px-0">
            {chips.map((chip) => {
              const active = chip.id === topic;
              return (
                <li key={chip.id} className="shrink-0">
                  <a
                    href={`#${chip.id === ALL ? LIST_ID : chip.id}`}
                    onClick={choose(chip.id)}
                    aria-current={active ? 'true' : undefined}
                    className={cn('chip focus-visible:outline-teal', active && 'chip-active')}
                  >
                    {chip.label}
                    <span aria-hidden className={cn('text-[0.8rem] font-normal tabular-nums', active ? 'text-paper/75' : 'text-ink/50')}>
                      {chip.size}
                    </span>
                  </a>
                </li>
              );
            })}
          </ul>
        </nav>

        {note && (
          <p aria-hidden className="mt-9 hidden -rotate-2 font-script text-[1.9rem] leading-none text-teal lg:block">
            {note}
          </p>
        )}
      </aside>

      <div id={LIST_ID} className="min-w-0 scroll-mt-24 lg:col-span-8">
        <p id={statusId} role="status" aria-live="polite" className={needle ? 'mb-4 px-1 text-sm text-ink/65' : 'sr-only'}>
          {needle ? countText(count) : ''}
        </p>

        {visible.length === 0 ? (
          <div className="rounded-[20px] border border-ink/8 bg-paper p-5 shadow-card sm:p-8 md:rounded-card">
            <p className="font-display text-[1.4rem] leading-snug text-ink md:text-[1.6rem]">{labels.none.replace('{query}', query.trim())}</p>
            <p className="mt-2 leading-relaxed text-ink/75">{labels.noneHint}</p>
            <div className="mt-5">{askLink}</div>
          </div>
        ) : (
          <div className="space-y-7 md:space-y-10">
            {visible.map((group) => (
              <Reveal as="section" key={group.id} id={group.id} className="scroll-mt-24">
                <div className="flex items-baseline justify-between gap-4 px-1">
                  <h2 className="text-[1.375rem] leading-tight text-ink md:text-[1.75rem]">{group.label}</h2>
                  <span className="shrink-0 text-[0.8125rem] tabular-nums text-ink/55">{countText(group.items.length)}</span>
                </div>
                <div className="mt-3 overflow-hidden rounded-[20px] border border-ink/8 bg-paper shadow-card md:mt-4 md:rounded-card">
                  {group.items.map((item) => (
                    <details key={item.id} name="faq" className="group/faq border-b border-ink/8 last:border-b-0">
                      <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 px-4 py-3.5 text-ink transition-colors hover:text-teal focus-visible:-outline-offset-2 focus-visible:outline-teal group-open/faq:text-teal md:min-h-16 md:px-6 md:py-4 [&::-webkit-details-marker]:hidden">
                        <h3 className="font-sans text-base font-semibold leading-snug tracking-normal md:text-[1.0625rem]">{item.question}</h3>
                        <ChevronDown
                          aria-hidden
                          strokeWidth={1.75}
                          className="size-[1.125rem] shrink-0 text-teal transition-transform duration-300 ease-out-soft group-open/faq:rotate-180 motion-reduce:transition-none"
                        />
                      </summary>
                      <div className="max-w-[68ch] space-y-3 px-4 pb-5 leading-relaxed text-ink/75 motion-safe:group-open/faq:animate-[rise-in_0.45s_cubic-bezier(0.22,1,0.36,1)_both] md:px-6 md:pb-6 md:text-[1.0625rem]">
                        {item.paragraphs.map((paragraph, i) => (
                          <p key={i} className="whitespace-pre-line">
                            {paragraph}
                          </p>
                        ))}
                      </div>
                    </details>
                  ))}
                </div>
              </Reveal>
            ))}
          </div>
        )}

        {footnote && <p className="mt-6 max-w-[68ch] px-1 text-[0.8125rem] leading-relaxed text-ink/60 md:mt-8 md:text-sm">{footnote}</p>}
      </div>
    </div>
  );
}
