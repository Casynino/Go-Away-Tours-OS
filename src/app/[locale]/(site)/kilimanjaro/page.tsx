// Kilimanjaro Climbing: a compact header, the route explorer with altitude profiles drawn from the itineraries,
// preparation notes, every climb as a card. Everything sits on the live world in small glass cards (docs/DESIGN.md, REVISION 3).

import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { routing } from '@/i18n/routing';
import { getPackageBySlug, listCategories, listPackages, type PackageDetail } from '@/lib/catalog';
import { DIFFICULTY_KEYS, formatDuration } from '@/lib/format';
import { PHOTOS } from '@/lib/media';
import { absoluteUrl, breadcrumbLd, buildMetadata } from '@/lib/seo';
import { PageHero } from '@/components/media/PageHero';
import { Photo } from '@/components/media/Photo';
import { JsonLd } from '@/components/seo/JsonLd';
import { Breadcrumbs } from '@/components/site/Breadcrumbs';
import { QuoteBand } from '@/components/site/QuoteBand';
import { buildClimbs } from '@/components/services/climb-data';
import { RouteExplorer } from '@/components/services/RouteExplorer';
import { ArrowLink, EmptyTrips, Head, HeroActions, NotesAccordion, ServiceMotion, TripRail, TwoTone, WorldLine, noteItems, toursHref } from '@/components/services/shared';
import { H2 } from '@/components/services/ui';

type Props = { params: Promise<{ locale: string }> };

const PATH = '/kilimanjaro';
const CAP = 12;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: 'services' });
  return buildMetadata({
    locale,
    path: PATH,
    title: t('kilimanjaro.metaTitle'),
    description: t('kilimanjaro.metaDescription'),
    image: PHOTOS['kili-peak'].src,
    imageAlt: PHOTOS['kili-peak'].alt,
  });
}

export default async function KilimanjaroPage({ params }: Props) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  const [t, m, nav, categories, trips] = await Promise.all([
    getTranslations('services'),
    getTranslations('meta'),
    getTranslations('nav'),
    listCategories('KILIMANJARO'),
    listPackages({ serviceLine: 'KILIMANJARO', perPage: CAP }),
  ]);

  // The explorer needs each climb's itinerary, which the list does not carry. Each read is cached.
  const details = (await Promise.all(trips.items.map((pkg) => getPackageBySlug(pkg.slug)))).filter((pkg): pkg is PackageDetail => pkg !== null);
  const climbs = buildClimbs(details, categories).map((climb) => ({
    ...climb,
    durationLabel: formatDuration(climb.days, null, locale),
    difficultyLabel: climb.difficulty ? m(DIFFICULTY_KEYS[climb.difficulty]) : null,
  }));

  const onRequest = categories.filter((category) => category.packageCount === 0);
  const prep = noteItems(t.raw('kilimanjaro.prep.items'));

  // Routes with no published itinerary: a few small cards beside the explorer, never a wall of text.
  const others =
    onRequest.length > 0 ? (
      <div className="glass p-4 sm:p-5">
        <h3 className="font-sans text-[0.8125rem] font-medium text-sun">{t('kilimanjaro.others.title')}</h3>
        <ul className="mt-1 grid divide-white/10 max-lg:gap-x-8 sm:max-lg:grid-cols-2 lg:divide-y">
          {onRequest.map((category) => (
            <li key={category.slug} className="pt-2.5 lg:first:pt-1.5">
              <p className="font-display text-[1.0625rem] leading-tight text-paper">{category.name}</p>
              {category.description && <p className="mt-1 line-clamp-3 text-[0.8438rem] leading-relaxed text-sand/85">{category.description}</p>}
              <ArrowLink href="/plan-your-trip" className="text-[0.8438rem] text-sun hover:text-paper">
                {t('kilimanjaro.others.action')}
              </ArrowLink>
            </li>
          ))}
        </ul>
      </div>
    ) : null;

  const crumbs = [
    { name: m('breadcrumbHome'), url: absoluteUrl(locale, '/') },
    { name: nav('kilimanjaro'), url: absoluteUrl(locale, PATH) },
  ];

  return (
    <>
      <ServiceMotion />
      <JsonLd data={breadcrumbLd(crumbs)} />

      <PageHero
        size="tall"
        photo="kili-peak"
        imageClassName="object-[50%_38%]"
        eyebrow={t('kilimanjaro.hero.eyebrow')}
        title={t('kilimanjaro.hero.title')}
        intro={t('kilimanjaro.hero.intro')}
        note={t('kilimanjaro.hero.note')}
        breadcrumb={<Breadcrumbs items={[{ label: m('breadcrumbHome'), href: '/' }, { label: nav('kilimanjaro') }]} />}
        actions={<HeroActions anchor="#routes" anchorLabel={t('kilimanjaro.hero.compare')} planLabel={nav('plan')} />}
      />

      <div className="space-y-12 pb-2 pt-4 sm:space-y-14 md:pt-6">
        {/* Route explorer */}
        <section id="routes" aria-labelledby="routes-heading" className="column scroll-mt-24">
          <Head id="routes-heading" title={t('kilimanjaro.explorer.title')} intro={t('kilimanjaro.explorer.intro')} introFromTablet />
          <div className="mt-2 sm:mt-3">
            {climbs.length > 0 ? (
              <RouteExplorer
                climbs={climbs}
                locale={locale}
                extra={others}
                labels={{
                  routes: t('kilimanjaro.explorer.routes'),
                  lengths: t('kilimanjaro.explorer.lengths'),
                  days: t('kilimanjaro.explorer.days'),
                  profile: t('kilimanjaro.explorer.profile'),
                  day: t.raw('kilimanjaro.explorer.day') as string,
                  leg: t.raw('kilimanjaro.explorer.leg') as string,
                  up: t.raw('kilimanjaro.explorer.up') as string,
                  down: t.raw('kilimanjaro.explorer.down') as string,
                  highPoint: t('kilimanjaro.explorer.highPoint'),
                  walking: t('kilimanjaro.explorer.walking'),
                  difficulty: t('kilimanjaro.explorer.difficulty'),
                  highestNight: t('kilimanjaro.explorer.highestNight'),
                  summitDay: t('kilimanjaro.explorer.summitDay'),
                  forest: t('kilimanjaro.explorer.forest'),
                  moorland: t('kilimanjaro.explorer.moorland'),
                  desert: t('kilimanjaro.explorer.desert'),
                  arctic: t('kilimanjaro.explorer.arctic'),
                  approx: t('kilimanjaro.explorer.approx'),
                  noProfile: t('kilimanjaro.explorer.noProfile'),
                  itinerary: t('kilimanjaro.explorer.itinerary'),
                  quote: t('kilimanjaro.explorer.quote'),
                  previous: t('kilimanjaro.explorer.previousDay'),
                  next: t('kilimanjaro.explorer.nextDay'),
                }}
              />
            ) : (
              <EmptyTrips title={t('kilimanjaro.explorer.emptyTitle')} body={t('kilimanjaro.explorer.emptyBody')} actionLabel={t('shared.emptyAction')} />
            )}
          </div>

        </section>

        {/* One line where the living landscape shows through. */}
        <WorldLine>{t('kilimanjaro.window')}</WorldLine>

        {/* Preparation: a photograph, and the notes as an accordion beside it, in one glass panel. */}
        <section aria-labelledby="prep-heading" className="column">
          <div className="glass grid gap-4 p-4 sm:gap-6 sm:p-5 md:grid-cols-[minmax(0,0.7fr)_minmax(0,1.3fr)]">
            <div className="relative min-h-40 overflow-hidden rounded-[10px] sm:min-h-52">
              <Photo name="kili-hikers" fill sizes="(min-width: 768px) 34vw, 92vw" quality={60} />
            </div>
            <div className="min-w-0">
              <p className="text-[0.8125rem] font-medium text-sun">{t('kilimanjaro.prep.eyebrow')}</p>
              <h2 id="prep-heading" className={`${H2} mt-1`}>
                <TwoTone text={t('kilimanjaro.prep.title')} />
              </h2>
              <div className="mt-3">
                <NotesAccordion name="climb-prep" numbered items={prep} />
              </div>
              <p className="mt-3 max-w-[62ch] text-[0.8125rem] leading-relaxed text-mist/85">{t('kilimanjaro.prep.disclaimer')}</p>
              <div className="mt-1 flex flex-wrap gap-x-6">
                <ArrowLink href="/travel-guide">{t('shared.travelGuide')}</ArrowLink>
                <ArrowLink href="/faq">{t('shared.faq')}</ArrowLink>
              </div>
            </div>
          </div>
        </section>

        {/* Every climb as a card */}
        {trips.items.length > 0 && (
          <section aria-labelledby="climbs-heading" className="column">
            <Head
              id="climbs-heading"
              title={t('kilimanjaro.climbs.title')}
              intro={t('kilimanjaro.climbs.intro')}
              introFromTablet
              more={{ href: toursHref('KILIMANJARO'), label: t('kilimanjaro.climbs.all') }}
            />
            <div className="mt-4">
              <TripRail packages={trips.items} locale={locale} label={t('kilimanjaro.climbs.rail')} />
            </div>
          </section>
        )}
      </div>

      <QuoteBand photo="kili-camp-tent" title={t('kilimanjaro.band.title')} intro={t('kilimanjaro.band.intro')} />
    </>
  );
}
