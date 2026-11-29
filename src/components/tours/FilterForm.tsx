// The catalogue filters, on a light surface. The page renders them twice: as one slim bar from tablets up
// ("row") and inside the bottom sheet on phones ("stack"); idPrefix keeps the label ids apart.

import { useTranslations } from 'next-intl';
import { ChevronDown, Search } from 'lucide-react';
import { Link } from '@/i18n/navigation';
import type { CategoryData, DestinationCardData } from '@/lib/catalog';
import { DIFFICULTY_KEYS, SERVICE_LINE_KEYS, TRAVEL_STYLE_KEYS } from '@/lib/format';
import { cn } from '@/lib/cn';
import { FilterFormShell } from './FilterFormShell';
import { DIFFICULTIES, SERVICE_LINES, TRAVEL_STYLES, countNarrowing, tourHref, tourPath, type TourQuery } from './query';

const CONTROL =
  'h-11 w-full rounded-full border border-ink/12 bg-paper text-[0.94rem] text-ink transition-colors placeholder:text-ink/45 hover:border-ink/35 focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/25';

type Option = { value: string; label: string };
type OptionGroup = { label: string; options: Option[] };

function Field({ id, label, hideLabel, children, className }: { id: string; label: string; hideLabel: boolean; children: React.ReactNode; className?: string }) {
  return (
    <div className={className}>
      <label htmlFor={id} className={hideLabel ? 'sr-only' : 'mb-1.5 block text-[0.8125rem] font-semibold text-ink/70'}>
        {label}
      </label>
      {children}
    </div>
  );
}

function Select({
  id,
  name,
  value,
  anyLabel,
  options,
  groups,
}: {
  id: string;
  name: string;
  value: string;
  anyLabel: string;
  options?: Option[];
  groups?: OptionGroup[];
}) {
  return (
    <div className="relative">
      <select id={id} name={name} defaultValue={value} className={cn(CONTROL, 'appearance-none truncate pl-4 pr-9')}>
        <option value="">{anyLabel}</option>
        {options?.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
        {groups?.map((group) => (
          <optgroup key={group.label} label={group.label}>
            {group.options.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </optgroup>
        ))}
      </select>
      <ChevronDown aria-hidden className="pointer-events-none absolute right-3.5 top-1/2 size-4 -translate-y-1/2 text-ink/55" strokeWidth={1.75} />
    </div>
  );
}

type Props = {
  idPrefix: string;
  /** Form target with its language prefix, for visitors without JavaScript. */
  action: string;
  query: TourQuery;
  categories: CategoryData[];
  destinations: DestinationCardData[];
  layout: 'row' | 'stack';
};

export function FilterForm({ idPrefix, action, query, categories, destinations, layout }: Props) {
  const t = useTranslations('packages.list.filters');
  const m = useTranslations('meta');
  const row = layout === 'row';

  // Only categories that have a trip in them; when a trip type is chosen, only that type's categories.
  const usable = categories.filter((c) => c.packageCount > 0 && (!query.type || c.serviceLine === query.type));
  const categoryGroups: OptionGroup[] = SERVICE_LINES.map((line) => ({
    label: m(SERVICE_LINE_KEYS[line]),
    options: usable.filter((c) => c.serviceLine === line).map((c) => ({ value: c.slug, label: c.name })),
  })).filter((group) => group.options.length > 0);
  const flatCategories = categoryGroups.length === 1 ? categoryGroups[0].options : undefined;

  const id = (name: string) => `${idPrefix}-${name}`;
  // In the bar the search box takes the first line with the button until there is room for one line (xl).
  const selectClass = row ? 'order-3 min-w-0 flex-1 basis-[22%] xl:order-2 xl:basis-0' : 'col-span-2';
  const half = row ? selectClass : 'col-span-1';
  const narrowing = countNarrowing(query);

  return (
    <FilterFormShell
      key={tourPath(query)}
      action={action}
      label={t('title')}
      className={cn(
        row
          ? 'flex flex-wrap items-center gap-2 rounded-[26px] border border-ink/8 bg-sand/60 p-2 xl:flex-nowrap xl:rounded-full'
          : 'grid grid-cols-2 gap-x-3 gap-y-4',
      )}
    >
      {query.type && <input type="hidden" name="type" value={query.type.toLowerCase()} />}

      <Field id={id('q')} label={t('search')} hideLabel={row} className={row ? 'order-1 min-w-0 flex-1 basis-[70%] xl:basis-0 xl:flex-[1.5]' : 'col-span-2'}>
        <div className="relative">
          <Search aria-hidden className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-ink/50" strokeWidth={1.75} />
          <input
            id={id('q')}
            name="q"
            type="search"
            defaultValue={query.q ?? ''}
            placeholder={t('searchPlaceholder')}
            maxLength={80}
            enterKeyHint="search"
            className={cn(CONTROL, 'pl-10 pr-4')}
          />
        </div>
      </Field>

      {destinations.length > 0 && (
        <Field id={id('destination')} label={t('destination')} hideLabel={row} className={selectClass}>
          <Select
            id={id('destination')}
            name="destination"
            value={query.destination ?? ''}
            anyLabel={t('anyDestination')}
            options={destinations.map((d) => ({ value: d.slug, label: d.name }))}
          />
        </Field>
      )}

      {categoryGroups.length > 0 && (
        <Field id={id('category')} label={t('category')} hideLabel={row} className={selectClass}>
          <Select
            id={id('category')}
            name="category"
            value={query.category ?? ''}
            anyLabel={t('anyCategory')}
            options={flatCategories}
            groups={flatCategories ? undefined : categoryGroups}
          />
        </Field>
      )}

      <Field id={id('difficulty')} label={t('difficulty')} hideLabel={row} className={half}>
        <Select
          id={id('difficulty')}
          name="difficulty"
          value={query.difficulty?.toLowerCase() ?? ''}
          anyLabel={t('anyDifficulty')}
          options={DIFFICULTIES.map((d) => ({ value: d.toLowerCase(), label: m(DIFFICULTY_KEYS[d]) }))}
        />
      </Field>

      <Field id={id('style')} label={t('style')} hideLabel={row} className={half}>
        <Select
          id={id('style')}
          name="style"
          value={query.style?.toLowerCase() ?? ''}
          anyLabel={t('anyStyle')}
          options={TRAVEL_STYLES.map((s) => ({ value: s.toLowerCase(), label: m(TRAVEL_STYLE_KEYS[s]) }))}
        />
      </Field>

      {row ? (
        <button
          id={id('apply')}
          type="submit"
          className="order-2 inline-flex h-11 shrink-0 items-center justify-center rounded-full bg-teal px-5 text-[0.94rem] font-semibold text-paper transition-colors hover:bg-forest focus-visible:outline-teal xl:order-3"
        >
          {t('apply')}
        </button>
      ) : (
        // The sheet's own footer: it stays in reach while the fields scroll above it.
        <div className="sticky bottom-0 col-span-2 -mx-4 mt-1 flex items-center gap-3 border-t border-ink/10 bg-paper px-4 pb-[max(0.875rem,env(safe-area-inset-bottom))] pt-3">
          {narrowing > 0 && (
            <Link
              href={tourHref({ type: query.type })}
              scroll={false}
              className="inline-flex min-h-12 shrink-0 items-center px-2 text-[0.94rem] font-semibold text-ink/70 underline decoration-ink/25 underline-offset-4 hover:text-ink focus-visible:outline-teal"
            >
              {t('clearAll')}
            </Link>
          )}
          <button
            id={id('apply')}
            type="submit"
            className="inline-flex h-12 min-w-0 flex-1 items-center justify-center rounded-full bg-teal px-5 text-base font-semibold text-paper transition-colors hover:bg-forest focus-visible:outline-teal"
          >
            {t('apply')}
          </button>
        </div>
      )}
    </FilterFormShell>
  );
}
