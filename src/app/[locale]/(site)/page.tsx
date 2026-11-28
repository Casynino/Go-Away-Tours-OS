import { Fragment } from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { getFeaturedPackages, listDestinations, listTestimonials, type PackageCardData } from '@/lib/catalog';
import { DIFFICULTY_KEYS, SERVICE_LINE_KEYS, formatDuration } from '@/lib/format';
import { routing } from '@/i18n/routing';
import { buildMetadata, organizationLd } from '@/lib/seo';
import { getSettings } from '@/lib/settings';
import { DestinationCard } from '@/components/catalog/DestinationCard';
import { PackageCard } from '@/components/catalog/PackageCard';
import { TanzaniaMap } from '@/components/catalog/TanzaniaMap';
import { Photo } from '@/components/media/Photo';
import { Marquee } from '@/components/motion/Marquee';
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
import { NewsletterForm } from '@/components/home/NewsletterForm';
import { Testimonials } from '@/components/home/Testimonials';
import { WaysIn, type Way } from '@/components/home/WaysIn';

type Props = { params: Promise<{ locale: string }> };

const WHY_KEYS = ['moshi', 'order', 'direct', 'group', 'comfort'] as const;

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
    { key: 'safaris', name: nav('safaris'), href: ROUTES.safaris, photo: 'jeep-buffalo-herd', text: t('ways.items.safaris.text'), cta: t('ways.items.safaris.cta') },
    { key: 'kilimanjaro', name: nav('kilimanjaro'), href: ROUTES.kilimanjaro, photo: 'kili-summit-snow', text: t('ways.items.kilimanjaro.text'), cta: t('ways.items.kilimanjaro.cta') },
    { key: 'zanzibar', name: nav('zanzibar'), href: ROUTES.zanzibar, photo: 'zanzibar-aerial-boat', text: t('ways.items.zanzibar.text'), cta: t('ways.items.zanzibar.cta') },
    { key: 'dayTrips', name: nav('dayTrips'), href: ROUTES.dayTrips, photo: 'safari-vehicle-road', text: t('ways.items.dayTrips.text'), cta: t('ways.items.dayTrips.cta') },
    { key: 'culture', name: m('enums.serviceLine.CULTURAL_ADVENTURE'), href: tourHref({ type: 'CULTURAL_ADVENTURE' }), photo: 'serengeti-balloons', text: t('ways.items.culture.text'), cta: t('ways.items.culture.cta') },
  ];

  const packageCard = (pkg: PackageCardData, sizes: string) => (
    <PackageCard
      package={pkg}
      durationLabel={formatDuration(pkg.durationDays, pkg.durationNights, locale)}
      typeLabel={m(SERVICE_LINE_KEYS[pkg.serviceLine])}
      difficultyLabel={pkg.difficulty ? m(DIFFICULTY_KEYS[pkg.difficulty]) : undefined}
      fromLabel={m('from')}
      quoteLabel={m('requestQuote')}
      locale={locale}
      sizes={sizes}
    />
  );

  // Names for the moving band: the places, then any named routes among the featured trips.
  const routeNames = featured.map((pkg) => pkg.routeName).filter((name): name is string => Boolean(name));
  const bandNames = [...new Set([...destinations.map((place) => place.name), ...routeNames])];

  return (
    <>
      <JsonLd data={organizationLd(settings)} />

      <Hero nextId="ways-in" />

      {/* Ways in: pick a kind of trip */}
      <Section tone="sand" id="ways-in" labelledBy="home-ways" className="scroll-mt-16">
        <SectionHeading id="home-ways" tone="paper" align="split" title={t('ways.title')} intro={t('ways.intro')} note={t('ways.note')} />
        <div className="mt-8 lg:mt-14">
          <WaysIn ways={ways} label={t('ways.label')} />
        </div>
      </Section>

      {/* Featured trips: a swipe rail on phones and tablets, a staggered grid on wide screens */}
      {featured.length > 0 && (
        <Section tone="deep" labelledBy="home-featured">
          <SectionHeading
            id="home-featured"
            align="split"
            eyebrow={t('featured.eyebrow')}
            title={t('featured.title')}
            intro={t('featured.intro')}
            action={{ href: ROUTES.tours, label: t('featured.viewAll') }}
          />
          <Rail
            label={t('featured.title')}
            prevLabel={c('carousel.previous')}
            nextLabel={c('carousel.next')}
            bleed
            progress
            itemClassName="w-[82%] sm:w-[46%]"
            className="mt-9 lg:hidden"
          >
            {featured.map((pkg) => (
              <Fragment key={pkg.id}>{packageCard(pkg, '(min-width: 640px) 46vw, 82vw')}</Fragment>
            ))}
          </Rail>
          <ul className="mt-14 hidden items-start gap-6 lg:grid lg:grid-cols-3 lg:pb-4 lg:[&>li:nth-child(3n+2)]:mt-16">
            {featured.map((pkg, index) => (
              <Reveal as="li" key={pkg.id} delay={(index % 3) * 110}>
                {packageCard(pkg, '(min-width: 1280px) 400px, 31vw')}
              </Reveal>
            ))}
          </ul>
        </Section>
      )}

      {/* The map: the part people play with */}
      {destinations.length > 0 && (
        <Section tone="night" labelledBy="home-map">
          <SectionHeading id="home-map" title={t('map.title')} intro={t('map.intro')} note={t('map.note')} />
          <TanzaniaMap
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
            className="mt-8 lg:mt-12"
          />
        </Section>
      )}

      {/* Destinations */}
      {destinations.length > 0 && (
        <Section tone="paper" labelledBy="home-destinations">
          <SectionHeading
            id="home-destinations"
            tone="paper"
            align="split"
            title={t('destinations.title')}
            intro={t('destinations.intro')}
            action={{ href: ROUTES.destinations, label: t('destinations.viewAll') }}
          />
          <Rail
            label={t('destinations.title')}
            prevLabel={c('carousel.previous')}
            nextLabel={c('carousel.next')}
            tone="paper"
            bleed
            progress
            itemClassName="w-[72%] sm:w-[40%] lg:w-[23.5%]"
            className="mt-9 lg:mt-14"
          >
            {destinations.slice(0, 8).map((place, index) => (
              <DestinationCard key={place.slug} destination={place} index={index + 1} countLabel={m('tripCount', { count: place.packageCount })} />
            ))}
          </Rail>
        </Section>
      )}

      {/* A slow band of place and route names */}
      {bandNames.length > 0 && (
        <div className="relative isolate overflow-clip bg-teal text-paper">
          <div aria-hidden="true" className="contour-lines-light absolute inset-0 -z-10" />
          <Marquee duration={Math.max(40, bandNames.length * 7)} className="py-6 md:py-8">
            {(bandNames.length < 5 ? [...bandNames, ...bandNames] : bandNames).map((name, index) => (
              <span key={`${name}-${index}`} className="flex items-center">
                <span className="mx-6 whitespace-nowrap font-display text-[clamp(1.6rem,3.6vw,2.75rem)] leading-none md:mx-9">{name}</span>
                <span aria-hidden="true" className="h-px w-8 bg-sun md:w-12" />
              </span>
            ))}
          </Marquee>
        </div>
      )}

      {/* How the company works: plain facts beside a tall photograph that stays put while the list is read */}
      <Section tone="sand" labelledBy="home-why">
        <div className="grid gap-x-12 gap-y-10 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <div className="lg:sticky lg:top-28">
              <RevealImage from="left" className="aspect-[4/3] rounded-[14px] sm:aspect-[16/9] lg:aspect-[4/5]">
                <Photo name="kili-zebras" fill quality={60} sizes="(min-width: 1024px) 40vw, 92vw" className="object-[50%_40%]" />
              </RevealImage>
              {/* The margin note, written on a slip of paper tucked under the photograph's corner. */}
              <p className="relative -mt-5 ml-4 inline-block max-w-[80%] -rotate-2 rounded-[4px] bg-paper px-4 py-2 font-script text-[1.6rem] leading-[1.05] text-teal lg:ml-6 lg:text-[1.9rem]">
                {t('why.note')}
              </p>
            </div>
          </div>

          <div className="lg:col-span-6 lg:col-start-7">
            <SectionHeading id="home-why" tone="paper" eyebrow={t('why.eyebrow')} title={t('why.title')} intro={t('why.intro')} />
            <ol className="mt-8 border-t border-ink/12">
              {WHY_KEYS.map((key, index) => (
                <Reveal as="li" key={key} delay={index * 70} className="grid grid-cols-[2.75rem_1fr] gap-x-3 border-b border-ink/12 py-5 lg:grid-cols-[4rem_1fr]">
                  <span className="font-display text-[1.6rem] leading-none text-teal lg:text-[2rem]" aria-hidden="true">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <div>
                    <h3 className="text-[1.35rem] leading-tight text-ink lg:text-[1.5rem]">{t(`why.items.${key}.title`)}</h3>
                    <p className="mt-1.5 leading-relaxed text-ink/75">{t(`why.items.${key}.text`)}</p>
                  </div>
                </Reveal>
              ))}
            </ol>
          </div>
        </div>
      </Section>

      {/* Travellers' words: only when staff have published some */}
      {testimonials.items.length > 0 && <Testimonials items={testimonials.items} />}

      <QuoteBand />

      {/* Newsletter */}
      <Section tone="deep" space="md" labelledBy="home-newsletter">
        <div className="grid items-center gap-x-12 gap-y-8 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <SectionHeading id="home-newsletter" title={t('newsletter.title')} intro={t('newsletter.intro')} note={t('newsletter.note')} />
            <NewsletterForm className="mt-7 max-w-xl" />
          </div>
          <RevealImage from="right" className="hidden aspect-[5/4] rounded-[14px] lg:col-span-5 lg:col-start-8 lg:block">
            <Photo name="dhow-silhouette" fill quality={60} sizes="(min-width: 1024px) 36vw, 1px" />
          </RevealImage>
        </div>
      </Section>
    </>
  );
}
