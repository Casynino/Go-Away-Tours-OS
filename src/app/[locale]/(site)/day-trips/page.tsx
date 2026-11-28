// Day Trips & Excursions, and the home of cultural and adventure experiences: filter chips, trips grouped by length.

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
import { PageHero } from '@/components/media/PageHero';
import { Photo } from '@/components/media/Photo';
import { Reveal } from '@/components/motion/Reveal';
import { RevealImage } from '@/components/motion/RevealImage';
import { JsonLd } from '@/components/seo/JsonLd';
import { Breadcrumbs } from '@/components/site/Breadcrumbs';
import { ButtonLink } from '@/components/site/ButtonLink';
import { QuoteBand } from '@/components/site/QuoteBand';
import { Section } from '@/components/site/Section';
import { SectionHeading } from '@/components/site/SectionHeading';
import { buttonClass } from '@/components/ui/Button';
import { TripFilter, type FilterChip } from '@/components/services/TripFilter';
import { ArrowLink, CategoryPhoto, EmptyTrips, ServiceMotion, TripCard, noteItems, toursHref } from '@/components/services/shared';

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
    node: <TripCard pkg={pkg} locale={locale} heading="h4" showType sizes="(min-width: 1280px) 22vw, (min-width: 640px) 44vw, 78vw" />,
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
        pauseLabel={c('video.pause')}
        playLabel={c('video.play')}
        eyebrow={t('dayTrips.hero.eyebrow')}
        title={t('dayTrips.hero.title')}
        intro={t('dayTrips.hero.intro')}
        note={t('dayTrips.hero.note')}
        breadcrumb={<Breadcrumbs items={[{ label: m('breadcrumbHome'), href: '/' }, { label: nav('dayTrips') }]} />}
        actions={
          <>
            <a href="#trips" className={buttonClass('primary', 'md')}>
              {t('dayTrips.hero.browse')}
            </a>
            <ButtonLink href="/plan-your-trip" variant="secondary">
              {nav('plan')}
            </ButtonLink>
          </>
        }
      />

      {/* Trips with filter chips */}
      <Section tone="paper" id="trips" labelledBy="trips-heading" className="scroll-mt-20">
        <SectionHeading
          id="trips-heading"
          tone="paper"
          align="split"
          eyebrow={t('dayTrips.filter.eyebrow')}
          title={t('dayTrips.filter.title')}
          intro={t('dayTrips.filter.intro')}
        />
        <div className="mt-9 lg:mt-12">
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
              <div className="mt-10 flex flex-wrap gap-x-8 gap-y-1 border-t border-ink/15 pt-5">
                {dayTrips.total > 0 && (
                  <ArrowLink href={toursHref('DAY_TRIP')} tone="paper">
                    {t('dayTrips.filter.allDay')}
                  </ArrowLink>
                )}
                {culture.total > 0 && (
                  <ArrowLink href={toursHref('CULTURAL_ADVENTURE')} tone="paper">
                    {t('dayTrips.filter.allCulture')}
                  </ArrowLink>
                )}
              </div>
            </>
          ) : (
            <EmptyTrips tone="paper" title={t('dayTrips.filter.emptyTitle')} body={t('dayTrips.filter.emptyBody')} actionLabel={t('shared.emptyAction')} />
          )}
        </div>
      </Section>

      {/* Experiences planned on request: photo tiles, a swipe row on phones and a stepped grid from tablets up. */}
      {onRequest.length > 0 && (
        <Section tone="deep" labelledBy="order-heading">
          <div className="grid gap-x-12 gap-y-8 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <div className="lg:sticky lg:top-28">
                <SectionHeading id="order-heading" eyebrow={t('dayTrips.toOrder.eyebrow')} title={t('dayTrips.toOrder.title')} intro={t('dayTrips.toOrder.intro')} />
              </div>
            </div>
            <ul className="rail-track -mx-4 flex snap-x snap-mandatory scroll-px-4 gap-4 overflow-x-auto px-4 sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-5 sm:overflow-visible sm:px-0 lg:col-span-8 sm:[&>li:nth-child(even)]:mt-10">
              {onRequest.map((category, i) => (
                <Reveal
                  as="li"
                  key={category.slug}
                  delay={(i % 2) * 110}
                  className="group/tile relative isolate aspect-[4/5] w-[78%] shrink-0 snap-start overflow-hidden rounded-[14px] bg-night sm:w-auto"
                >
                  <CategoryPhoto
                    category={category}
                    fallback={ORDER_PHOTOS[i % ORDER_PHOTOS.length]}
                    sizes="(min-width: 1024px) 30vw, (min-width: 640px) 46vw, 78vw"
                    className="-z-20 transition-transform duration-700 ease-out-soft group-hover/tile:scale-[1.04] motion-reduce:transition-none"
                  />
                  <div aria-hidden className="card-scrim absolute inset-0 -z-10" />
                  <div className="absolute inset-0 flex flex-col justify-end p-5 lg:p-6">
                    <h3 className="text-[1.6rem] leading-tight text-paper">{category.name}</h3>
                    {category.description && <p className="mt-2 line-clamp-4 max-w-[40ch] text-[0.95rem] leading-snug text-sand/90">{category.description}</p>}
                    <ArrowLink href="/plan-your-trip" className="mt-2 self-start text-[0.95rem]">
                      {t('dayTrips.toOrder.action')}
                    </ArrowLink>
                  </div>
                </Reveal>
              ))}
            </ul>
          </div>
        </Section>
      )}

      {/* How a day trip works */}
      <Section tone="sand" labelledBy="practical-heading">
        <SectionHeading
          id="practical-heading"
          tone="paper"
          eyebrow={t('dayTrips.practical.eyebrow')}
          title={t('dayTrips.practical.title')}
          note={t('dayTrips.practical.note')}
        />
        <RevealImage from="left" className="mt-9 aspect-[4/3] rounded-[14px] sm:aspect-[21/9]">
          <Photo name="manyara-lake" fill sizes="(min-width: 1280px) 1200px, 92vw" quality={60} />
        </RevealImage>
        {/* The notes sit on a card that overlaps the photograph. */}
        <ol className="relative mx-3 -mt-12 grid gap-x-10 gap-y-6 rounded-[14px] bg-paper p-6 sm:mx-8 sm:-mt-16 sm:p-9 md:grid-cols-3 lg:mx-16">
          {practical.map((item, i) => (
            <Reveal as="li" key={item.title} delay={i * 100}>
              <h3 className="flex items-center gap-3 text-[1.35rem] leading-tight text-ink">
                <span aria-hidden className="h-px w-6 bg-sun" />
                {item.title}
              </h3>
              <p className="mt-2 leading-relaxed text-ink/75">{item.body}</p>
            </Reveal>
          ))}
        </ol>
      </Section>

      <QuoteBand photo="serengeti-balloons" title={t('dayTrips.band.title')} intro={t('dayTrips.band.intro')} />
    </>
  );
}
