// The catalogue filters, on a paper surface. Rendered twice by the page: in a row on wide screens and inside a
// collapsible panel on phones (idPrefix keeps the label ids apart).

import { useTranslations } from 'next-intl';
import { ChevronDown, Search } from 'lucide-react';
import type { CategoryData, DestinationCardData } from '@/lib/catalog';
import { DIFFICULTY_KEYS, SERVICE_LINE_KEYS, TRAVEL_STYLE_KEYS } from '@/lib/format';
import { cn } from '@/lib/cn';
import { FilterFormShell } from './FilterFormShell';
import { DIFFICULTIES, SERVICE_LINES, TRAVEL_STYLES, tourPath, type TourQuery } from './query';

const CONTROL =
  'h-12 w-full rounded-[10px] border border-ink/20 bg-paper text-[0.95rem] text-ink transition-colors placeholder:text-ink/45 hover:border-ink/45 focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/25';

type Option = { value: string; label: string };
type OptionGroup = { label: string; options: Option[] };

function Field({ id, label, children, className }: { id: string; label: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-[0.8125rem] font-semibold text-ink/70">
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
      <select id={id} name={name} defaultValue={value} className={cn(CONTROL, 'appearance-none truncate pl-3.5 pr-9')}>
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
      <ChevronDown aria-hidden className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-ink/55" />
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

  return (
    <FilterFormShell
      key={tourPath(query)}
      action={action}
      label={t('title')}
      className={cn('grid gap-x-3 gap-y-4', row ? 'grid-cols-12 items-end' : 'grid-cols-2')}
    >
      {query.type && <input type="hidden" name="type" value={query.type.toLowerCase()} />}

      <Field id={id('q')} label={t('search')} className={row ? 'col-span-12 lg:col-span-3' : 'col-span-2'}>
        <div className="relative">
          <Search aria-hidden className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-ink/50" />
          <input
            id={id('q')}
            name="q"
            type="search"
            defaultValue={query.q ?? ''}
            placeholder={t('searchPlaceholder')}
            maxLength={80}
            enterKeyHint="search"
            className={cn(CONTROL, 'pl-10 pr-3.5')}
          />
        </div>
      </Field>

      {destinations.length > 0 && (
        <Field id={id('destination')} label={t('destination')} className={row ? 'col-span-3 lg:col-span-2' : 'col-span-2'}>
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
        <Field id={id('category')} label={t('category')} className={row ? 'col-span-3 lg:col-span-2' : 'col-span-2'}>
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

      <Field id={id('difficulty')} label={t('difficulty')} className={row ? 'col-span-3 lg:col-span-2' : 'col-span-1'}>
        <Select
          id={id('difficulty')}
          name="difficulty"
          value={query.difficulty?.toLowerCase() ?? ''}
          anyLabel={t('anyDifficulty')}
          options={DIFFICULTIES.map((d) => ({ value: d.toLowerCase(), label: m(DIFFICULTY_KEYS[d]) }))}
        />
      </Field>

      <Field id={id('style')} label={t('style')} className={row ? 'col-span-3 lg:col-span-2' : 'col-span-1'}>
        <Select
          id={id('style')}
          name="style"
          value={query.style?.toLowerCase() ?? ''}
          anyLabel={t('anyStyle')}
          options={TRAVEL_STYLES.map((s) => ({ value: s.toLowerCase(), label: m(TRAVEL_STYLE_KEYS[s]) }))}
        />
      </Field>

      <div className={row ? 'col-span-12 lg:col-span-1' : 'col-span-2'}>
        <button
          id={id('apply')}
          type="submit"
          className={cn(
            'inline-flex h-12 w-full items-center justify-center gap-2 rounded-[10px] bg-teal px-4 text-[0.95rem] font-semibold text-paper transition-colors hover:bg-forest focus-visible:outline-teal',
            row && 'lg:px-0',
          )}
        >
          <Search aria-hidden className={cn('size-4', row ? 'hidden lg:block' : 'hidden')} />
          <span className={cn(row && 'lg:sr-only')}>{t('apply')}</span>
        </button>
      </div>
    </FilterFormShell>
  );
}
