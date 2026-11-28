// Kilimanjaro Climbing: photo hero, a route explorer with altitude profiles drawn from the itineraries, preparation notes.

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
import { Marquee } from '@/components/motion/Marquee';
import { Reveal } from '@/components/motion/Reveal';
import { RevealImage } from '@/components/motion/RevealImage';
import { JsonLd } from '@/components/seo/JsonLd';
import { Breadcrumbs } from '@/components/site/Breadcrumbs';
import { ButtonLink } from '@/components/site/ButtonLink';
import { QuoteBand } from '@/components/site/QuoteBand';
import { Section } from '@/components/site/Section';
import { SectionHeading } from '@/components/site/SectionHeading';
import { buttonClass } from '@/components/ui/Button';
import { buildClimbs } from '@/components/services/climb-data';
import { RouteExplorer } from '@/components/services/RouteExplorer';
import { ArrowLink, EmptyTrips, ServiceMotion, TripRail, noteItems, toursHref } from '@/components/services/shared';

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
  // Camp names for the moving band, as they are written in the itineraries.
  const camps = [...new Set(climbs.flatMap((climb) => climb.points.filter((point) => point.end).map((point) => point.name)))].slice(0, 14);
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
        photo="kili-peak"
        imageClassName="object-[50%_38%]"
        eyebrow={t('kilimanjaro.hero.eyebrow')}
        title={t('kilimanjaro.hero.title')}
        intro={t('kilimanjaro.hero.intro')}
        note={t('kilimanjaro.hero.note')}
        breadcrumb={<Breadcrumbs items={[{ label: m('breadcrumbHome'), href: '/' }, { label: nav('kilimanjaro') }]} />}
        actions={
          <>
            <a href="#routes" className={buttonClass('primary', 'md')}>
              {t('kilimanjaro.hero.compare')}
            </a>
            <ButtonLink href="/plan-your-trip" variant="secondary">
              {nav('plan')}
            </ButtonLink>
          </>
        }
      />

      {/* Route explorer */}
      <Section tone="deep" id="routes" labelledBy="routes-heading" className="scroll-mt-20">
        <SectionHeading
          id="routes-heading"
          align="split"
          eyebrow={t('kilimanjaro.explorer.eyebrow')}
          title={t('kilimanjaro.explorer.title')}
          intro={t('kilimanjaro.explorer.intro')}
        />
        <div className="mt-10 lg:mt-14">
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
                scroll: t('kilimanjaro.explorer.scroll'),
              }}
            />
          ) : (
            <EmptyTrips title={t('kilimanjaro.explorer.emptyTitle')} body={t('kilimanjaro.explorer.emptyBody')} actionLabel={t('shared.emptyAction')} />
          )}
        </div>

        {onRequest.length > 0 && (
          <Reveal className="mt-12 border-t pt-8 hairline lg:mt-16">
            <h3 className="text-[1.45rem] text-paper">{t('kilimanjaro.others.title')}</h3>
            <ul className="mt-4 grid gap-x-12 gap-y-6 md:grid-cols-2">
              {onRequest.map((category) => (
                <li key={category.slug}>
                  <p className="font-semibold text-paper">{category.name}</p>
                  {category.description && <p className="mt-1 leading-relaxed text-mist">{category.description}</p>}
                  <ArrowLink href="/plan-your-trip" className="mt-1 text-[0.95rem]">
                    {t('kilimanjaro.others.action')}
                  </ArrowLink>
                </li>
              ))}
            </ul>
          </Reveal>
        )}
      </Section>

      {camps.length > 3 && (
        <div className="relative bg-night">
          <Marquee duration={70} className="border-y py-5 hairline">
            {camps.map((camp) => (
              <span key={camp} className="mx-7 flex items-center gap-14 font-display text-[1.75rem] text-paper/75 lg:text-[2.25rem]">
                {camp}
                <span aria-hidden className="size-1.5 rounded-full bg-sun" />
              </span>
            ))}
          </Marquee>
        </div>
      )}

      {/* Every climb as a card */}
      {trips.items.length > 0 && (
        <Section tone="paper" labelledBy="climbs-heading">
          <SectionHeading
            id="climbs-heading"
            tone="paper"
            align="split"
            eyebrow={t('kilimanjaro.climbs.eyebrow')}
            title={t('kilimanjaro.climbs.title')}
            intro={t('kilimanjaro.climbs.intro')}
            action={{ href: toursHref('KILIMANJARO'), label: t('kilimanjaro.climbs.all') }}
          />
          <Reveal className="mt-10 lg:mt-14">
            <TripRail packages={trips.items} locale={locale} label={t('kilimanjaro.climbs.rail')} tone="paper" />
          </Reveal>
        </Section>
      )}

      {/* Preparation */}
      <Section tone="sand" labelledBy="prep-heading">
        <div className="grid gap-x-12 gap-y-10 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <div className="relative lg:sticky lg:top-28">
              <RevealImage from="bottom" className="aspect-[4/5] rounded-[14px] sm:aspect-[16/10] lg:aspect-[4/5]">
                <Photo name="kili-hikers" fill sizes="(min-width: 1024px) 38vw, 92vw" quality={60} />
              </RevealImage>
              <p className="absolute -bottom-4 right-4 max-w-[70%] -rotate-2 rounded-[10px] bg-paper px-4 py-2 font-script text-[1.5rem] leading-tight text-teal">
                {t('kilimanjaro.prep.note')}
              </p>
            </div>
          </div>
          <div className="lg:col-span-6 lg:col-start-7">
            <SectionHeading id="prep-heading" tone="paper" eyebrow={t('kilimanjaro.prep.eyebrow')} title={t('kilimanjaro.prep.title')} />
            <ol className="mt-8 border-t border-ink/15">
              {prep.map((item, i) => (
                <Reveal as="li" key={item.title} delay={i * 90} className="grid grid-cols-[3.5rem_1fr] gap-x-4 border-b border-ink/15 py-6 sm:grid-cols-[5rem_1fr]">
                  <span aria-hidden className="font-display text-[2.5rem] leading-none text-teal sm:text-[3.25rem]">
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <div>
                    <h3 className="text-[1.45rem] leading-tight text-ink">{item.title}</h3>
                    <p className="mt-2 max-w-[58ch] leading-relaxed text-ink/75">{item.body}</p>
                  </div>
                </Reveal>
              ))}
            </ol>
            <p className="mt-5 max-w-[58ch] text-[0.9rem] leading-relaxed text-ink/65">{t('kilimanjaro.prep.disclaimer')}</p>
            <div className="mt-5 flex flex-wrap gap-x-8 gap-y-1">
              <ArrowLink href="/travel-guide" tone="paper">
                {t('shared.travelGuide')}
              </ArrowLink>
              <ArrowLink href="/faq" tone="paper">
                {t('shared.faq')}
              </ArrowLink>
            </div>
          </div>
        </div>
      </Section>

      <QuoteBand photo="kili-camp-tent" title={t('kilimanjaro.band.title')} intro={t('kilimanjaro.band.intro')} />
    </>
  );
}
