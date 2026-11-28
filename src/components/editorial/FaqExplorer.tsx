'use client';
// The questions page body: a search box and topic list on the left (a swipe row on phones) and the answers as
// native <details> accordions on the right. Everything is server-rendered and readable without JavaScript;
// the script only adds the live filter.

import { useId, useMemo, useState, type ReactNode } from 'react';
import { Plus, Search, X } from 'lucide-react';
import { Reveal } from '@/components/motion/Reveal';
import { cn } from '@/lib/cn';

export type FaqExplorerItem = { id: string; question: string; paragraphs: string[] };
export type FaqExplorerGroup = { id: string; label: string; items: FaqExplorerItem[] };

export type FaqExplorerLabels = {
  topics: string;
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
  /** One short handwritten phrase under the topic list (desktop only). */
  note?: string;
  /** Link shown with the "nothing matches" message. */
  askLink: ReactNode;
};

/** Lower case, accents removed, so "sante" finds "santé". */
function fold(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();
}

export function FaqExplorer({ groups, labels, note, askLink }: Props) {
  const [query, setQuery] = useState('');
  const inputId = useId();
  const statusId = useId();

  // Searchable text is prepared once, not on every keystroke.
  const index = useMemo(
    () => new Map(groups.flatMap((g) => g.items.map((item) => [item.id, fold(`${item.question} ${item.paragraphs.join(' ')}`)] as const))),
    [groups],
  );

  const needle = fold(query.trim());
  const visible = useMemo(() => {
    if (!needle) return groups;
    const words = needle.split(/\s+/);
    return groups
      .map((g) => ({ ...g, items: g.items.filter((item) => words.every((w) => index.get(item.id)?.includes(w))) }))
      .filter((g) => g.items.length > 0);
  }, [groups, index, needle]);

  const count = visible.reduce((sum, g) => sum + g.items.length, 0);
  const countText = labels.counts[Math.min(count, labels.counts.length - 1)] ?? '';

  return (
    <div className="grid grid-cols-1 gap-x-12 gap-y-8 lg:grid-cols-12">
      <aside className="min-w-0 lg:sticky lg:top-28 lg:col-span-4 lg:self-start">
        <label htmlFor={inputId} className="block text-[0.95rem] font-semibold text-ink">
          {labels.searchLabel}
        </label>
        <div className="relative mt-2">
          <Search aria-hidden className="pointer-events-none absolute left-3.5 top-1/2 size-[1.15rem] -translate-y-1/2 text-ink/50" strokeWidth={1.75} />
          <input
            id={inputId}
            type="search"
            inputMode="search"
            enterKeyHint="search"
            autoComplete="off"
            spellCheck={false}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={labels.searchPlaceholder}
            aria-describedby={statusId}
            className="h-12 w-full appearance-none rounded-[10px] border border-ink/25 bg-paper pl-11 pr-12 text-base text-ink transition-colors placeholder:text-ink/45 hover:border-ink/45 focus:border-teal focus:outline-2 focus:outline-offset-2 focus:outline-teal [&::-webkit-search-cancel-button]:hidden"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label={labels.clear}
              className="absolute right-0.5 top-1/2 flex size-11 -translate-y-1/2 items-center justify-center rounded-[10px] text-ink/60 transition-colors hover:text-ink focus-visible:outline-teal"
            >
              <X aria-hidden className="size-[1.1rem]" />
            </button>
          )}
        </div>
        <p id={statusId} role="status" aria-live="polite" className="mt-2 min-h-5 text-sm text-ink/60">
          {needle ? countText : ''}
        </p>

        {visible.length > 0 && (
          <nav aria-label={labels.topics} className="mt-4 lg:mt-7">
            <p className="eyebrow hidden !text-teal lg:block">{labels.topics}</p>
            {/* A swipe row on phones, a numbered list beside the answers on desktop. */}
            <ul className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] lg:mx-0 lg:mt-3 lg:block lg:overflow-visible lg:px-0 lg:pb-0 [&::-webkit-scrollbar]:hidden">
              {visible.map((group, i) => (
                <li key={group.id} className="shrink-0 lg:border-b lg:border-ink/15">
                  <a
                    href={`#${group.id}`}
                    className="group/topic flex min-h-11 items-center gap-3 rounded-[10px] border border-ink/20 px-4 text-[0.95rem] font-semibold text-ink transition-colors hover:border-teal hover:text-teal focus-visible:outline-teal lg:min-h-12 lg:rounded-none lg:border-0 lg:px-0 lg:text-base"
                  >
                    <span aria-hidden className="hidden w-7 font-display text-lg font-normal tabular-nums text-teal/60 lg:block">
                      {String(i + 1).padStart(2, '0')}
                    </span>
                    <span className="lg:flex-1 lg:transition-transform lg:duration-300 lg:group-hover/topic:translate-x-1">{group.label}</span>
                    <span aria-hidden className="text-sm font-normal tabular-nums text-ink/50">
                      {group.items.length}
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        )}

        {note && (
          <p aria-hidden className="mt-8 hidden -rotate-2 font-script text-[1.9rem] leading-none text-teal lg:block">
            {note}
          </p>
        )}
      </aside>

      <div className="min-w-0 lg:col-span-8">
        {visible.length === 0 ? (
          <div className="rounded-[14px] border border-ink/15 bg-sand p-6 sm:p-8">
            <p className="font-display text-2xl leading-snug text-ink">{labels.none.replace('{query}', query.trim())}</p>
            <p className="mt-2 text-ink/75">{labels.noneHint}</p>
            <div className="mt-5">{askLink}</div>
          </div>
        ) : (
          <div className="space-y-12 lg:space-y-16">
            {visible.map((group) => (
              <Reveal as="section" key={group.id} id={group.id} className="scroll-mt-28">
                <h2 className="text-[clamp(1.6rem,3vw,2.25rem)] leading-tight text-ink">{group.label}</h2>
                <div className="mt-4 border-t border-ink/20">
                  {group.items.map((item) => (
                    <details key={item.id} className="group/faq border-b border-ink/15">
                      <summary className="flex min-h-14 cursor-pointer list-none items-start justify-between gap-5 py-4 text-ink transition-colors hover:text-teal focus-visible:outline-teal [&::-webkit-details-marker]:hidden">
                        <h3 className="font-sans text-[1.0625rem] font-semibold leading-snug tracking-normal sm:text-[1.125rem]">
                          {item.question}
                        </h3>
                        <span
                          aria-hidden
                          className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full border border-ink/25 text-teal transition-transform duration-300 ease-out-soft group-open/faq:rotate-45"
                        >
                          <Plus className="size-4" />
                        </span>
                      </summary>
                      <div className="max-w-[68ch] space-y-4 pb-7 pr-2 text-[1.0625rem] leading-relaxed text-ink/80 motion-safe:group-open/faq:animate-[rise-in_0.5s_cubic-bezier(0.22,1,0.36,1)_both] sm:pr-10">
                        {item.paragraphs.map((paragraph, i) => (
                          <p key={i} className={cn('whitespace-pre-line', i === 0 && 'text-ink/90')}>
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
      </div>
    </div>
  );
}
