// Kilimanjaro Climbing: photo hero with its sheet, a route explorer with altitude profiles drawn from the itineraries,
// a window on the landscape, preparation notes (the page's one night band), every climb as a card.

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
import { Reveal } from '@/components/motion/Reveal';
import { RevealImage } from '@/components/motion/RevealImage';
import { JsonLd } from '@/components/seo/JsonLd';
import { Breadcrumbs } from '@/components/site/Breadcrumbs';
import { QuoteBand } from '@/components/site/QuoteBand';
import { Section } from '@/components/site/Section';
import { SectionHeading } from '@/components/site/SectionHeading';
import { buildClimbs } from '@/components/services/climb-data';
import { RouteExplorer } from '@/components/services/RouteExplorer';
import { ArrowLink, EmptyTrips, HeroActions, NotesAccordion, ServiceMotion, TripRail, noteItems, toursHref } from '@/components/services/shared';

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
        panel="sheet"
        photo="kili-peak"
        imageClassName="object-[50%_38%]"
        eyebrow={t('kilimanjaro.hero.eyebrow')}
        title={t('kilimanjaro.hero.title')}
        intro={t('kilimanjaro.hero.intro')}
        note={t('kilimanjaro.hero.note')}
        breadcrumb={<Breadcrumbs items={[{ label: m('breadcrumbHome'), href: '/' }, { label: nav('kilimanjaro') }]} />}
        actions={<HeroActions anchor="#routes" anchorLabel={t('kilimanjaro.hero.compare')} planLabel={nav('plan')} />}
      />

      {/* Route explorer */}
      <Section id="routes" labelledBy="routes-heading" className="scroll-mt-16">
        <SectionHeading
          id="routes-heading"
          align="split"
          eyebrow={t('kilimanjaro.explorer.eyebrow')}
          title={t('kilimanjaro.explorer.title')}
          intro={<span className="max-md:hidden">{t('kilimanjaro.explorer.intro')}</span>}
        />
        <div className="mt-3 md:mt-9 lg:mt-12">
          {climbs.length > 0 ? (
            <RouteExplorer
              climbs={climbs}
              locale={locale}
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

        {/* Routes with no published itinerary: a short list, never a wall of text. */}
        {onRequest.length > 0 && (
          <Reveal className="mt-7 grid gap-x-10 gap-y-1 border-t border-ink/10 pt-5 md:mt-10 md:pt-7 lg:grid-cols-12">
            <h3 className="text-[1.25rem] leading-tight text-ink md:text-[1.45rem] lg:col-span-3">{t('kilimanjaro.others.title')}</h3>
            <ul className="grid gap-x-10 md:grid-cols-2 lg:col-span-9">
              {onRequest.map((category) => (
                <li key={category.slug} className="border-b border-ink/10 py-3 last:border-b-0 md:border-b-0 md:py-0 md:pt-1">
                  <p className="font-semibold text-ink">{category.name}</p>
                  {category.description && <p className="mt-1 max-w-[46ch] text-[0.94rem] leading-relaxed text-ink/70">{category.description}</p>}
                  <ArrowLink href="/plan-your-trip">{t('kilimanjaro.others.action')}</ArrowLink>
                </li>
              ))}
            </ul>
          </Reveal>
        )}
      </Section>

      {/* A gap where the living landscape shows through. */}
      <Section tone="window" as="div">
        {t('kilimanjaro.window')}
      </Section>

      {/* Preparation: the one night band on this page. A tall photograph, and the notes as an accordion beside it. */}
      <Section tone="night" labelledBy="prep-heading">
        <div className="grid gap-x-14 gap-y-6 lg:grid-cols-12 lg:items-start">
          <div className="relative lg:sticky lg:top-24 lg:col-span-5">
            <RevealImage from="bottom" className="aspect-[16/10] rounded-[20px] sm:aspect-[21/9] sm:rounded-card lg:aspect-[4/5]">
              <Photo name="kili-hikers" fill sizes="(min-width: 1024px) 38vw, 92vw" quality={60} />
            </RevealImage>
            <p className="absolute -bottom-3 right-4 -rotate-2 rounded-full bg-paper px-4 py-1.5 font-script text-[1.35rem] leading-tight text-teal shadow-card lg:-right-4 lg:bottom-8">
              {t('kilimanjaro.prep.note')}
            </p>
          </div>
          <div className="lg:col-span-7">
            <SectionHeading id="prep-heading" eyebrow={t('kilimanjaro.prep.eyebrow')} title={t('kilimanjaro.prep.title')} />
            <div className="mt-4 md:mt-7">
              <NotesAccordion name="climb-prep" tone="night" numbered items={prep} />
            </div>
            <p className="mt-4 max-w-[60ch] text-[0.875rem] leading-relaxed text-paper/65">{t('kilimanjaro.prep.disclaimer')}</p>
            <div className="mt-2 flex flex-wrap gap-x-8">
              <ArrowLink href="/travel-guide" tone="night">
                {t('shared.travelGuide')}
              </ArrowLink>
              <ArrowLink href="/faq" tone="night">
                {t('shared.faq')}
              </ArrowLink>
            </div>
          </div>
        </div>
      </Section>

      {/* Every climb as a card */}
      {trips.items.length > 0 && (
        <Section tone="sheet-sand" labelledBy="climbs-heading">
          <SectionHeading
            id="climbs-heading"
            align="split"
            eyebrow={t('kilimanjaro.climbs.eyebrow')}
            title={t('kilimanjaro.climbs.title')}
            intro={<span className="max-md:hidden">{t('kilimanjaro.climbs.intro')}</span>}
            action={{ href: toursHref('KILIMANJARO'), label: t('kilimanjaro.climbs.all') }}
          />
          <Reveal className="mt-4 md:mt-10 lg:mt-14">
            <TripRail packages={trips.items} locale={locale} label={t('kilimanjaro.climbs.rail')} tone="paper" />
          </Reveal>
        </Section>
      )}

      <QuoteBand photo="kili-camp-tent" title={t('kilimanjaro.band.title')} intro={t('kilimanjaro.band.intro')} />
    </>
  );
}
