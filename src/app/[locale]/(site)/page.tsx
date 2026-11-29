import { Fragment } from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { ArrowRight } from 'lucide-react';
import { getFeaturedPackages, listDestinations, listTestimonials, type PackageCardData } from '@/lib/catalog';
import { DIFFICULTY_KEYS, SERVICE_LINE_KEYS, formatDuration } from '@/lib/format';
import { Link } from '@/i18n/navigation';
import { cn } from '@/lib/cn';
import { routing } from '@/i18n/routing';
import { buildMetadata, organizationLd } from '@/lib/seo';
import { getSettings } from '@/lib/settings';
import { DestinationCard } from '@/components/catalog/DestinationCard';
import { PackageCard } from '@/components/catalog/PackageCard';
import { TanzaniaMap } from '@/components/catalog/TanzaniaMap';
import { Photo } from '@/components/media/Photo';
import { Rail } from '@/components/motion/Rail';
import { Reveal } from '@/components/motion/Reveal';
import { RevealImage } from '@/components/motion/RevealImage';
import { JsonLd } from '@/components/seo/JsonLd';
import { QuoteBand } from '@/components/site/QuoteBand';
import { Section } from '@/components/site/Section';
import { SectionHeading } from '@/components/site/SectionHeading';
import { ROUTES } from '@/components/site/nav';
import { tourHref } from '@/components/tours/query';
import { Hero } from '@/components/home/Hero';
import { QuickTiles } from '@/components/home/QuickTiles';
import { Testimonials } from '@/components/home/Testimonials';
import { WaysIn, type Way } from '@/components/home/WaysIn';

type Props = { params: Promise<{ locale: string }> };

// Four plain facts about how the company works. (messages also hold "group"; four is enough for a strip.)
const WHY_KEYS = ['moshi', 'order', 'direct', 'comfort'] as const;

// The map on tablets: the map on the left, and on the right the places as wrapped chips over the chosen one.
// (By default the map is one tall column below `lg`, which fills an iPad screen with the map alone.)
const MAP_TABLET =
  'md:max-lg:grid-cols-[minmax(0,1.18fr)_minmax(0,1fr)] md:max-lg:items-start md:max-lg:gap-5 md:max-lg:[&_ul]:mx-0 md:max-lg:[&_ul]:flex-wrap md:max-lg:[&_ul]:overflow-visible md:max-lg:[&_ul]:px-0 md:max-lg:[&_ul]:pt-0';

// How the cards after the first two share the row on wide screens.
const REST_SPAN: Record<number, string> = { 1: 'col-span-12', 2: 'col-span-6', 3: 'col-span-4', 4: 'col-span-3' };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: 'home' });
  return buildMetadata({ locale, path: '/', title: t('metaTitle'), description: t('metaDescription') });
}

export default async function HomePage({ params }: Props) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  const [t, m, nav, c, settings, featured, destinations, testimonials] = await Promise.all([
    getTranslations('home'),
    getTranslations('meta'),
    getTranslations('nav'),
    getTranslations('common'),
    getSettings(),
    getFeaturedPackages(6),
    listDestinations(),
    listTestimonials({ featuredOnly: true, perPage: 6 }),
  ]);

  const ways: Way[] = [
    { key: 'safaris', name: nav('safaris'), href: ROUTES.safaris, photo: 'lion-pride', text: t('ways.items.safaris.text'), cta: t('ways.items.safaris.cta') },
    {
      key: 'kilimanjaro',
      name: nav('kilimanjaro'),
      href: ROUTES.kilimanjaro,
      photo: 'kili-summit-snow',
      tile: 'kili-forest',
      text: t('ways.items.kilimanjaro.text'),
      cta: t('ways.items.kilimanjaro.cta'),
    },
    {
      key: 'zanzibar',
      name: nav('zanzibar'),
      href: ROUTES.zanzibar,
      photo: 'zanzibar-aerial-boat',
      tile: 'zanzibar-hammock',
      text: t('ways.items.zanzibar.text'),
      cta: t('ways.items.zanzibar.cta'),
    },
    { key: 'dayTrips', name: nav('dayTrips'), href: ROUTES.dayTrips, photo: 'safari-vehicle-road', text: t('ways.items.dayTrips.text'), cta: t('ways.items.dayTrips.cta') },
    {
      key: 'culture',
      name: m('enums.serviceLine.CULTURAL_ADVENTURE'),
      short: t('ways.items.culture.name'),
      href: tourHref({ type: 'CULTURAL_ADVENTURE' }),
      photo: 'serengeti-balloons',
      text: t('ways.items.culture.text'),
      cta: t('ways.items.culture.cta'),
    },
    { key: 'plan', name: nav('plan'), href: ROUTES.plan, photo: 'serengeti-acacia-sunset', text: t('ways.items.plan.text'), cta: t('ways.items.plan.cta') },
  ];

  const packageCard = (pkg: PackageCardData, sizes: string, wide = false) => (
    <PackageCard
      package={pkg}
      durationLabel={formatDuration(pkg.durationDays, pkg.durationNights, locale)}
      typeLabel={m(SERVICE_LINE_KEYS[pkg.serviceLine])}
      difficultyLabel={pkg.difficulty ? m(DIFFICULTY_KEYS[pkg.difficulty]) : undefined}
      fromLabel={m('from')}
      quoteLabel={m('requestQuote')}
      locale={locale}
      sizes={sizes}
      layout={wide ? 'wide' : 'tall'}
      // The large card gives its words more of the width, and a calmer title on narrow laptops and iPads held
      // sideways, so a long title is not cut short.
      photoClassName={wide ? 'lg:!w-[42%] xl:!w-[47%]' : undefined}
      className={wide ? 'lg:max-xl:[&_h3]:text-[1.7rem]' : undefined}
    />
  );

  const [lead, second, ...rest] = featured;

  return (
    <>
      <JsonLd data={organizationLd(settings)} />

      <Hero nextId="ways-in" />

      {/* Kinds of trip: a row of photo tiles on phones and tablets, the hover chooser on wide screens */}
      <Section id="ways-in" labelledBy="home-ways" space="none" className="scroll-mt-16" innerClassName="py-5 md:py-8 lg:py-20">
        <SectionHeading id="home-ways" align="split" title={t('ways.title')} intro={t('ways.intro')} note={t('ways.note')} className="max-lg:sr-only" />
        <QuickTiles ways={ways} label={t('ways.label')} note={t('ways.note')} className="lg:hidden" />
        <WaysIn ways={ways} label={t('ways.label')} className="mt-12 max-lg:hidden" />
      </Section>

      {/* Featured trips: a swipe rail on phones and tablets; on wide screens one large card, one beside it, the rest in a row */}
      {lead && (
        <Section tone="sheet-sand" labelledBy="home-featured">
          <SectionHeading
            id="home-featured"
            align="split"
            eyebrow={t('featured.eyebrow')}
            title={t('featured.title')}
            // Phones get the title and the link only; the supporting line joins from tablets up.
            intro={<span className="max-md:hidden">{t('featured.intro')}</span>}
            action={{ href: ROUTES.tours, label: t('featured.viewAll') }}
          />
          <Rail
            label={t('featured.title')}
            prevLabel={c('carousel.previous')}
            nextLabel={c('carousel.next')}
            tone="paper"
            bleed
            progress
            itemClassName="w-[80%] sm:w-[46%]"
            gapClassName="gap-3.5 md:gap-5"
            className="mt-2 md:mt-8 lg:hidden"
          >
            {featured.map((pkg) => (
              <Fragment key={pkg.id}>{packageCard(pkg, '(min-width: 640px) 46vw, 80vw')}</Fragment>
            ))}
          </Rail>
          <div className="mt-12 grid grid-cols-12 gap-5 max-lg:hidden xl:gap-6">
            <Reveal className={second ? 'col-span-8' : 'col-span-12'}>{packageCard(lead, '(min-width: 1280px) 460px, 36vw', true)}</Reveal>
            {second && (
              <Reveal className="col-span-4" delay={110}>
                {packageCard(second, '(min-width: 1280px) 400px, 31vw')}
              </Reveal>
            )}
            {rest.map((pkg, index) => (
              <Reveal key={pkg.id} className={REST_SPAN[rest.length] ?? 'col-span-3'} delay={index * 90}>
                {packageCard(pkg, rest.length > 3 ? '(min-width: 1280px) 300px, 23vw' : '(min-width: 1280px) 400px, 31vw')}
              </Reveal>
            ))}
          </div>
        </Section>
      )}

      {/* A window on the living landscape */}
      <Section tone="window">{t('windows.first')}</Section>

      {/* The map: the part people play with */}
      {destinations.length > 0 && (
        <Section labelledBy="home-map">
          <SectionHeading id="home-map" align="split" title={t('map.title')} intro={t('map.intro')} note={t('map.note')} />
          <TanzaniaMap
            tone="paper"
            destinations={destinations}
            exploreLabel={c('map.explore')}
            mapLabel={c('map.label')}
            listLabel={c('map.list')}
            placeLabels={{
              victoria: c('map.victoria'),
              tanganyika: c('map.tanganyika'),
              nyasa: c('map.nyasa'),
              ocean: c('map.ocean'),
              zanzibar: c('map.zanzibar'),
              pemba: c('map.pemba'),
              mafia: c('map.mafia'),
            }}
            className={cn('mt-5 md:mt-8 lg:mt-12', MAP_TABLET)}
          />
        </Section>
      )}

      {/* Destinations: a rail of square photographs */}
      {destinations.length > 0 && (
        <Section tone="sheet-sand" labelledBy="home-destinations">
          <SectionHeading
            id="home-destinations"
            title={t('destinations.title')}
            action={{ href: ROUTES.destinations, label: t('destinations.viewAll') }}
          />
          <Rail
            label={t('destinations.title')}
            prevLabel={c('carousel.previous')}
            nextLabel={c('carousel.next')}
            tone="paper"
            bleed
            progress
            itemClassName="w-[68%] sm:w-[38%] lg:w-[23.4%]"
            gapClassName="gap-3.5 md:gap-5"
            className="mt-4 md:mt-7 lg:mt-10"
          >
            {destinations.slice(0, 8).map((place, index) => (
              <DestinationCard
                key={place.slug}
                destination={place}
                photoClassName="aspect-square"
                index={index + 1}
                countLabel={m('tripCount', { count: place.packageCount })}
                sizes="(min-width: 1024px) 24vw, (min-width: 640px) 38vw, 68vw"
              />
            ))}
          </Rail>
        </Section>
      )}

      <Section tone="window">{t('windows.second')}</Section>

      {/* How the company works: four plain facts under a photograph */}
      <Section labelledBy="home-why">
        <div className="grid gap-x-12 gap-y-5 md:gap-y-8 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-5 lg:pb-2">
            <SectionHeading id="home-why" eyebrow={t('why.eyebrow')} title={t('why.title')} intro={t('why.intro')} />
            <Link
              href={ROUTES.about}
              className="group/more mt-1 inline-flex min-h-11 items-center gap-1.5 text-[0.94rem] font-semibold text-teal transition-colors hover:text-forest md:mt-2"
            >
              {nav('about')}
              <ArrowRight aria-hidden className="size-4 transition-transform duration-300 group-hover/more:translate-x-1" />
            </Link>
          </div>
          <div className="relative lg:col-span-7">
            <RevealImage from="right" className="aspect-[2/1] rounded-[20px] shadow-card md:aspect-[21/9] md:rounded-card lg:aspect-[16/8]">
              <Photo name="kili-zebras" fill quality={60} sizes="(min-width: 1024px) 52vw, 92vw" className="object-[50%_38%]" />
            </RevealImage>
            {/* The margin note, written on a slip of paper tucked under the photograph's corner. */}
            <p className="absolute -bottom-3 left-4 -rotate-2 lg:bottom-4 rounded-[6px] bg-paper px-3.5 py-1.5 font-script text-[1.35rem] leading-[1.05] text-teal shadow-card md:left-6 md:text-[1.7rem]">
              {t('why.note')}
            </p>
            {/* Where all this is written from: a plain fact, set like a caption under the photograph. */}
            <p className="mt-3 text-right text-[0.8125rem] leading-none text-ink/60 max-lg:hidden">
              {t('hero.place')}
              <span className="ml-3 tabular-nums text-ink/45" aria-hidden="true">
                3°21′S&ensp;37°20′E
              </span>
            </p>
          </div>
        </div>

        <ol className="mt-8 grid gap-x-8 md:mt-12 md:grid-cols-2 lg:mt-14 lg:grid-cols-4 lg:gap-x-10">
          {WHY_KEYS.map((key, index) => (
            <Reveal
              as="li"
              key={key}
              delay={index * 80}
              className="grid grid-cols-[2.25rem_1fr] gap-x-2 border-t border-ink/10 py-4 md:py-5 lg:block lg:pb-0 lg:pt-5"
            >
              <span className="pt-0.5 font-display text-[1.15rem] leading-none text-teal lg:text-[1.05rem]" aria-hidden="true">
                {String(index + 1).padStart(2, '0')}
              </span>
              <div className="lg:mt-3">
                <h3 className="text-[1.2rem] leading-[1.15] text-ink lg:text-[1.4rem]">{t(`why.items.${key}.title`)}</h3>
                <p className="mt-1.5 text-[0.95rem] leading-relaxed text-ink/75">{t(`why.items.${key}.text`)}</p>
              </div>
            </Reveal>
          ))}
        </ol>
      </Section>

      {/* Travellers' words: only when staff have published some */}
      {testimonials.items.length > 0 && <Testimonials items={testimonials.items} />}

      {/* The newsletter form now lives in the footer, directly below, on every page. */}
      <QuoteBand />
    </>
  );
}
