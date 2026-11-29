// Tanzania Safaris: a compact header with a clip, the safari styles chooser, the Great Migration month by month,
// the parks, practical notes. Everything sits on the live world in small glass cards (docs/DESIGN.md, REVISION 3).

import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { routing } from '@/i18n/routing';
import { listCategories, listDestinations, listPackages } from '@/lib/catalog';
import type { PhotoName } from '@/lib/media';
import { absoluteUrl, breadcrumbLd, buildMetadata } from '@/lib/seo';
import { DestinationCard } from '@/components/catalog/DestinationCard';
import { PageHero } from '@/components/media/PageHero';
import { Photo } from '@/components/media/Photo';
import { JsonLd } from '@/components/seo/JsonLd';
import { Breadcrumbs } from '@/components/site/Breadcrumbs';
import { QuoteBand } from '@/components/site/QuoteBand';
import { MigrationYear } from '@/components/services/MigrationYear';
import { StyleChooser } from '@/components/services/StyleChooser';
import {
  ArrowLink, CategoryPhoto, EmptyTrips, Head, HeroActions, NotesAccordion, ServiceMotion, TripCard, TwoTone, WorldLine, noteItems, toursHref,
} from '@/components/services/shared';
import { H2 } from '@/components/services/ui';

type Props = { params: Promise<{ locale: string }> };

const PATH = '/safaris';
const CAP = 9;

// Stand-in pictures for styles that have no picture of their own yet, used in turn.
const STYLE_PHOTOS: readonly PhotoName[] = [
  'safari-vehicle-grass', 'lionesses-grass', 'elephants-river', 'leopard-tree', 'jeep-buffalo-herd', 'zebras-plain',
  'serengeti-acacia-sunset', 'lion-pride', 'elephant-drinking', 'giraffe-golden', 'manyara-elephant',
];
const PANEL_SIZES = '(min-width: 1024px) 22rem, (min-width: 640px) 34vw, 1px';

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: 'services' });
  return buildMetadata({ locale, path: PATH, title: t('safaris.metaTitle'), description: t('safaris.metaDescription') });
}

function monthName(locale: string, index: number, width: 'long' | 'short'): string {
  const text = new Intl.DateTimeFormat(locale, { month: width, timeZone: 'UTC' }).format(new Date(Date.UTC(2024, index, 15)));
  return text.charAt(0).toLocaleUpperCase(locale) + text.slice(1).replace(/\.$/, '');
}

export default async function SafarisPage({ params }: Props) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  const [t, m, c, nav, categories, trips, destinations] = await Promise.all([
    getTranslations('services'),
    getTranslations('meta'),
    getTranslations('common'),
    getTranslations('nav'),
    listCategories('SAFARI'),
    listPackages({ serviceLine: 'SAFARI', perPage: CAP }),
    listDestinations(),
  ]);

  const packages = trips.items;
  const visited = new Set(packages.flatMap((pkg) => pkg.destinationNames));
  const linked = destinations.filter((place) => visited.has(place.name));
  const parks = linked.length > 0 ? linked : destinations;

  const rawMonths: unknown = t.raw('safaris.migration.months');
  const months = (Array.isArray(rawMonths) ? rawMonths : []).flatMap((item: unknown, index) => {
    if (typeof item !== 'object' || item === null) return [];
    const { where, what } = item as { where?: unknown; what?: unknown };
    if (typeof where !== 'string' || typeof what !== 'string') return [];
    return [{ short: monthName(locale, index, 'short'), name: monthName(locale, index, 'long'), where, what }];
  });

  const crumbs = [
    { name: m('breadcrumbHome'), url: absoluteUrl(locale, '/') },
    { name: nav('safaris'), url: absoluteUrl(locale, PATH) },
  ];

  return (
    <>
      <ServiceMotion />
      <JsonLd data={breadcrumbLd(crumbs)} />

      <PageHero
        size="tall"
        clips={['lioness-walk']}
        eyebrow={t('safaris.hero.eyebrow')}
        title={t('safaris.hero.title')}
        intro={t('safaris.hero.intro')}
        note={t('safaris.hero.note')}
        breadcrumb={<Breadcrumbs items={[{ label: m('breadcrumbHome'), href: '/' }, { label: nav('safaris') }]} />}
        actions={<HeroActions anchor="#styles" anchorLabel={t('safaris.hero.browse')} planLabel={nav('plan')} />}
      />

      <div className="space-y-12 pb-2 pt-4 sm:space-y-14 md:pt-6">
        {/* Styles and packages */}
        <section id="styles" aria-labelledby="styles-heading" className="column scroll-mt-24">
          <Head id="styles-heading" title={t('safaris.styles.title')} intro={t('safaris.styles.intro')} introFromTablet more={{ href: toursHref('SAFARI'), label: nav('tours') }} />
          <div className="mt-3 sm:mt-4">
            {categories.length > 0 || packages.length > 0 ? (
              <StyleChooser
                all={{
                  name: t('safaris.styles.allName'),
                  description: t('safaris.styles.allDescription'),
                  countLabel: trips.total > 0 ? m('tripCount', { count: trips.total }) : '',
                  href: toursHref('SAFARI'),
                  photo: <Photo name="jeep-buffalo-herd" alt="" fill sizes={PANEL_SIZES} quality={60} />,
                }}
                styles={categories.map((category, i) => ({
                  slug: category.slug,
                  name: category.name,
                  description: category.description,
                  countLabel: category.packageCount > 0 ? m('tripCount', { count: category.packageCount }) : t('shared.toOrder'),
                  href: toursHref('SAFARI', category.slug),
                  photo: <CategoryPhoto category={category} fallback={STYLE_PHOTOS[i % STYLE_PHOTOS.length]} sizes={PANEL_SIZES} />,
                }))}
                cards={packages.map((pkg) => ({
                  id: pkg.id,
                  category: pkg.categorySlug,
                  node: <TripCard pkg={pkg} locale={locale} heading="h4" />,
                }))}
                labels={{
                  group: t('safaris.styles.group'),
                  rail: t('safaris.styles.rail'),
                  previous: c('carousel.previous'),
                  next: c('carousel.next'),
                  seeAll: t('safaris.styles.seeAll'),
                  toOrderTitle: t('safaris.styles.toOrderTitle'),
                  toOrderBody: t('safaris.styles.toOrderBody'),
                  toOrderAction: t('safaris.styles.toOrderAction'),
                }}
              />
            ) : (
              <EmptyTrips title={t('safaris.styles.emptyTitle')} body={t('safaris.styles.emptyBody')} actionLabel={t('shared.emptyAction')} />
            )}
          </div>
        </section>

        {/* One line where the living landscape shows through. */}
        <WorldLine>{t('safaris.window')}</WorldLine>

        {/* The Great Migration through the year. */}
        {months.length === 12 && (
          <section aria-labelledby="migration-heading" className="column">
            <Head id="migration-heading" title={t('safaris.migration.title')} intro={t('safaris.migration.intro')} introFromTablet more={{ href: '/travel-guide', label: t('safaris.migration.guideLink') }} />
            <div className="mt-4">
              <MigrationYear
                months={months}
                labels={{
                  group: t('safaris.migration.group'),
                  previous: t('safaris.migration.previous'),
                  next: t('safaris.migration.next'),
                  map: t('safaris.migration.map'),
                  sketch: t('safaris.migration.sketch'),
                  north: t('safaris.migration.north'),
                  northHint: t('safaris.migration.northHint'),
                  west: t('safaris.migration.west'),
                  westHint: t('safaris.migration.westHint'),
                  centre: t('safaris.migration.centre'),
                  centreHint: t('safaris.migration.centreHint'),
                  south: t('safaris.migration.south'),
                  southHint: t('safaris.migration.southHint'),
                  border: t('safaris.migration.border'),
                  seasons: {
                    warm: t('safaris.migration.seasons.warm'),
                    longRains: t('safaris.migration.seasons.longRains'),
                    dry: t('safaris.migration.seasons.dry'),
                    shortRains: t('safaris.migration.seasons.shortRains'),
                  },
                }}
              />
            </div>
          </section>
        )}

        {/* The parks */}
        {parks.length > 0 && (
          <section aria-labelledby="parks-heading" className="column">
            <Head id="parks-heading" title={t('safaris.parks.title')} intro={t('safaris.parks.intro')} introFromTablet more={{ href: '/destinations', label: t('safaris.parks.all') }} />
            {/* A swipe row on phones; from tablets up a grid that shares the full width between the parks. */}
            <ul
              aria-label={t('safaris.parks.rail')}
              className="-mx-5 mt-4 flex snap-x snap-mandatory scroll-px-5 gap-2.5 overflow-x-auto px-5 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-[repeat(auto-fit,minmax(10.5rem,1fr))] sm:gap-3 sm:overflow-visible sm:px-0 [&::-webkit-scrollbar]:hidden"
            >
              {parks.map((place, i) => (
                <li key={place.slug} className="w-[11.5rem] shrink-0 snap-start sm:w-auto">
                  <DestinationCard
                    destination={place}
                    index={i + 1}
                    countLabel={m('tripCount', { count: place.packageCount })}
                    sizes="(min-width: 640px) 24vw, 12rem"
                  />
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Practical notes: a photograph, and the notes as an accordion beside it, in one glass panel. */}
        <section aria-labelledby="notes-heading" className="column">
          <div className="glass grid gap-4 p-4 sm:gap-6 sm:p-5 md:grid-cols-[minmax(0,0.7fr)_minmax(0,1.3fr)]">
            <div className="relative min-h-40 overflow-hidden rounded-[10px] sm:min-h-52">
              <Photo name="safari-vehicle-grass" fill sizes="(min-width: 768px) 34vw, 92vw" quality={60} className="object-[30%_50%]" />
            </div>
            <div className="min-w-0">
              <p className="text-[0.8125rem] font-medium text-sun">{t('safaris.notes.eyebrow')}</p>
              <h2 id="notes-heading" className={`${H2} mt-1`}>
                <TwoTone text={t('safaris.notes.title')} />
              </h2>
              <div className="mt-3">
                <NotesAccordion name="safari-notes" items={noteItems(t.raw('safaris.notes.items'))} />
              </div>
              <div className="mt-1 flex flex-wrap gap-x-6">
                <ArrowLink href="/travel-guide">{t('shared.travelGuide')}</ArrowLink>
                <ArrowLink href="/faq">{t('shared.faq')}</ArrowLink>
              </div>
            </div>
          </div>
        </section>
      </div>

      <QuoteBand photo="lion-pride" title={t('safaris.band.title')} intro={t('safaris.band.intro')} />
    </>
  );
}
