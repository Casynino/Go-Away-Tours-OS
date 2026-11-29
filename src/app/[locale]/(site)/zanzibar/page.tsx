// Zanzibar Holidays: a compact header with the coast clip, kinds of island holiday, a day on the island hour by hour,
// trips, safari and beach. Everything sits on the live world in small glass cards (docs/DESIGN.md, REVISION 3).

import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Plane } from 'lucide-react';
import { routing } from '@/i18n/routing';
import { listCategories, listDestinations, listPackages } from '@/lib/catalog';
import { PHOTOS, type PhotoName } from '@/lib/media';
import { absoluteUrl, breadcrumbLd, buildMetadata } from '@/lib/seo';
import { cn } from '@/lib/cn';
import { PageHero } from '@/components/media/PageHero';
import { Photo } from '@/components/media/Photo';
import { JsonLd } from '@/components/seo/JsonLd';
import { Breadcrumbs } from '@/components/site/Breadcrumbs';
import { QuoteBand } from '@/components/site/QuoteBand';
import { IslandDays, type IslandMoment } from '@/components/services/IslandDays';
import { ArrowLink, CategoryPhoto, EmptyTrips, Head, HeroActions, PhotoTile, ServiceMotion, TripRail, TwoTone, WorldLine, toursHref } from '@/components/services/shared';
import { H2, SWIPE_TO_GRID, tileCols } from '@/components/services/ui';

type Props = { params: Promise<{ locale: string }> };

const PATH = '/zanzibar';
const CAP = 9;

const WAY_PHOTOS: readonly PhotoName[] = ['zanzibar-beach-palms', 'dhow-sunset', 'stone-town-alley', 'sea-turtle', 'zanzibar-hammock', 'zanzibar-aerial-boat'];
const MOMENT_PHOTOS: readonly PhotoName[] = ['stone-town-alley', 'sea-turtle', 'zanzibar-hammock', 'dhow-sunset'];

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: 'services' });
  return buildMetadata({
    locale,
    path: PATH,
    title: t('zanzibar.metaTitle'),
    description: t('zanzibar.metaDescription'),
    image: PHOTOS['zanzibar-beach-palms'].src,
    imageAlt: PHOTOS['zanzibar-beach-palms'].alt,
  });
}

function readMoments(raw: unknown): Omit<IslandMoment, 'key' | 'photo'>[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((item: unknown) => {
    if (typeof item !== 'object' || item === null) return [];
    const { label, time, title, body, also } = item as Record<string, unknown>;
    if (typeof label !== 'string' || typeof time !== 'string' || typeof title !== 'string' || typeof body !== 'string') return [];
    return [{ label, time, title, body, also: Array.isArray(also) ? also.filter((line): line is string => typeof line === 'string') : [] }];
  });
}

export default async function ZanzibarPage({ params }: Props) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  const [t, m, nav, categories, trips, destinations] = await Promise.all([
    getTranslations('services'),
    getTranslations('meta'),
    getTranslations('nav'),
    listCategories('ZANZIBAR'),
    listPackages({ serviceLine: 'ZANZIBAR', perPage: CAP }),
    listDestinations(),
  ]);
  const packages = trips.items;

  // The island's own page: the destination these trips visit most often.
  const visits = new Map<string, number>();
  for (const pkg of packages) for (const name of pkg.destinationNames) visits.set(name, (visits.get(name) ?? 0) + 1);
  const island = destinations
    .filter((place) => visits.has(place.name))
    .sort((a, b) => (visits.get(b.name) ?? 0) - (visits.get(a.name) ?? 0))[0];
  // A trip that also visits somewhere else is a safari and beach combination.
  const combo = packages.find((pkg) => pkg.destinationNames.length > 1);

  const moments: IslandMoment[] = readMoments(t.raw('zanzibar.days.moments')).map((moment, i) => ({
    ...moment,
    key: `moment-${i}`,
    photo: <Photo name={MOMENT_PHOTOS[i % MOMENT_PHOTOS.length]} alt={i === 0 ? undefined : ''} fill sizes="(min-width: 768px) 46vw, 92vw" quality={60} />,
  }));

  const crumbs = [
    { name: m('breadcrumbHome'), url: absoluteUrl(locale, '/') },
    { name: nav('zanzibar'), url: absoluteUrl(locale, PATH) },
  ];

  return (
    <>
      <ServiceMotion />
      <JsonLd data={breadcrumbLd(crumbs)} />

      <PageHero
        size="tall"
        clips={['zanzibar-coast']}
        eyebrow={t('zanzibar.hero.eyebrow')}
        title={t('zanzibar.hero.title')}
        intro={t('zanzibar.hero.intro')}
        note={t('zanzibar.hero.note')}
        breadcrumb={<Breadcrumbs items={[{ label: m('breadcrumbHome'), href: '/' }, { label: nav('zanzibar') }]} />}
        actions={<HeroActions anchor="#trips" anchorLabel={t('zanzibar.hero.browse')} planLabel={nav('plan')} />}
      />

      <div className="space-y-12 pb-2 pt-4 sm:space-y-14 md:pt-6">
        {/* Kinds of island holiday: a swipe row on phones, a grid from tablets up. */}
        {categories.length > 0 && (
          <section aria-labelledby="ways-heading" className="column">
            <Head
              id="ways-heading"
              title={t('zanzibar.ways.title')}
              intro={t('zanzibar.ways.intro')}
              introFromTablet
              more={island ? { href: `/destinations/${island.slug}`, label: t('zanzibar.island.read', { name: island.name }) } : undefined}
            />
            <ul
              aria-label={t('zanzibar.ways.list')}
              className={cn(SWIPE_TO_GRID, tileCols(categories.length), 'mt-4')}
            >
              {categories.map((category, i) => {
                const hasTrips = category.packageCount > 0;
                return (
                  <li key={category.slug} className="w-[15rem] shrink-0 snap-start sm:w-auto">
                    <PhotoTile
                      href={hasTrips ? toursHref('ZANZIBAR', category.slug) : '/plan-your-trip'}
                      photo={<CategoryPhoto category={category} fallback={WAY_PHOTOS[i % WAY_PHOTOS.length]} sizes="(min-width: 1280px) 22rem, (min-width: 640px) 46vw, 15rem" />}
                      label={hasTrips ? m('tripCount', { count: category.packageCount }) : t('shared.toOrder')}
                      title={category.name}
                      text={category.description}
                    />
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        {/* A day on the island */}
        {moments.length > 0 && (
          <section aria-labelledby="days-heading" className="column">
            <Head id="days-heading" title={t('zanzibar.days.title')} intro={t('zanzibar.days.intro')} introFromTablet />
            <div className="mt-4">
              <IslandDays moments={moments} labels={{ group: t('zanzibar.days.group'), also: t('zanzibar.days.also') }} />
            </div>
          </section>
        )}

        {/* Trips */}
        <section id="trips" aria-labelledby="trips-heading" className="column scroll-mt-24">
          <Head
            id="trips-heading"
            title={t('zanzibar.trips.title')}
            intro={t('zanzibar.trips.intro')}
            introFromTablet
            more={packages.length > 0 ? { href: toursHref('ZANZIBAR'), label: t('zanzibar.trips.all') } : undefined}
          />
          <div className="mt-4">
            {packages.length > 0 ? (
              <TripRail packages={packages} locale={locale} label={t('zanzibar.trips.rail')} />
            ) : (
              <EmptyTrips title={t('zanzibar.trips.emptyTitle')} body={t('zanzibar.trips.emptyBody')} actionLabel={t('shared.emptyAction')} />
            )}
          </div>
        </section>

        {/* One line where the living landscape shows through. */}
        <WorldLine>{t('zanzibar.window')}</WorldLine>

        {/* Safari and beach: the bush on one side, the sea on the other, and the short flight that joins them. */}
        <section aria-labelledby="combo-heading" className="column">
          <div className="glass grid gap-4 p-4 sm:gap-6 sm:p-5 md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] md:items-center">
            <div className="min-w-0">
              <p className="text-[0.8125rem] font-medium text-sun">{t('zanzibar.combo.eyebrow')}</p>
              <h2 id="combo-heading" className={`${H2} mt-1`}>
                <TwoTone text={t('zanzibar.combo.title')} />
              </h2>
              <p className="mt-2.5 max-w-[56ch] text-[0.9375rem] leading-relaxed text-sand/85">{t('zanzibar.combo.body')}</p>
              <div className="mt-2 flex flex-col items-start">
                {combo && <ArrowLink href={`/tours/${combo.slug}`} className="text-sun hover:text-paper">{combo.title}</ArrowLink>}
                <ArrowLink href="/safaris">{t('zanzibar.combo.safaris')}</ArrowLink>
              </div>
            </div>
            <div className="relative max-md:order-first">
              <div className="grid grid-cols-2 gap-2 sm:gap-2.5">
                <div className="relative aspect-[4/3] overflow-hidden rounded-[10px] md:aspect-[5/4]">
                  <Photo name="elephants-river" fill sizes="(min-width: 768px) 24vw, 46vw" quality={60} />
                </div>
                <div className="relative aspect-[4/3] overflow-hidden rounded-[10px] md:aspect-[5/4]">
                  <Photo name="zanzibar-aerial-boat" fill sizes="(min-width: 768px) 24vw, 46vw" quality={60} />
                </div>
              </div>
              {/* The flight, drawn across both photographs. */}
              <div aria-hidden className="pointer-events-none absolute inset-0">
                <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full animate-[svc-wipe_1.8s_var(--ease-out-soft)_0.5s_both] motion-reduce:animate-none" fill="none">
                  <path d="M25 60Q50 18 75 60" className="stroke-paper" strokeWidth="1.5" strokeDasharray="2 7" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
                </svg>
                <span className="absolute left-1/4 top-[60%] size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-sun ring-2 ring-night" />
                <span className="absolute left-3/4 top-[60%] size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-sun ring-2 ring-night" />
                <span className="absolute left-1/2 top-[39%] grid size-7 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-night/80 text-sun ring-1 ring-white/15">
                  <Plane className="size-4 rotate-45" strokeWidth={1.75} />
                </span>
              </div>
            </div>
          </div>
        </section>
      </div>

      <QuoteBand photo="dhow-silhouette" title={t('zanzibar.band.title')} intro={t('zanzibar.band.intro')} />
    </>
  );
}
