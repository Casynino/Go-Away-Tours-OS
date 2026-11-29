// Day Trips & Excursions, and the home of cultural and adventure experiences: filter chips, trips grouped by length,
// ideas planned to order, how a day trip works. Everything sits on the live world in small glass cards (docs/DESIGN.md, REVISION 3).

import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { hasLocale } from 'next-intl';
import type { ServiceLine } from '@prisma/client';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { routing } from '@/i18n/routing';
import { listCategories, listPackages } from '@/lib/catalog';
import { SERVICE_LINE_KEYS } from '@/lib/format';
import { PHOTOS, type PhotoName } from '@/lib/media';
import { absoluteUrl, breadcrumbLd, buildMetadata } from '@/lib/seo';
import { cn } from '@/lib/cn';
import { PageHero } from '@/components/media/PageHero';
import { Photo } from '@/components/media/Photo';
import { JsonLd } from '@/components/seo/JsonLd';
import { Breadcrumbs } from '@/components/site/Breadcrumbs';
import { QuoteBand } from '@/components/site/QuoteBand';
import { TripFilter, type FilterChip } from '@/components/services/TripFilter';
import { ArrowLink, CategoryPhoto, EmptyTrips, Head, HeroActions, PhotoTile, ServiceMotion, TripCard, TwoTone, noteItems, toursHref } from '@/components/services/shared';
import { H2, SWIPE_TO_GRID, tileCols } from '@/components/services/ui';

type Props = { params: Promise<{ locale: string }> };

const PATH = '/day-trips';
const CAP = 24;
const LINES = ['DAY_TRIP', 'CULTURAL_ADVENTURE'] as const satisfies readonly ServiceLine[];
// Stand-in pictures for ideas that have no picture of their own yet, used in turn. Scenery only, so a
// stand-in never seems to promise something particular about the experience.
const ORDER_PHOTOS: readonly PhotoName[] = ['serengeti-acacia-sunset', 'manyara-lake', 'ngorongoro-view', 'safari-vehicle-road', 'giraffe-golden', 'kili-giraffes'];

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: 'services' });
  return buildMetadata({
    locale,
    path: PATH,
    title: t('dayTrips.metaTitle'),
    description: t('dayTrips.metaDescription'),
    image: PHOTOS['kili-giraffes'].src,
    imageAlt: PHOTOS['kili-giraffes'].alt,
  });
}

export default async function DayTripsPage({ params }: Props) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  const [t, m, nav, c, dayTrips, culture, dayCategories, cultureCategories] = await Promise.all([
    getTranslations('services'),
    getTranslations('meta'),
    getTranslations('nav'),
    getTranslations('common'),
    listPackages({ serviceLine: 'DAY_TRIP', perPage: CAP }),
    listPackages({ serviceLine: 'CULTURAL_ADVENTURE', perPage: CAP }),
    listCategories('DAY_TRIP'),
    listCategories('CULTURAL_ADVENTURE'),
  ]);

  const packages = [...dayTrips.items, ...culture.items];
  const categories = [...dayCategories, ...cultureCategories];
  const shownSlugs = new Set(packages.map((pkg) => pkg.categorySlug));

  // Chips: the two kinds of trip, then each category that has something to show. A category that is the
  // whole of its kind would only repeat that chip, so it is left out.
  const chips: FilterChip[] = [];
  for (const line of LINES) {
    if (packages.some((pkg) => pkg.serviceLine === line)) chips.push({ key: line, label: m(SERVICE_LINE_KEYS[line]) });
  }
  for (const line of LINES) {
    const withTrips = categories.filter((category) => category.serviceLine === line && shownSlugs.has(category.slug));
    if (withTrips.length > 1) chips.push(...withTrips.map((category) => ({ key: category.slug, label: category.name })));
  }

  const toCard = (pkg: (typeof packages)[number]) => ({
    id: pkg.id,
    tags: [pkg.serviceLine, pkg.categorySlug].filter((tag): tag is string => Boolean(tag)),
    node: <TripCard pkg={pkg} locale={locale} heading="h4" showType />,
  });
  const groups = [
    { key: 'one', mark: '1', title: t('dayTrips.filter.oneTitle'), hint: t('dayTrips.filter.oneHint'), cards: packages.filter((pkg) => pkg.durationDays <= 1).map(toCard) },
    { key: 'more', mark: '2+', title: t('dayTrips.filter.moreTitle'), hint: t('dayTrips.filter.moreHint'), cards: packages.filter((pkg) => pkg.durationDays > 1).map(toCard) },
  ].filter((group) => group.cards.length > 0);

  const onRequest = categories.filter((category) => category.packageCount === 0);
  const practical = noteItems(t.raw('dayTrips.practical.items'));

  const crumbs = [
    { name: m('breadcrumbHome'), url: absoluteUrl(locale, '/') },
    { name: nav('dayTrips'), url: absoluteUrl(locale, PATH) },
  ];

  return (
    <>
      <ServiceMotion />
      <JsonLd data={breadcrumbLd(crumbs)} />

      <PageHero
        size="tall"
        clips={['giraffe', 'zebras']}
        eyebrow={t('dayTrips.hero.eyebrow')}
        title={t('dayTrips.hero.title')}
        intro={t('dayTrips.hero.intro')}
        note={t('dayTrips.hero.note')}
        breadcrumb={<Breadcrumbs items={[{ label: m('breadcrumbHome'), href: '/' }, { label: nav('dayTrips') }]} />}
        actions={<HeroActions anchor="#trips" anchorLabel={t('dayTrips.hero.browse')} planLabel={nav('plan')} />}
      />

      <div className="space-y-12 pb-2 pt-4 sm:space-y-14 md:pt-6">
        {/* Trips with filter chips */}
        <section id="trips" aria-labelledby="trips-heading" className="column scroll-mt-24">
          <Head id="trips-heading" title={t('dayTrips.filter.title')} intro={t('dayTrips.filter.intro')} introFromTablet />
          <div className="mt-2 sm:mt-3">
            {groups.length > 0 ? (
              <>
                <TripFilter
                  chips={chips}
                  groups={groups}
                  labels={{
                    group: t('dayTrips.filter.group'),
                    all: t('dayTrips.filter.all'),
                    noneTitle: t('dayTrips.filter.noneTitle'),
                    noneBody: t('dayTrips.filter.noneBody'),
                    noneAction: t('dayTrips.filter.noneAction'),
                    previous: c('carousel.previous'),
                    next: c('carousel.next'),
                  }}
                />
                <div className="mt-2 flex flex-wrap gap-x-6">
                  {dayTrips.total > 0 && (
                    <ArrowLink href={toursHref('DAY_TRIP')} className="on-world">
                      {t('dayTrips.filter.allDay')}
                    </ArrowLink>
                  )}
                  {culture.total > 0 && (
                    <ArrowLink href={toursHref('CULTURAL_ADVENTURE')} className="on-world">
                      {t('dayTrips.filter.allCulture')}
                    </ArrowLink>
                  )}
                </div>
              </>
            ) : (
              <EmptyTrips title={t('dayTrips.filter.emptyTitle')} body={t('dayTrips.filter.emptyBody')} actionLabel={t('shared.emptyAction')} />
            )}
          </div>
        </section>

        {/* Experiences planned on request: compact photo cards, a swipe row on phones and a grid from tablets up. */}
        {onRequest.length > 0 && (
          <section aria-labelledby="order-heading" className="column">
            <Head id="order-heading" title={t('dayTrips.toOrder.title')} intro={t('dayTrips.toOrder.intro')} introFromTablet />
            <ul className={cn(SWIPE_TO_GRID, tileCols(onRequest.length), 'mt-4')}>
              {onRequest.map((category, i) => (
                <li key={category.slug} className="w-[15rem] shrink-0 snap-start sm:w-auto">
                  <PhotoTile
                    href="/plan-your-trip"
                    photo={<CategoryPhoto category={category} fallback={ORDER_PHOTOS[i % ORDER_PHOTOS.length]} sizes="(min-width: 1280px) 22rem, (min-width: 640px) 46vw, 15rem" />}
                    label={t('dayTrips.toOrder.action')}
                    title={category.name}
                    text={category.description}
                  />
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* How a day trip works: a photograph and three short notes in one glass panel. */}
        <section aria-labelledby="practical-heading" className="column">
          <div className="glass grid gap-4 p-4 sm:gap-6 sm:p-5 lg:grid-cols-[minmax(0,0.62fr)_minmax(0,1.38fr)]">
            <div className="relative min-h-36 overflow-hidden rounded-[10px] sm:min-h-44">
              <Photo name="manyara-lake" fill sizes="(min-width: 1024px) 28vw, 92vw" quality={60} />
            </div>
            <div className="min-w-0 self-center">
              <p className="text-[0.8125rem] font-medium text-sun">{t('dayTrips.practical.eyebrow')}</p>
              <h2 id="practical-heading" className={`${H2} mt-1`}>
                <TwoTone text={t('dayTrips.practical.title')} />
              </h2>
              <ol className="mt-4 grid gap-x-6 gap-y-4 sm:grid-cols-3">
                {practical.map((item, i) => (
                  <li key={item.title} className="border-t border-white/10 pt-3">
                    <h3 className="flex items-center gap-2.5 font-display text-[1.0625rem] leading-tight text-paper">
                      <span aria-hidden className="grid size-6 shrink-0 place-items-center rounded-full bg-sun font-sans text-[0.75rem] font-bold text-night">
                        {i + 1}
                      </span>
                      {item.title}
                    </h3>
                    <p className="mt-2 text-[0.875rem] leading-relaxed text-sand/85">{item.body}</p>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>
      </div>

      <QuoteBand photo="serengeti-balloons" title={t('dayTrips.band.title')} intro={t('dayTrips.band.intro')} />
    </>
  );
}
