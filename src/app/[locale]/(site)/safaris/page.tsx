// Tanzania Safaris: video hero, safari styles chooser, the Great Migration month by month, the parks, practical notes.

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
import { Parallax } from '@/components/motion/Parallax';
import { Rail } from '@/components/motion/Rail';
import { Reveal } from '@/components/motion/Reveal';
import { JsonLd } from '@/components/seo/JsonLd';
import { Breadcrumbs } from '@/components/site/Breadcrumbs';
import { ButtonLink } from '@/components/site/ButtonLink';
import { QuoteBand } from '@/components/site/QuoteBand';
import { Section } from '@/components/site/Section';
import { buttonClass } from '@/components/ui/Button';
import { SectionHeading } from '@/components/site/SectionHeading';
import { MigrationYear } from '@/components/services/MigrationYear';
import { StyleChooser } from '@/components/services/StyleChooser';
import { ArrowLink, CategoryPhoto, EmptyTrips, NotesAccordion, ServiceMotion, TripCard, noteItems, toursHref } from '@/components/services/shared';

type Props = { params: Promise<{ locale: string }> };

const PATH = '/safaris';
const CAP = 9;

// Stand-in pictures for styles that have no picture of their own yet, used in turn.
const STYLE_PHOTOS: readonly PhotoName[] = [
  'safari-vehicle-grass', 'lionesses-grass', 'elephants-river', 'leopard-tree', 'jeep-buffalo-herd', 'zebras-plain',
  'serengeti-acacia-sunset', 'lion-pride', 'elephant-drinking', 'giraffe-golden', 'manyara-elephant',
];
const PANEL_SIZES = '(min-width: 1024px) 60vw, 92vw';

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
        clips={['savannah-aerial', 'lioness-walk', 'zebras', 'giraffe']}
        portraitClip="elephant-portrait"
        pauseLabel={c('video.pause')}
        playLabel={c('video.play')}
        eyebrow={t('safaris.hero.eyebrow')}
        title={t('safaris.hero.title')}
        intro={t('safaris.hero.intro')}
        note={t('safaris.hero.note')}
        breadcrumb={<Breadcrumbs items={[{ label: m('breadcrumbHome'), href: '/' }, { label: nav('safaris') }]} />}
        actions={
          <>
            <a href="#styles" className={buttonClass('primary', 'md')}>
              {t('safaris.hero.browse')}
            </a>
            <ButtonLink href="/plan-your-trip" variant="secondary">
              {nav('plan')}
            </ButtonLink>
          </>
        }
      />

      {/* Styles and packages */}
      <Section tone="paper" id="styles" labelledBy="styles-heading" className="scroll-mt-20">
        <SectionHeading
          id="styles-heading"
          tone="paper"
          align="split"
          eyebrow={t('safaris.styles.eyebrow')}
          title={t('safaris.styles.title')}
          intro={t('safaris.styles.intro')}
          action={{ href: toursHref('SAFARI'), label: nav('tours') }}
        />
        <div className="mt-10 lg:mt-14">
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
                node: <TripCard pkg={pkg} locale={locale} heading="h4" sizes="(min-width: 1024px) 24vw, (min-width: 640px) 44vw, 78vw" />,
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
            <EmptyTrips tone="paper" title={t('safaris.styles.emptyTitle')} body={t('safaris.styles.emptyBody')} actionLabel={t('shared.emptyAction')} />
          )}
        </div>
      </Section>

      {/* The Great Migration through the year */}
      {months.length === 12 && (
        <Section tone="night" labelledBy="migration-heading">
          <div aria-hidden className="absolute inset-0 -z-20 opacity-[0.16]">
            <Parallax speed={0.08} className="absolute inset-x-0 -inset-y-[10%]">
              <Photo name="wildebeest-crossing" alt="" fill sizes="100vw" quality={45} />
            </Parallax>
          </div>
          <div aria-hidden className="absolute inset-0 -z-20 bg-linear-to-b from-night via-night/40 to-night" />
          <SectionHeading
            id="migration-heading"
            align="split"
            eyebrow={t('safaris.migration.eyebrow')}
            title={t('safaris.migration.title')}
            intro={t('safaris.migration.intro')}
            note={t('safaris.migration.note')}
          />
          <Reveal className="mt-10 lg:mt-14">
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
          </Reveal>
          <div className="mt-8">
            <ArrowLink href="/travel-guide">{t('safaris.migration.guideLink')}</ArrowLink>
          </div>
        </Section>
      )}

      {/* The parks */}
      {parks.length > 0 && (
        <Section tone="deep" labelledBy="parks-heading">
          <SectionHeading
            id="parks-heading"
            align="split"
            eyebrow={t('safaris.parks.eyebrow')}
            title={t('safaris.parks.title')}
            intro={t('safaris.parks.intro')}
            action={{ href: '/destinations', label: t('safaris.parks.all') }}
          />
          <Reveal className="mt-10 lg:mt-14">
            <Rail
              label={t('safaris.parks.rail')}
              prevLabel={c('carousel.previous')}
              nextLabel={c('carousel.next')}
              itemClassName="w-[72%] sm:w-[40%] lg:w-[23.5%]"
              progress
              bleed
            >
              {parks.map((place, i) => (
                // Alternate cards sit a step lower, so the row reads as a path rather than a shelf.
                <div key={place.slug} className={i % 2 === 1 ? 'lg:pt-12' : 'lg:pb-12'}>
                  <DestinationCard
                    destination={place}
                    index={i + 1}
                    countLabel={m('tripCount', { count: place.packageCount })}
                    sizes="(min-width: 1024px) 23vw, (min-width: 640px) 40vw, 72vw"
                  />
                </div>
              ))}
            </Rail>
          </Reveal>
        </Section>
      )}

      {/* Practical notes: a full-bleed photograph, with the notes on a sheet of paper laid over it. */}
      <section aria-labelledby="notes-heading" className="relative isolate overflow-clip bg-night">
        <Parallax speed={0.06} className="absolute inset-x-0 -inset-y-[8%] -z-20">
          <Photo name="safari-vehicle-grass" alt="" fill sizes="100vw" quality={60} className="object-[30%_50%]" />
        </Parallax>
        <div aria-hidden className="absolute inset-0 -z-10 bg-linear-to-b from-night/10 via-night/10 to-night/70 lg:bg-linear-to-r lg:from-night/0 lg:via-night/10 lg:to-night/55" />
        <div className="mx-auto max-w-7xl px-safe pb-10 pt-[46vw] sm:pt-[38vw] md:pb-16 lg:px-10 lg:py-24">
          <Reveal className="paper-grain relative rounded-[14px] bg-paper p-6 text-ink sm:p-9 lg:ml-auto lg:w-[54%] lg:p-12">
            <SectionHeading id="notes-heading" tone="paper" eyebrow={t('safaris.notes.eyebrow')} title={t('safaris.notes.title')} note={t('safaris.notes.note')} />
            <div className="mt-7">
              <NotesAccordion name="safari-notes" items={noteItems(t.raw('safaris.notes.items'))} />
            </div>
            <div className="mt-5 flex flex-wrap gap-x-8 gap-y-1">
              <ArrowLink href="/travel-guide" tone="paper">
                {t('shared.travelGuide')}
              </ArrowLink>
              <ArrowLink href="/faq" tone="paper">
                {t('shared.faq')}
              </ArrowLink>
            </div>
          </Reveal>
        </div>
      </section>

      <QuoteBand photo="lion-pride" title={t('safaris.band.title')} intro={t('safaris.band.intro')} />
    </>
  );
}
