// The catalogue filters, on the dark world. The page renders them twice: as one slim glass bar from tablets up
// ("row") and inside the bottom sheet on phones ("stack"); idPrefix keeps the label ids apart.

import { useTranslations } from 'next-intl';
import { ChevronDown, Search } from 'lucide-react';
import { Link } from '@/i18n/navigation';
import type { CategoryData, DestinationCardData } from '@/lib/catalog';
import { DIFFICULTY_KEYS, SERVICE_LINE_KEYS, TRAVEL_STYLE_KEYS } from '@/lib/format';
import { cn } from '@/lib/cn';
import { FilterFormShell } from './FilterFormShell';
import { DIFFICULTIES, SERVICE_LINES, TRAVEL_STYLES, countNarrowing, tourHref, tourPath, type TourQuery } from './query';
import { CONTROL, QUIET } from './ui';

type Option = { value: string; label: string };
type OptionGroup = { label: string; options: Option[] };

function Field({ id, label, hideLabel, children, className }: { id: string; label: string; hideLabel: boolean; children: React.ReactNode; className?: string }) {
  return (
    <div className={className}>
      <label htmlFor={id} className={hideLabel ? 'sr-only' : 'mb-1.5 block text-[0.75rem] font-semibold text-mist'}>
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
  height,
}: {
  id: string;
  name: string;
  value: string;
  anyLabel: string;
  options?: Option[];
  groups?: OptionGroup[];
  height: string;
}) {
  return (
    <div className="relative">
      <select id={id} name={name} defaultValue={value} className={cn(CONTROL, height, 'appearance-none truncate pl-3 pr-8')}>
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
      <ChevronDown aria-hidden className="pointer-events-none absolute right-2.5 top-1/2 size-4 -translate-y-1/2 text-mist" strokeWidth={1.75} />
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
  // Slim in the bar; a full 44px and 16px text in the phone sheet, where fingers do the work (and iOS does not zoom in).
  const height = row ? 'h-9' : 'h-11 !text-base';

  // Only categories that have a trip in them; when a trip type is chosen, only that type's categories.
  const usable = categories.filter((c) => c.packageCount > 0 && (!query.type || c.serviceLine === query.type));
  const categoryGroups: OptionGroup[] = SERVICE_LINES.map((line) => ({
    label: m(SERVICE_LINE_KEYS[line]),
    options: usable.filter((c) => c.serviceLine === line).map((c) => ({ value: c.slug, label: c.name })),
  })).filter((group) => group.options.length > 0);
  const flatCategories = categoryGroups.length === 1 ? categoryGroups[0].options : undefined;

  const id = (name: string) => `${idPrefix}-${name}`;
  // In the bar the search box takes the first line with the button until there is room for one line (lg).
  const selectClass = row ? 'order-3 min-w-0 flex-1 basis-[22%] lg:order-2 lg:basis-0' : 'col-span-2';
  const half = row ? selectClass : 'col-span-1';
  const narrowing = countNarrowing(query);

  return (
    <FilterFormShell
      key={tourPath(query)}
      action={action}
      label={t('title')}
      className={cn(
        row ? 'glass flex flex-wrap items-center gap-2 p-2 lg:flex-nowrap' : 'grid grid-cols-2 gap-x-3 gap-y-3.5',
      )}
    >
      {query.type && <input type="hidden" name="type" value={query.type.toLowerCase()} />}

      <Field id={id('q')} label={t('search')} hideLabel={row} className={row ? 'order-1 min-w-0 flex-1 basis-[70%] lg:basis-0 lg:flex-[1.5]' : 'col-span-2'}>
        <div className="relative">
          <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-mist" strokeWidth={1.75} />
          <input
            id={id('q')}
            name="q"
            type="search"
            defaultValue={query.q ?? ''}
            placeholder={t('searchPlaceholder')}
            maxLength={80}
            enterKeyHint="search"
            className={cn(CONTROL, height, 'pl-9 pr-3')}
          />
        </div>
      </Field>

      {destinations.length > 0 && (
        <Field id={id('destination')} label={t('destination')} hideLabel={row} className={selectClass}>
          <Select
            height={height}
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
            height={height}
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
          height={height}
          id={id('difficulty')}
          name="difficulty"
          value={query.difficulty?.toLowerCase() ?? ''}
          anyLabel={t('anyDifficulty')}
          options={DIFFICULTIES.map((d) => ({ value: d.toLowerCase(), label: m(DIFFICULTY_KEYS[d]) }))}
        />
      </Field>

      <Field id={id('style')} label={t('style')} hideLabel={row} className={half}>
        <Select
          height={height}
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
          className="cta order-2 shrink-0 px-1 lg:order-3"
        >
          {t('apply')}
        </button>
      ) : (
        // The sheet's own footer: it stays in reach while the fields scroll above it.
        <div className="sticky bottom-0 col-span-2 -mx-4 mt-1 flex items-center gap-4 border-t border-white/10 bg-deep px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-2.5">
          {narrowing > 0 && (
            <Link
              href={tourHref({ type: query.type })}
              scroll={false}
              className={cn(QUIET, 'shrink-0')}
            >
              {t('clearAll')}
            </Link>
          )}
          <button
            id={id('apply')}
            type="submit"
            className="cta min-w-0 flex-1"
          >
            {t('apply')}
          </button>
        </div>
      )}
    </FilterFormShell>
  );
}
