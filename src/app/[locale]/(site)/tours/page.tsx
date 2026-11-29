// Safari Packages: the full catalogue. Every filter lives in the URL, so a filtered view can be shared,
// bookmarked and used without JavaScript.

import type { Metadata } from 'next';
import type { ServiceLine } from '@prisma/client';
import { notFound } from 'next/navigation';
import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { routing } from '@/i18n/routing';
import { ArrowRight, X } from 'lucide-react';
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
import { FilterSheet } from '@/components/tours/FilterSheet';
import { Pagination } from '@/components/tours/Pagination';
import styles from '@/components/tours/tours.module.css';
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
          sizes={wide ? '(min-width: 1024px) 40vw, (min-width: 640px) 48vw, 94vw' : '(min-width: 1024px) 30vw, (min-width: 640px) 46vw, 94vw'}
          // A shorter photo on phones keeps a card and the start of the next one on one screen.
          photoClassName="max-sm:aspect-[16/10]"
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

      <Section space="none" labelledBy="trips-heading" innerClassName="pb-8 md:pb-14 lg:pb-16">
        {/* Phones: one bar that stays under the header, the Filters button first and the trip types beside it.
            From tablets up the trip types open the sheet and the filters sit in a slim bar under them. */}
        <div
          className={cn(
            styles.bar,
            'sticky top-[calc(3.5rem+env(safe-area-inset-top,0px))] z-20 -mx-4 flex items-center gap-2 border-b border-ink/8 bg-paper px-4 py-2.5',
            'md:static md:mx-0 md:border-0 md:bg-transparent md:px-0 md:pb-0 md:pt-7 lg:pt-9',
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
            <span aria-hidden className="h-5 w-px shrink-0 bg-ink/12" />
          </div>

          {/* Trip type: plain links, so they work everywhere and each one is a shareable URL. */}
          <nav aria-label={t('typesLabel')} className={cn(styles.fadeEnd, 'rail-track -mr-4 min-w-0 flex-1 overflow-x-auto pr-6 md:mr-0 md:overflow-visible md:pr-0 md:[mask-image:none]')}>
            <ul className="flex w-max items-center gap-2 py-1 md:w-auto md:flex-wrap">
              {[undefined, ...SERVICE_LINES].map((line) => {
                const active = query.type === line;
                return (
                  <li key={line ?? 'all'}>
                    <Link
                      href={tourHref({ type: line })}
                      scroll={false}
                      aria-current={active ? 'page' : undefined}
                      className={cn('chip focus-visible:outline-teal md:!min-h-10 md:!px-[1.1rem] md:!text-[0.94rem]', active && 'chip-active')}
                    >
                      {line ? m(SERVICE_LINE_KEYS[line]) : t('allTypes')}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
        </div>

        <div className="mt-4 hidden md:block">
          <FilterForm idPrefix="wide" action={action} query={query} categories={categories} destinations={destinations} layout="row" />
        </div>

        <div className="mt-5 flex items-baseline justify-between gap-4 md:mt-9">
          <h2 id="trips-heading" className="text-[1.625rem] leading-none text-ink md:text-[2.125rem]">
            {t('count', { count: total })}
          </h2>
          {total > items.length && items.length > 0 && <p className="shrink-0 text-sm text-ink/60">{t('range', { from, to, total })}</p>}
        </div>

        {chips.length > 0 && (
          <ul aria-label={t('filters.activeLabel')} className="mt-3 flex flex-wrap items-center gap-2">
            {chips.map((chip) => (
              <li key={chip.id}>
                <Link
                  href={tourHref(chip.without)}
                  scroll={false}
                  aria-label={t('filters.remove', { label: chip.label })}
                  className="chip group/chip !gap-1.5 !border-teal/30 !bg-teal/8 !pr-2.5 !text-teal hover:!border-teal focus-visible:outline-teal"
                >
                  {chip.label}
                  <X aria-hidden className="size-3.5 opacity-70 group-hover/chip:opacity-100" strokeWidth={2} />
                </Link>
              </li>
            ))}
            <li>
              <Link
                href={tourHref({ type: query.type })}
                scroll={false}
                className="inline-flex min-h-11 items-center px-1.5 text-sm font-semibold text-ink/70 underline decoration-ink/25 underline-offset-4 hover:text-ink hover:decoration-ink focus-visible:outline-teal"
              >
                {t('filters.clearAll')}
              </Link>
            </li>
          </ul>
        )}

        {items.length > 0 ? (
          <>
            <ul className="mt-4 grid gap-4 sm:grid-cols-2 md:mt-6 lg:grid-cols-3 lg:gap-5">{tiles}</ul>
            <Pagination query={query} page={page} pageCount={pageCount} />
          </>
        ) : (
          <div className="mt-6 grid items-center gap-x-12 gap-y-6 md:mt-8 lg:grid-cols-12">
            <RevealImage from="left" className="aspect-[16/10] rounded-[20px] sm:rounded-card lg:col-span-6 lg:aspect-[5/4]">
              <Photo name="safari-vehicle-road" fill sizes="(min-width: 1024px) 46vw, 92vw" />
            </RevealImage>
            <div className="lg:col-span-5 lg:col-start-8">
              <h3 className="text-[clamp(1.5rem,3.4vw,2.5rem)] leading-[1.08] text-ink">{t('empty.title')}</h3>
              <p className="mt-3 max-w-[46ch] leading-relaxed text-ink/75 md:mt-4 md:text-[1.0625rem]">{t('empty.body')}</p>
              <div className="mt-6 flex flex-wrap gap-3">
                <ButtonLink href={tourHref({})} tone="paper" fullOnPhone>
                  {t('empty.clear')}
                </ButtonLink>
                <ButtonLink href="/plan-your-trip" tone="paper" variant="secondary" fullOnPhone>
                  {t('empty.plan')}
                </ButtonLink>
              </div>
            </div>
          </div>
        )}
      </Section>

      <Section tone="window">{t('window')}</Section>

      <QuoteBand photo={key === 'KILIMANJARO' ? 'kili-camp-tent' : key === 'ZANZIBAR' ? 'dhow-sunset' : 'giraffe-golden'} />
    </>
  );
}

function TailorTile({ note, title, body, cta }: { note: string; title: string; body: string; cta: string }) {
  return (
    <li className="relative isolate overflow-hidden rounded-[20px] border border-teal/15 bg-sand shadow-card sm:rounded-card">
      <div aria-hidden className="contour-lines absolute inset-0 -z-10" />
      <Link href="/plan-your-trip" className="group flex h-full flex-col justify-between gap-6 p-5 focus-visible:outline-teal sm:gap-8 sm:p-6 lg:p-7">
        <p className="-rotate-2 self-start font-script text-[1.6rem] leading-none text-teal">{note}</p>
        <span>
          <span className="block font-display text-[1.375rem] leading-[1.12] text-ink sm:text-[1.6rem]">{title}</span>
          <span className="mt-2.5 block text-[0.95rem] leading-relaxed text-ink/75">{body}</span>
          <span className="mt-4 inline-flex min-h-11 items-center gap-2 font-semibold text-teal">
            {cta}
            <ArrowRight aria-hidden className="size-4 transition-transform duration-300 group-hover:translate-x-1" strokeWidth={1.75} />
          </span>
        </span>
      </Link>
    </li>
  );
}
