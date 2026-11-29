// Safari Packages: the full catalogue. Every filter lives in the URL, so a filtered view can be shared,
// bookmarked and used without JavaScript.

import type { Metadata } from 'next';
import type { ServiceLine } from '@prisma/client';
import { notFound } from 'next/navigation';
import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { routing } from '@/i18n/routing';
import { X } from 'lucide-react';
import { Link, redirect } from '@/i18n/navigation';
import { listCategories, listDestinations, listPackages } from '@/lib/catalog';
import { DIFFICULTY_KEYS, SERVICE_LINE_KEYS, TRAVEL_STYLE_KEYS, formatDuration } from '@/lib/format';
import { PHOTOS, type PhotoName } from '@/lib/media';
import { absoluteUrl, breadcrumbLd, buildMetadata, localizedPath } from '@/lib/seo';
import { cn } from '@/lib/cn';
import { PackageCard } from '@/components/catalog/PackageCard';
import { PageHero } from '@/components/media/PageHero';
import { Reveal } from '@/components/motion/Reveal';
import { JsonLd } from '@/components/seo/JsonLd';
import { Breadcrumbs } from '@/components/site/Breadcrumbs';
import { ButtonLink } from '@/components/site/ButtonLink';
import { QuoteBand } from '@/components/site/QuoteBand';
import { FilterForm } from '@/components/tours/FilterForm';
import { FilterSheet } from '@/components/tours/FilterSheet';
import { Pagination } from '@/components/tours/Pagination';
import styles from '@/components/tours/tours.module.css';
import { SERVICE_LINES, countNarrowing, parseTourQuery, tourHref, tourPath, type RawParams, type TourQuery } from '@/components/tours/query';
import { CHIP, CHIP_OFF, CHIP_ON, QUIET } from '@/components/tours/ui';

type Props = { params: Promise<{ locale: string }>; searchParams: Promise<RawParams> };

// The page opens with words only, so the trips themselves are on the first screen. These photographs are the
// share image of each trip type.
const SHARE_PHOTO: Record<ServiceLine | 'ALL', PhotoName> = {
  ALL: 'safari-vehicle-grass',
  SAFARI: 'lion-pride',
  KILIMANJARO: 'kili-hikers',
  ZANZIBAR: 'zanzibar-aerial-boat',
  CULTURAL_ADVENTURE: 'serengeti-balloons',
  DAY_TRIP: 'kili-giraffes',
};

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const query = parseTourQuery(await searchParams);
  const t = await getTranslations({ locale, namespace: 'packages.list' });
  const key = query.type ?? 'ALL';
  const narrowed = countNarrowing(query) > 0;

  // Narrowed views are endless combinations of the same trips: they point at the plain listing and stay out of the index.
  const base = buildMetadata({
    locale,
    path: tourPath({ type: query.type, page: narrowed ? 1 : query.page }),
    title: query.page > 1 ? `${t(`metaTitles.${key}`)} (${t('pageSuffix', { page: query.page })})` : t(`metaTitles.${key}`),
    description: t(`metaDescriptions.${key}`),
    image: PHOTOS[SHARE_PHOTO[key]].src,
    imageAlt: PHOTOS[SHARE_PHOTO[key]].alt,
    noindex: narrowed,
  });
  if (narrowed) return base;

  const { pageCount } = await listPackages({ serviceLine: query.type, page: query.page });
  const at = (page: number) => absoluteUrl(locale, tourPath({ type: query.type, page }));
  return {
    ...base,
    pagination: {
      previous: query.page > 1 && query.page <= pageCount ? at(query.page - 1) : null,
      next: query.page < pageCount ? at(query.page + 1) : null,
    },
  };
}

export default async function ToursPage({ params, searchParams }: Props) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const raw = parseTourQuery(await searchParams);

  const [t, m, nav, categories, destinations] = await Promise.all([
    getTranslations('packages.list'),
    getTranslations('meta'),
    getTranslations('nav'),
    listCategories(),
    listDestinations(),
  ]);

  // Slugs that match nothing are dropped rather than shown as a filter with no name.
  const category = categories.find((item) => item.slug === raw.category);
  const destination = destinations.find((item) => item.slug === raw.destination);
  const query: TourQuery = {
    ...raw,
    category: category?.slug,
    destination: destination?.slug,
    // A category belongs to one trip type, so the two can never disagree.
    type: category ? category.serviceLine : raw.type,
  };

  const { items, total, page, pageCount } = await listPackages({
    serviceLine: query.type,
    categorySlug: query.category,
    destinationSlug: query.destination,
    difficulty: query.difficulty,
    travelStyle: query.style,
    q: query.q,
    page: query.page,
  });

  // A page number past the end is not a page. With filters on, go back to their first page (the filters are
  // still worth showing); the plain catalogue has no such page at all.
  if (query.page > 1 && query.page > pageCount) {
    if (countNarrowing(query) > 0) redirect({ href: tourHref({ ...query, page: 1 }), locale });
    notFound();
  }

  const key = query.type ?? 'ALL';
  const title = t(`titles.${key}`);
  const narrowing = countNarrowing(query);

  const chips: Array<{ id: string; label: string; without: TourQuery }> = [];
  if (category) chips.push({ id: 'category', label: category.name, without: { ...query, category: undefined, page: 1 } });
  if (destination) chips.push({ id: 'destination', label: destination.name, without: { ...query, destination: undefined, page: 1 } });
  if (query.difficulty) {
    chips.push({ id: 'difficulty', label: m(DIFFICULTY_KEYS[query.difficulty]), without: { ...query, difficulty: undefined, page: 1 } });
  }
  if (query.style) chips.push({ id: 'style', label: m(TRAVEL_STYLE_KEYS[query.style]), without: { ...query, style: undefined, page: 1 } });
  if (query.q) chips.push({ id: 'q', label: `“${query.q}”`, without: { ...query, q: undefined, page: 1 } });

  const perPage = 12;
  const from = (page - 1) * perPage + 1;
  const to = from + items.length - 1;
  const action = localizedPath(locale, '/tours');

  const crumbs = [{ label: m('breadcrumbHome'), href: '/' }, { label: nav('tours') }];

  return (
    <>
      <JsonLd
        data={breadcrumbLd([
          { name: m('breadcrumbHome'), url: absoluteUrl(locale, '/') },
          { name: nav('tours'), url: absoluteUrl(locale, '/tours') },
        ])}
      />

      <PageHero eyebrow={t('eyebrow')} title={title} intro={t(`intros.${key}`)} breadcrumb={<Breadcrumbs items={crumbs} />} className="!pb-4 md:!pb-5" />

      <section aria-labelledby="trips-heading" className="column pb-4">
        {/* Phones: one slim bar that stays under the header, the Filters button first and the trip types beside it.
            From tablets up the trip types are a plain row and the filters sit in a slim glass bar under them. */}
        <div
          className={cn(
            styles.bar,
            'sticky top-[calc(3.5rem+env(safe-area-inset-top,0px))] z-20 -mx-5 flex items-center gap-2 border-b border-white/10 bg-night/85 px-5 py-2 backdrop-blur-md',
            'md:static md:mx-0 md:border-0 md:bg-transparent md:p-0 md:backdrop-blur-none',
          )}
        >
          <div className="contents md:hidden">
            <FilterSheet
              label={t('filters.toggle')}
              title={t('filters.title')}
              closeLabel={t('filters.close')}
              count={narrowing}
              countLabel={t('filters.activeCount', { count: narrowing })}
            >
              <FilterForm idPrefix="phone" action={action} query={query} categories={categories} destinations={destinations} layout="stack" />
            </FilterSheet>
            <span aria-hidden className="h-5 w-px shrink-0 bg-mist/25" />
          </div>

          {/* Trip type: plain links, so they work everywhere and each one is a shareable URL. */}
          <nav aria-label={t('typesLabel')} className={cn(styles.fadeEnd, 'rail-track -mr-5 min-w-0 flex-1 overflow-x-auto pr-7 md:mr-0 md:overflow-visible md:pr-0 md:[mask-image:none]')}>
            <ul className="flex w-max items-center gap-1.5 py-1.5 md:w-auto md:flex-wrap md:py-0">
              {[undefined, ...SERVICE_LINES].map((line) => {
                const active = query.type === line;
                return (
                  <li key={line ?? 'all'}>
                    <Link href={tourHref({ type: line })} scroll={false} aria-current={active ? 'page' : undefined} className={cn(CHIP, active ? CHIP_ON : CHIP_OFF)}>
                      {line ? m(SERVICE_LINE_KEYS[line]) : t('allTypes')}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
        </div>

        <div className="mt-3 hidden md:block">
          <FilterForm idPrefix="wide" action={action} query={query} categories={categories} destinations={destinations} layout="row" />
        </div>

        <div className="mt-4 flex items-baseline justify-between gap-4 md:mt-5">
          <h2 id="trips-heading" className="font-display text-[1.375rem] leading-none text-paper on-world md:text-[1.5rem]">
            {t('count', { count: total })}
          </h2>
          {total > items.length && items.length > 0 && <p className="shrink-0 text-[0.8125rem] text-mist on-world">{t('range', { from, to, total })}</p>}
        </div>

        {chips.length > 0 && (
          <ul aria-label={t('filters.activeLabel')} className="mt-2.5 flex flex-wrap items-center gap-x-1.5 gap-y-2.5">
            {chips.map((chip) => (
              <li key={chip.id}>
                <Link
                  href={tourHref(chip.without)}
                  scroll={false}
                  aria-label={t('filters.remove', { label: chip.label })}
                  className={cn(CHIP, 'group/chip border-sun/55 bg-night/45 pr-2 text-paper hover:border-sun')}
                >
                  {chip.label}
                  <X aria-hidden className="size-3.5 text-sun opacity-80 group-hover/chip:opacity-100" strokeWidth={2} />
                </Link>
              </li>
            ))}
            <li>
              <Link href={tourHref({ type: query.type })} scroll={false} className={cn(QUIET, 'ml-1.5 on-world')}>
                {t('filters.clearAll')}
              </Link>
            </li>
          </ul>
        )}

        {items.length > 0 ? (
          <>
            {/* One card a row on phones, two on tablets, three on laptops, four on wide screens. */}
            <ul className="mt-3.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2 sm:gap-3 lg:grid-cols-3 xl:grid-cols-4">
              {items.map((pkg, i) => (
                <Reveal as="li" key={pkg.id} delay={(i % 4) * 60}>
                  <PackageCard
                    package={pkg}
                    heading="h3"
                    priority={i === 0}
                    durationLabel={formatDuration(pkg.durationDays, pkg.durationNights, locale)}
                    typeLabel={m(SERVICE_LINE_KEYS[pkg.serviceLine])}
                    difficultyLabel={pkg.difficulty ? m(DIFFICULTY_KEYS[pkg.difficulty]) : undefined}
                    fromLabel={m('from')}
                    quoteLabel={m('requestQuote')}
                    locale={locale}
                    sizes="(min-width: 1280px) 23vw, (min-width: 1024px) 30vw, (min-width: 640px) 46vw, 94vw"
                    // A shorter card on phones keeps one trip and the start of the next on a screen.
                    className="max-sm:!min-h-[16rem]"
                  />
                </Reveal>
              ))}
            </ul>
            <Pagination query={query} page={page} pageCount={pageCount} />
          </>
        ) : (
          <div className="glass mt-4 max-w-xl p-5 sm:p-6">
            <h3 className="font-display text-[1.25rem] leading-tight text-paper">{t('empty.title')}</h3>
            <p className="mt-2 text-[0.9375rem] leading-relaxed text-sand/85">{t('empty.body')}</p>
            <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2">
              <ButtonLink href={tourHref({})}>{t('empty.clear')}</ButtonLink>
              <Link href="/plan-your-trip" className={QUIET}>
                {t('empty.plan')}
              </Link>
            </div>
          </div>
        )}
      </section>

      {/* The closing panel carries the catalogue's own invitation: a trip does not have to be on this page. */}
      <QuoteBand
        photo={key === 'KILIMANJARO' ? 'kili-camp-tent' : key === 'ZANZIBAR' ? 'dhow-sunset' : 'giraffe-golden'}
        title={t('tailor.title')}
        intro={t('tailor.body')}
      />
    </>
  );
}
