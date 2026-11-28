// Safari Packages: the full catalogue. Every filter lives in the URL, so a filtered view can be shared,
// bookmarked and used without JavaScript.

import type { Metadata } from 'next';
import type { ServiceLine } from '@prisma/client';
import { notFound } from 'next/navigation';
import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { routing } from '@/i18n/routing';
import { ArrowRight, SlidersHorizontal, X } from 'lucide-react';
import { Link, redirect } from '@/i18n/navigation';
import { listCategories, listDestinations, listPackages } from '@/lib/catalog';
import { DIFFICULTY_KEYS, SERVICE_LINE_KEYS, TRAVEL_STYLE_KEYS, formatDuration } from '@/lib/format';
import { PHOTOS, type PhotoName, type VideoName } from '@/lib/media';
import { absoluteUrl, breadcrumbLd, buildMetadata, localizedPath } from '@/lib/seo';
import { cn } from '@/lib/cn';
import { PackageCard } from '@/components/catalog/PackageCard';
import { PageHero } from '@/components/media/PageHero';
import { Photo } from '@/components/media/Photo';
import { Reveal } from '@/components/motion/Reveal';
import { RevealImage } from '@/components/motion/RevealImage';
import { JsonLd } from '@/components/seo/JsonLd';
import { Breadcrumbs } from '@/components/site/Breadcrumbs';
import { ButtonLink } from '@/components/site/ButtonLink';
import { QuoteBand } from '@/components/site/QuoteBand';
import { Section } from '@/components/site/Section';
import { FilterForm } from '@/components/tours/FilterForm';
import { Pagination } from '@/components/tours/Pagination';
import { SERVICE_LINES, countNarrowing, parseTourQuery, tourHref, tourPath, type RawParams, type TourQuery } from '@/components/tours/query';

type Props = { params: Promise<{ locale: string }>; searchParams: Promise<RawParams> };

type HeroMedia = { photo: PhotoName; clips?: readonly VideoName[]; portraitClip?: VideoName; imageClassName?: string };

// The hero follows the chosen trip type. There is no Kilimanjaro footage, so that one stays a photograph.
const HERO: Record<ServiceLine | 'ALL', HeroMedia> = {
  ALL: { photo: 'safari-vehicle-grass', clips: ['savannah-aerial', 'zebras', 'zanzibar-coast'], portraitClip: 'elephant-portrait' },
  SAFARI: { photo: 'lion-pride', clips: ['lioness-walk', 'giraffe', 'zebras'], portraitClip: 'elephant-portrait' },
  KILIMANJARO: { photo: 'kili-hikers', imageClassName: 'object-[50%_40%]' },
  ZANZIBAR: { photo: 'zanzibar-aerial-boat', clips: ['zanzibar-coast'] },
  CULTURAL_ADVENTURE: { photo: 'serengeti-balloons' },
  DAY_TRIP: { photo: 'kili-giraffes', imageClassName: 'object-[50%_35%]' },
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
    image: PHOTOS[HERO[key].photo].src,
    imageAlt: PHOTOS[HERO[key].photo].alt,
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

  const [t, m, nav, c, categories, destinations] = await Promise.all([
    getTranslations('packages.list'),
    getTranslations('meta'),
    getTranslations('nav'),
    getTranslations('common'),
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
  const hero = HERO[key];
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
  // On the first page the leading trip gets the wide card; the invitation to plan something else sits mid-grid.
  const lead = page === 1 && items.length >= 3;
  const tailorAt = Math.min(5, items.length);
  const action = localizedPath(locale, '/tours');

  const cards = items.map((pkg, i) => {
    const wide = lead && i === 0;
    return (
      <Reveal as="li" key={pkg.id} delay={(i % 3) * 80} className={cn(wide && 'sm:col-span-2')}>
        <PackageCard
          package={pkg}
          layout={wide ? 'wide' : 'tall'}
          heading="h3"
          priority={i === 0}
          durationLabel={formatDuration(pkg.durationDays, pkg.durationNights, locale)}
          typeLabel={m(SERVICE_LINE_KEYS[pkg.serviceLine])}
          difficultyLabel={pkg.difficulty ? m(DIFFICULTY_KEYS[pkg.difficulty]) : undefined}
          fromLabel={m('from')}
          quoteLabel={m('requestQuote')}
          locale={locale}
          sizes={wide ? '(min-width: 1024px) 62vw, 92vw' : '(min-width: 1024px) 31vw, (min-width: 640px) 46vw, 92vw'}
          className={cn('max-sm:!aspect-[4/3]', wide && 'lg:!aspect-auto')}
        />
      </Reveal>
    );
  });
  const tiles = [
    ...cards.slice(0, tailorAt),
    <TailorTile key="tailor" note={t('tailor.note')} title={t('tailor.title')} body={t('tailor.body')} cta={t('tailor.cta')} />,
    ...cards.slice(tailorAt),
  ];

  const crumbs = [{ label: m('breadcrumbHome'), href: '/' }, { label: nav('tours') }];

  return (
    <>
      <JsonLd
        data={breadcrumbLd([
          { name: m('breadcrumbHome'), url: absoluteUrl(locale, '/') },
          { name: nav('tours'), url: absoluteUrl(locale, '/tours') },
        ])}
      />

      <PageHero
        photo={hero.photo}
        imageClassName={hero.imageClassName}
        clips={hero.clips}
        portraitClip={hero.portraitClip}
        pauseLabel={c('video.pause')}
        playLabel={c('video.play')}
        eyebrow={t('eyebrow')}
        title={title}
        intro={t(`intros.${key}`)}
        note={t('note')}
        breadcrumb={<Breadcrumbs items={crumbs} />}
      />

      <Section tone="paper" space="md" labelledBy="trips-heading">
        {/* Trip type: plain links, so they work everywhere and each one is a shareable URL. */}
        <nav aria-label={t('typesLabel')} className="rail-track -mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
          <ul className="flex w-max items-end gap-x-7 border-b border-ink/15 sm:w-full sm:flex-wrap lg:gap-x-9">
            {[undefined, ...SERVICE_LINES].map((line) => {
              const active = query.type === line;
              return (
                <li key={line ?? 'all'}>
                  <Link
                    href={tourHref({ type: line })}
                    aria-current={active ? 'page' : undefined}
                    className={cn(
                      '-mb-px inline-flex min-h-12 items-center whitespace-nowrap border-b-2 font-display text-[1.3rem] transition-colors focus-visible:outline-teal lg:text-[1.5rem]',
                      active ? 'border-teal text-ink' : 'border-transparent text-ink/55 hover:border-ink/30 hover:text-ink',
                    )}
                  >
                    {line ? m(SERVICE_LINE_KEYS[line]) : t('allTypes')}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        {/* Filters: a row from tablet up, a collapsible panel on phones. */}
        <div className="mt-7 hidden md:block">
          <FilterForm idPrefix="wide" action={action} query={query} categories={categories} destinations={destinations} layout="row" />
        </div>
        <details className="group mt-5 rounded-[14px] border border-ink/15 bg-sand/70 md:hidden">
          <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-4 font-semibold text-ink [&::-webkit-details-marker]:hidden">
            <span className="flex items-center gap-2.5">
              <SlidersHorizontal aria-hidden className="size-4 text-teal" />
              {t('filters.toggle')}
            </span>
            <span className="flex items-center gap-3 text-sm font-normal text-ink/65">
              {narrowing > 0 && t('filters.activeCount', { count: narrowing })}
              <span aria-hidden className="text-xl leading-none text-teal transition-transform duration-300 group-open:rotate-45">
                +
              </span>
            </span>
          </summary>
          <div className="border-t border-ink/12 p-4">
            <FilterForm idPrefix="phone" action={action} query={query} categories={categories} destinations={destinations} layout="stack" />
          </div>
        </details>

        <div className="mt-8 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-3 lg:mt-10">
          <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
            <h2 id="trips-heading" className="text-[1.9rem] leading-none text-ink lg:text-[2.25rem]">
              {t('count', { count: total })}
            </h2>
            {total > items.length && items.length > 0 && <p className="text-sm text-ink/65">{t('range', { from, to, total })}</p>}
          </div>

          {chips.length > 0 && (
            <ul aria-label={t('filters.activeLabel')} className="flex flex-wrap items-center gap-2">
              {chips.map((chip) => (
                <li key={chip.id}>
                  <Link
                    href={tourHref(chip.without)}
                    aria-label={t('filters.remove', { label: chip.label })}
                    className="group/chip inline-flex min-h-11 items-center gap-2 rounded-[8px] border border-teal/30 bg-teal/8 pl-3 pr-2 text-sm font-semibold text-teal transition-colors hover:border-teal hover:bg-teal/15 focus-visible:outline-teal"
                  >
                    {chip.label}
                    <X aria-hidden className="size-3.5 opacity-70 group-hover/chip:opacity-100" />
                  </Link>
                </li>
              ))}
              <li>
                <Link
                  href={tourHref({ type: query.type })}
                  className="inline-flex min-h-11 items-center px-1.5 text-sm font-semibold text-ink/70 underline decoration-ink/30 underline-offset-4 hover:text-ink hover:decoration-ink focus-visible:outline-teal"
                >
                  {t('filters.clearAll')}
                </Link>
              </li>
            </ul>
          )}
        </div>

        {items.length > 0 ? (
          <>
            <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6">{tiles}</ul>
            <Pagination query={query} page={page} pageCount={pageCount} />
          </>
        ) : (
          <div className="mt-8 grid items-center gap-x-12 gap-y-8 lg:grid-cols-12">
            <RevealImage from="left" className="aspect-[16/10] rounded-[14px] lg:col-span-6 lg:aspect-[5/4]">
              <Photo name="safari-vehicle-road" fill sizes="(min-width: 1024px) 46vw, 92vw" />
            </RevealImage>
            <div className="lg:col-span-5 lg:col-start-8">
              <h3 className="text-[clamp(1.8rem,3.6vw,2.6rem)] leading-[1.06] text-ink">{t('empty.title')}</h3>
              <p className="mt-4 max-w-[46ch] text-[1.0625rem] leading-relaxed text-ink/75">{t('empty.body')}</p>
              <div className="mt-7 flex flex-wrap gap-3">
                <ButtonLink href={tourHref({})} tone="paper">
                  {t('empty.clear')}
                </ButtonLink>
                <ButtonLink href="/plan-your-trip" tone="paper" variant="secondary">
                  {t('empty.plan')}
                </ButtonLink>
              </div>
            </div>
          </div>
        )}
      </Section>

      <QuoteBand photo={key === 'KILIMANJARO' ? 'kili-camp-tent' : key === 'ZANZIBAR' ? 'dhow-sunset' : 'giraffe-golden'} />
    </>
  );
}

function TailorTile({ note, title, body, cta }: { note: string; title: string; body: string; cta: string }) {
  return (
    <li className="relative isolate overflow-hidden rounded-[14px] border border-teal/25 bg-sand">
      <div aria-hidden className="contour-lines absolute inset-0 -z-10" />
      <Link href="/plan-your-trip" className="group flex h-full flex-col justify-between gap-8 p-6 focus-visible:outline-teal lg:p-7">
        <p className="-rotate-2 self-start font-script text-[1.7rem] leading-none text-teal">{note}</p>
        <span>
          <span className="block font-display text-[1.6rem] leading-[1.1] text-ink">{title}</span>
          <span className="mt-3 block text-[0.95rem] leading-relaxed text-ink/75">{body}</span>
          <span className="mt-5 inline-flex items-center gap-2 border-b border-teal/40 pb-0.5 font-semibold text-teal transition-colors group-hover:border-teal">
            {cta}
            <ArrowRight aria-hidden className="size-4 transition-transform duration-300 group-hover:translate-x-1" />
          </span>
        </span>
      </Link>
    </li>
  );
}
