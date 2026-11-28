// Tour Package Details: the template every package page is built from. All content comes from the database
// through getPackageBySlug; a price is printed only when the package really has one.

import type { Metadata } from 'next';
import type { ServiceLine, TravelStyle } from '@prisma/client';
import { notFound } from 'next/navigation';
import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { routing } from '@/i18n/routing';
import { ArrowRight, ArrowUpRight, Check, Minus } from 'lucide-react';
import { Link } from '@/i18n/navigation';
import { getPackageBySlug, getRelatedPackages, type PricingRuleData } from '@/lib/catalog';
import {
  ACCOMMODATION_TIER_KEYS,
  DIFFICULTY_KEYS,
  SERVICE_LINE_KEYS,
  TRAVEL_STYLE_KEYS,
  formatDateRange,
  formatDuration,
  formatPrice,
  isoDate,
} from '@/lib/format';
import { PHOTOS, type PhotoName } from '@/lib/media';
import { absoluteUrl, breadcrumbLd, buildMetadata, touristTripLd } from '@/lib/seo';
import { cn } from '@/lib/cn';
import { PackageCard } from '@/components/catalog/PackageCard';
import { PriceTag } from '@/components/catalog/PriceTag';
import { TanzaniaMap } from '@/components/catalog/TanzaniaMap';
import { Photo } from '@/components/media/Photo';
import { KenBurns } from '@/components/motion/KenBurns';
import { Parallax } from '@/components/motion/Parallax';
import { Rail } from '@/components/motion/Rail';
import { Reveal } from '@/components/motion/Reveal';
import { RevealImage } from '@/components/motion/RevealImage';
import { JsonLd } from '@/components/seo/JsonLd';
import { Breadcrumbs } from '@/components/site/Breadcrumbs';
import { ButtonLink } from '@/components/site/ButtonLink';
import { QuoteBand } from '@/components/site/QuoteBand';
import { BeforeYouGo } from '@/components/editorial/BeforeYouGo';
import { Section } from '@/components/site/Section';
import { SectionHeading } from '@/components/site/SectionHeading';
import { WhatsAppButton } from '@/components/site/WhatsAppButton';
import { ActionBar } from '@/components/tours/ActionBar';
import { Gallery } from '@/components/tours/Gallery';
import { ItineraryTimeline } from '@/components/tours/ItineraryTimeline';
import { SectionNav, type SectionNavItem } from '@/components/tours/SectionNav';

type Props = { params: Promise<{ locale: string; slug: string }> };

// Stock photographs used only when a package has no photo of its own, and behind the prices band.
const FALLBACK_HERO: Record<ServiceLine, PhotoName> = {
  SAFARI: 'serengeti-acacia-sunset',
  KILIMANJARO: 'kili-peak',
  ZANZIBAR: 'zanzibar-beach-palms',
  CULTURAL_ADVENTURE: 'manyara-lake',
  DAY_TRIP: 'kili-giraffes',
};
const PRICE_BACKDROP: Record<ServiceLine, PhotoName> = {
  SAFARI: 'zebras-plain',
  KILIMANJARO: 'kili-camp-tent',
  ZANZIBAR: 'dhow-silhouette',
  CULTURAL_ADVENTURE: 'safari-vehicle-road',
  DAY_TRIP: 'kili-zebras',
};
const CLOSING: Record<ServiceLine, PhotoName> = {
  SAFARI: 'giraffe-golden',
  KILIMANJARO: 'kili-trail',
  ZANZIBAR: 'dhow-sunset',
  CULTURAL_ADVENTURE: 'elephants-sunset',
  DAY_TRIP: 'giraffe-golden',
};

const ANCHOR = 'scroll-mt-20 md:scroll-mt-[8.5rem]';

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  const pkg = await getPackageBySlug(slug);
  if (!pkg) return {};
  const fallback = PHOTOS[FALLBACK_HERO[pkg.serviceLine]];
  return buildMetadata({
    locale,
    path: `/tours/${pkg.slug}`,
    title: pkg.seoTitle || pkg.title,
    description: pkg.seoDescription || pkg.summary || pkg.description || pkg.title,
    image: pkg.heroImageUrl ?? fallback.src,
    imageAlt: pkg.heroImageUrl ? pkg.heroImageAlt : fallback.alt,
  });
}

export default async function TourPage({ params }: Props) {
  const { locale, slug } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  const pkg = await getPackageBySlug(slug);
  if (!pkg) notFound();

  const [t, m, nav, c, related] = await Promise.all([
    getTranslations('packages.detail'),
    getTranslations('meta'),
    getTranslations('nav'),
    getTranslations('common'),
    getRelatedPackages(pkg, 4),
  ]);

  const url = absoluteUrl(locale, `/tours/${pkg.slug}`);
  const typeLabel = m(SERVICE_LINE_KEYS[pkg.serviceLine]);
  const duration = formatDuration(pkg.durationDays, pkg.durationNights, locale);
  const quoteHref = `/request-quote?tour=${encodeURIComponent(pkg.slug)}`;
  const fallbackHero = PHOTOS[FALLBACK_HERO[pkg.serviceLine]];
  const hasPrice = pkg.startingPrice !== null && Number(pkg.startingPrice) > 0;

  // ── Key facts ──
  const sameEnds = pkg.startLocation && pkg.endLocation && pkg.startLocation === pkg.endLocation;
  const groupSize =
    pkg.maxTravelers === null
      ? t('facts.groupFrom', { min: pkg.minTravelers })
      : pkg.maxTravelers === pkg.minTravelers
        ? t('facts.groupExact', { max: pkg.maxTravelers })
        : t('facts.groupRange', { min: pkg.minTravelers, max: pkg.maxTravelers });
  const facts = [
    { label: t('facts.duration'), value: duration },
    { label: t('facts.type'), value: typeLabel },
    { label: t('facts.difficulty'), value: pkg.difficulty ? m(DIFFICULTY_KEYS[pkg.difficulty]) : null },
    { label: t('facts.route'), value: pkg.routeName },
    { label: t('facts.groupSize'), value: groupSize },
    { label: t('facts.travelStyle'), value: pkg.travelStyles.map((style) => m(TRAVEL_STYLE_KEYS[style])).join(' · ') || null },
    ...(sameEnds
      ? [{ label: t('facts.startEnd'), value: pkg.startLocation }]
      : [
          { label: t('facts.start'), value: pkg.startLocation },
          { label: t('facts.end'), value: pkg.endLocation },
        ]),
  ].filter((fact): fact is { label: string; value: string } => Boolean(fact.value));

  // ── Itinerary ──
  const days = pkg.itinerary;
  // The itinerary is the source of truth for its own length: if it ever differs from the stated duration,
  // the section shows what is actually listed rather than repeating a number that does not match.
  const itineraryLength = days.length === pkg.durationDays ? duration : formatDuration(days.length, null, locale);

  // ── Overview ──
  const paragraphs = (pkg.description ?? '')
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
  const sidePhoto = pkg.images[1] ?? pkg.images[0] ?? null;
  const itineraryPhoto = pkg.images[2] ?? null;
  const mapped = pkg.destinations.filter((d) => d.latitude !== null && d.longitude !== null);

  // ── Prices ──
  const priceGroups = new Map<TravelStyle | 'ANY', PricingRuleData[]>();
  for (const rule of pkg.pricing) {
    const key = rule.travelStyle ?? 'ANY';
    priceGroups.set(key, [...(priceGroups.get(key) ?? []), rule]);
  }
  const hasDates = pkg.availability.length > 0;
  const hasRules = pkg.pricing.length > 0;

  const sections: SectionNavItem[] = [
    { id: 'overview', label: t('nav.overview') },
    { id: 'itinerary', label: t('nav.itinerary') },
    { id: 'included', label: t('nav.included') },
    { id: 'prices', label: t('nav.prices') },
    ...(pkg.images.length > 0 ? [{ id: 'gallery', label: t('nav.gallery') }] : []),
  ];

  const mainAction = (size: 'md' | 'sm', tone: 'night' | 'paper') =>
    pkg.isBookable ? (
      <ButtonLink href={quoteHref} size={size} tone={tone}>
        {m('requestQuote')}
      </ButtonLink>
    ) : (
      <ButtonLink href="/contact" size={size} tone={tone}>
        {t('cta.contact')}
      </ButtonLink>
    );

  const paxLabel = (rule: PricingRuleData) =>
    rule.minPax !== null && rule.maxPax !== null
      ? rule.minPax === rule.maxPax
        ? String(rule.minPax)
        : t('prices.paxRange', { min: rule.minPax, max: rule.maxPax })
      : rule.minPax !== null
        ? t('prices.paxFrom', { min: rule.minPax })
        : rule.maxPax !== null
          ? t('prices.paxUpTo', { max: rule.maxPax })
          : t('prices.anyPax');

  return (
    <>
      <JsonLd
        data={[
          touristTripLd(pkg, url),
          breadcrumbLd([
            { name: m('breadcrumbHome'), url: absoluteUrl(locale, '/') },
            { name: nav('tours'), url: absoluteUrl(locale, '/tours') },
            { name: pkg.title, url },
          ]),
        ]}
      />

      {/* ───────────── Hero ───────────── */}
      <section className="relative isolate flex min-h-[max(88dvh,40rem)] overflow-hidden bg-night text-paper">
        <div className="absolute inset-0 -z-20 overflow-hidden">
          <KenBurns toward="right" duration={30}>
            {pkg.heroImageUrl ? (
              <Photo src={pkg.heroImageUrl} alt={pkg.heroImageAlt ?? ''} fill priority sizes="100vw" />
            ) : (
              <Photo name={FALLBACK_HERO[pkg.serviceLine]} alt={fallbackHero.alt} fill priority sizes="100vw" />
            )}
          </KenBurns>
        </div>
        <div aria-hidden className="hero-scrim pointer-events-none absolute inset-0 -z-10" />

        <div className="relative mx-auto flex w-full max-w-7xl flex-col px-safe pt-28 lg:px-10 lg:pt-36">
          <div className="rise-in mb-8 w-fit" style={{ animationDelay: '60ms' }}>
            <Breadcrumbs
              items={[{ label: m('breadcrumbHome'), href: '/' }, { label: nav('tours'), href: '/tours' }, { label: pkg.title }]}
            />
          </div>

          <div className="mt-auto grid items-end gap-x-10 gap-y-7 pb-8 lg:grid-cols-12 lg:pb-10">
            <div className="lg:col-span-8">
              <p className="rise-in eyebrow flex items-center gap-3" style={{ animationDelay: '80ms' }}>
                <span aria-hidden className="h-px w-8 bg-sun" />
                {[typeLabel, pkg.categoryName].filter(Boolean).join(' · ')}
              </p>
              <h1
                className="rise-in mt-4 max-w-[17ch] text-[clamp(2.5rem,6.6vw,5.25rem)] leading-[0.99] text-paper"
                style={{ animationDelay: '140ms' }}
              >
                {pkg.title}
              </h1>
              {pkg.summary && (
                <p className="rise-in mt-5 max-w-[56ch] text-[1.0625rem] leading-relaxed text-sand lg:text-lg" style={{ animationDelay: '240ms' }}>
                  {pkg.summary}
                </p>
              )}
            </div>

            <div className="rise-in lg:col-span-4 lg:justify-self-end lg:text-right" style={{ animationDelay: '340ms' }}>
              <p className="text-sm text-mist">{t('price.label')}</p>
              <p className="mt-1">
                <PriceTag
                  price={pkg.startingPrice}
                  currency={pkg.startingCurrency}
                  fromLabel={m('from')}
                  quoteLabel={t('price.onRequest')}
                  locale={locale}
                  size="lg"
                  className={cn(!hasPrice && '!font-display !text-[1.75rem] !font-normal !leading-tight !text-paper')}
                />
              </p>
              {!pkg.isBookable && (
                <p className="mt-3 max-w-[30ch] text-[0.95rem] leading-snug text-sand lg:ml-auto">
                  <span className="block font-semibold text-sun">{t('cta.notBookable')}</span>
                  {t('cta.notBookableHint')}
                </p>
              )}
              <div className="mt-5 flex flex-wrap items-center gap-3 lg:justify-end">
                {mainAction('md', 'night')}
                <WhatsAppButton variant="inline" tone="night" message={t('cta.whatsapp', { title: pkg.title })} />
              </div>
            </div>
          </div>

          {/* Key facts: a swipe row on phones, a ruled strip from tablet up. */}
          <dl
            aria-label={t('facts.label')}
            className="rail-track rise-in -mx-4 flex snap-x gap-x-0 overflow-x-auto border-t border-paper/20 px-4 sm:mx-0 sm:px-0 md:flex-wrap md:overflow-visible"
            style={{ animationDelay: '460ms' }}
          >
            {facts.map((fact, i) => (
              <div
                key={fact.label}
                className={cn(
                  'shrink-0 snap-start py-5 pr-7 md:min-w-[9.5rem] md:flex-1 md:shrink',
                  i > 0 && 'border-l border-paper/15 pl-5 md:pl-6',
                )}
              >
                <dt className="whitespace-nowrap text-[0.8125rem] text-mist">{fact.label}</dt>
                <dd className="mt-1 max-w-[16rem] whitespace-nowrap font-display text-[1.2rem] leading-snug text-paper md:whitespace-normal lg:text-[1.35rem]">
                  {fact.value}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* ───────────── Sticky "on this page" bar (tablet and up) ───────────── */}
      <SectionNav items={sections} label={t('nav.label')}>
        <span className="hidden lg:block">
          <PriceTag
            price={pkg.startingPrice}
            currency={pkg.startingCurrency}
            fromLabel={m('from')}
            quoteLabel={t('price.onRequest')}
            locale={locale}
            tone="paper"
            size="sm"
          />
        </span>
        {mainAction('sm', 'paper')}
      </SectionNav>

      {/* ───────────── Overview ───────────── */}
      <Section tone="paper" id="overview" labelledBy="overview-heading" className={ANCHOR}>
        <div className="grid gap-x-12 gap-y-12 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <p className="eyebrow mb-4 !text-teal">{t('overview.eyebrow')}</p>
            <h2 id="overview-heading" className="text-[clamp(2rem,4.5vw,3.5rem)] leading-[1.04] text-ink">
              {t('overview.title')}
            </h2>
            <div className="mt-7 space-y-5">
              {paragraphs.map((text, i) => (
                <Reveal
                  as="p"
                  key={i}
                  delay={i * 70}
                  className={cn(
                    'max-w-[66ch] leading-relaxed',
                    i === 0 ? 'font-display text-[1.45rem] leading-[1.35] text-ink lg:text-[1.65rem]' : 'text-[1.0625rem] text-ink/80',
                  )}
                >
                  {text}
                </Reveal>
              ))}
              {paragraphs.length === 0 && pkg.summary && (
                <p className="max-w-[66ch] font-display text-[1.45rem] leading-[1.35] text-ink">{pkg.summary}</p>
              )}
            </div>

            {pkg.destinations.length > 0 && (
              <div className="mt-10 border-t border-ink/15 pt-6">
                <h3 className="text-[1.5rem] text-ink">{t('overview.placesTitle')}</h3>
                <ol className="mt-3 grid gap-x-10 sm:grid-cols-2">
                  {pkg.destinations.map((place, i) => (
                    <li key={place.slug} className="border-b border-ink/12">
                      <Link
                        href={`/destinations/${place.slug}`}
                        className="group flex min-h-14 items-center gap-4 py-2.5 focus-visible:outline-teal"
                      >
                        <span aria-hidden className="w-6 font-display text-[1.05rem] text-teal/70">
                          {String(i + 1).padStart(2, '0')}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block font-semibold text-ink transition-colors group-hover:text-teal">{place.name}</span>
                          {place.region && <span className="block truncate text-sm text-ink/60">{place.region}</span>}
                        </span>
                        <ArrowUpRight
                          aria-hidden
                          className="size-4 shrink-0 text-teal transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                        />
                      </Link>
                    </li>
                  ))}
                </ol>
              </div>
            )}
          </div>

          {/* A tall photograph with the highlights card laid over its corner. */}
          {(sidePhoto || pkg.highlights.length > 0) && (
            <div className="lg:col-span-5">
              {sidePhoto && (
                <RevealImage from="right" className="aspect-[16/11] rounded-[14px] lg:ml-10 lg:aspect-[4/5]">
                  <Photo src={sidePhoto.url} alt={sidePhoto.alt ?? pkg.title} fill quality={60} sizes="(min-width: 1024px) 34vw, 92vw" />
                </RevealImage>
              )}
              {pkg.highlights.length > 0 && (
                <Reveal
                  className={cn(
                    'relative rounded-[14px] border border-teal/20 bg-sand p-6 lg:p-7',
                    sidePhoto && 'z-10 -mt-12 mr-4 lg:-mt-28 lg:mr-14',
                  )}
                >
                  <div aria-hidden className="contour-lines pointer-events-none absolute inset-0 rounded-[14px]" />
                  <div className="relative">
                    <div className="flex items-baseline justify-between gap-4">
                      <h3 className="text-[1.5rem] text-ink">{t('overview.highlightsTitle')}</h3>
                      <p aria-hidden className="-rotate-3 font-script text-[1.45rem] leading-none text-teal">
                        {t('overview.note')}
                      </p>
                    </div>
                    <ul className="mt-4 space-y-3">
                      {pkg.highlights.map((item, i) => (
                        <li key={i} className="flex gap-3 text-[0.98rem] leading-snug text-ink/85">
                          <span aria-hidden className="mt-[0.65em] h-px w-4 shrink-0 bg-sun" />
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                </Reveal>
              )}
            </div>
          )}
        </div>
      </Section>

      {/* ───────────── The route on the map ───────────── */}
      {mapped.length > 0 && (
        <Section tone="night" space="md" labelledBy="route-heading">
          <SectionHeading id="route-heading" align="split" eyebrow={t('route.eyebrow')} title={t('route.title')} intro={t('route.intro')} />
          <TanzaniaMap
            className="mt-8 lg:mt-4"
            destinations={pkg.destinations}
            heading="h3"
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
          />
        </Section>
      )}

      {/* ───────────── Day-by-day itinerary ───────────── */}
      <Section tone="sand" id="itinerary" labelledBy="itinerary-heading" className={ANCHOR}>
        <div className="grid gap-x-12 gap-y-9 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <div className="lg:sticky lg:top-40">
              <p className="eyebrow mb-4 !text-teal">{t('itinerary.eyebrow')}</p>
              <h2 id="itinerary-heading" className="text-[clamp(2rem,4.5vw,3.5rem)] leading-[1.04] text-ink">
                {t('itinerary.title')}
              </h2>
              {days.length > 0 && (
                <>
                  <p className="mt-4 font-display text-[1.5rem] text-teal">{itineraryLength}</p>
                  <p className="mt-3 max-w-[38ch] text-[1.0625rem] leading-relaxed text-ink/75">{t('itinerary.intro')}</p>
                  <p aria-hidden className="mt-4 inline-block -rotate-2 font-script text-[1.65rem] leading-none text-teal">
                    {t('itinerary.note')}
                  </p>
                </>
              )}
              {itineraryPhoto && days.length > 2 && (
                <RevealImage className="mt-8 hidden aspect-[4/5] max-w-[20rem] rounded-[14px] lg:block">
                  <Photo src={itineraryPhoto.url} alt={itineraryPhoto.alt ?? pkg.title} fill quality={60} sizes="(min-width: 1024px) 24vw, 1px" />
                </RevealImage>
              )}
            </div>
          </div>

          <div className="lg:col-span-8">
            {days.length > 0 ? (
              <ItineraryTimeline
                days={days}
                labels={{
                  days: days.map((day) => t('itinerary.day', { day: day.dayNumber })),
                  expandAll: t('itinerary.expandAll'),
                  collapseAll: t('itinerary.collapseAll'),
                  activities: t('itinerary.activities'),
                  locations: t('itinerary.locations'),
                  accommodation: t('itinerary.accommodation'),
                  meals: t('itinerary.meals'),
                  travelTime: t('itinerary.travelTime'),
                }}
              />
            ) : (
              <div className="rounded-[14px] border border-teal/20 bg-paper p-7 lg:p-9">
                <h3 className="text-[1.6rem] leading-tight text-ink">{t('itinerary.emptyTitle')}</h3>
                <p className="mt-3 max-w-[52ch] text-[1.0625rem] leading-relaxed text-ink/75">{t('itinerary.emptyBody')}</p>
                <div className="mt-6">{mainAction('md', 'paper')}</div>
              </div>
            )}
          </div>
        </div>
      </Section>

      {/* ───────────── Included and not included ───────────── */}
      <Section tone="paper" id="included" labelledBy="included-heading" className={ANCHOR}>
        <SectionHeading id="included-heading" tone="paper" eyebrow={t('included.eyebrow')} title={t('included.title')} />

        {pkg.included.length > 0 || pkg.excluded.length > 0 ? (
          <div className="mt-9 grid border-y border-ink/15 sm:grid-cols-2">
            {[
              { title: t('included.included'), items: pkg.included, yes: true },
              { title: t('included.excluded'), items: pkg.excluded, yes: false },
            ]
              .filter((list) => list.items.length > 0)
              .map((list, n) => (
                <Reveal key={list.title} delay={n * 120} className={cn('py-7 sm:py-9', n > 0 && 'border-t border-ink/15 sm:border-l sm:border-t-0 sm:pl-10', n === 0 && 'sm:pr-10')}>
                  <h3 className="text-[1.6rem] text-ink">{list.title}</h3>
                  <ul className="mt-5 space-y-3.5">
                    {list.items.map((item, i) => (
                      <li key={i} className="flex gap-3.5 text-[1.0125rem] leading-snug text-ink/85">
                        <span
                          aria-hidden
                          className={cn(
                            'mt-0.5 grid size-5 shrink-0 place-items-center rounded-full',
                            list.yes ? 'bg-teal text-paper' : 'border border-ink/30 text-ink/55',
                          )}
                        >
                          {list.yes ? <Check className="size-3" strokeWidth={2.5} /> : <Minus className="size-3" strokeWidth={2} />}
                        </span>
                        {item}
                      </li>
                    ))}
                  </ul>
                </Reveal>
              ))}
          </div>
        ) : (
          <p className="mt-6 max-w-[52ch] text-[1.0625rem] leading-relaxed text-ink/75">{t('included.onRequest')}</p>
        )}

        {(pkg.optionalActivities.length > 0 || pkg.accommodationTiers.length > 0 || pkg.travelStyles.length > 0) && (
          <div className="mt-12 grid gap-x-12 gap-y-10 lg:grid-cols-12">
            {pkg.optionalActivities.length > 0 && (
              <div className="lg:col-span-6">
                <h3 className="text-[1.6rem] text-ink">{t('included.optionalTitle')}</h3>
                <p className="mt-2 text-[0.98rem] text-ink/70">{t('included.optionalIntro')}</p>
                <ul className="mt-4 border-t border-ink/15">
                  {pkg.optionalActivities.map((activity) => {
                    const price =
                      activity.price !== null && activity.currency && Number(activity.price) > 0
                        ? formatPrice(activity.price, activity.currency, locale)
                        : null;
                    return (
                      <li key={activity.id} className="flex items-baseline justify-between gap-6 border-b border-ink/15 py-3.5">
                        <span>
                          <span className="block font-semibold text-ink">{activity.name}</span>
                          {activity.description && <span className="mt-0.5 block text-[0.95rem] leading-snug text-ink/70">{activity.description}</span>}
                        </span>
                        <span className={cn('shrink-0 text-right', price ? 'font-display text-[1.2rem] text-ink' : 'text-sm text-ink/60')}>
                          {price ?? t('included.optionalOnRequest')}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}

            {(pkg.accommodationTiers.length > 0 || pkg.travelStyles.length > 0) && (
              <div className={cn(pkg.optionalActivities.length > 0 ? 'lg:col-span-5 lg:col-start-8' : 'lg:col-span-12')}>
                <h3 className="text-[1.6rem] text-ink">{t('included.waysTitle')}</h3>
                <div className={cn('mt-4 grid gap-x-12 gap-y-7', pkg.optionalActivities.length === 0 && 'lg:grid-cols-2')}>
                  {pkg.accommodationTiers.length > 0 && (
                    <div className="border-t border-ink/15 pt-4">
                      <h4 className="text-[0.8125rem] font-semibold text-ink/65">{t('included.tiersTitle')}</h4>
                      <p className="mt-2 font-display text-[1.35rem] leading-snug text-ink">
                        {pkg.accommodationTiers.map((tier, i) => (
                          <span key={tier}>
                            {i > 0 && <span aria-hidden className="mx-2.5 text-sun">/</span>}
                            {m(ACCOMMODATION_TIER_KEYS[tier])}
                          </span>
                        ))}
                      </p>
                      <p className="mt-2 max-w-[44ch] text-[0.98rem] leading-relaxed text-ink/70">{t('included.tiersBody')}</p>
                    </div>
                  )}
                  {pkg.travelStyles.length > 0 && (
                    <div className="border-t border-ink/15 pt-4">
                      <h4 className="text-[0.8125rem] font-semibold text-ink/65">{t('included.stylesTitle')}</h4>
                      <dl className="mt-2 space-y-3">
                        {pkg.travelStyles.map((style) => (
                          <div key={style}>
                            <dt className="font-display text-[1.35rem] leading-snug text-ink">{m(TRAVEL_STYLE_KEYS[style])}</dt>
                            <dd className="max-w-[44ch] text-[0.98rem] leading-relaxed text-ink/70">
                              {style === 'PRIVATE' ? t('included.stylePrivate') : t('included.styleGroup')}
                            </dd>
                          </div>
                        ))}
                      </dl>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </Section>

      {/* ───────────── Dates and prices ───────────── */}
      <Section tone="night" id="prices" labelledBy="prices-heading" texture={false} className={ANCHOR}>
        <Parallax speed={0.08} className="absolute inset-x-0 -inset-y-[12%] -z-20 opacity-35">
          <Photo name={PRICE_BACKDROP[pkg.serviceLine]} alt="" fill quality={45} sizes="100vw" />
        </Parallax>
        <div aria-hidden className="absolute inset-0 -z-10 bg-linear-to-r from-night via-night/90 to-night/55" />

        <div className="grid gap-x-12 gap-y-9 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <p className="eyebrow mb-4">{t('prices.eyebrow')}</p>
            <h2 id="prices-heading" className="text-[clamp(2rem,4.5vw,3.5rem)] leading-[1.04] text-paper">
              {t('prices.title')}
            </h2>
            {pkg.priceNote && (
              <div className="mt-7 max-w-[44ch] border-l-2 border-sun pl-5">
                <p className="text-[0.8125rem] font-semibold text-mist">{t('prices.noteLabel')}</p>
                <p className="mt-1 text-[1.0125rem] leading-relaxed text-sand">{pkg.priceNote}</p>
              </div>
            )}
          </div>

          <div className="space-y-10 lg:col-span-7">
            {/* Departures from the database, or an honest "your own dates". */}
            <Reveal>
              <h3 className="text-[1.6rem] text-paper">{hasDates ? t('prices.datesTitle') : t('prices.ownDatesTitle')}</h3>
              {hasDates ? (
                <ul className="mt-4 border-t border-mist/20">
                  {pkg.availability.map((slot) => (
                    <li key={slot.id} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-b border-mist/20 py-4">
                      <div>
                        <p className="font-display text-[1.3rem] leading-tight text-paper">
                          <time dateTime={isoDate(slot.startDate)}>{formatDateRange(slot.startDate, slot.endDate, locale)}</time>
                        </p>
                        <p className="mt-1 text-[0.95rem] text-mist">
                          {slot.spotsTotal !== null && slot.spotsLeft !== null
                            ? t('prices.spotsLeft', { count: slot.spotsLeft })
                            : t('prices.spotsOpen')}
                          {slot.note && ` · ${slot.note}`}
                        </p>
                      </div>
                      {pkg.isBookable && (
                        <Link
                          href={quoteHref}
                          className="group inline-flex min-h-11 items-center gap-2 border-b border-sun/50 font-semibold text-paper transition-colors hover:border-sun"
                        >
                          {t('prices.askDate')}
                          <ArrowRight aria-hidden className="size-4 transition-transform duration-300 group-hover:translate-x-1" />
                        </Link>
                      )}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-3 max-w-[52ch] text-[1.0625rem] leading-relaxed text-sand">{t('prices.ownDatesBody')}</p>
              )}
            </Reveal>

            {/* Price rules exactly as staff entered them, grouped by travel style. Nothing is calculated here. */}
            {hasRules ? (
              <Reveal delay={100}>
                <h3 className="text-[1.6rem] text-paper">{t('prices.rulesTitle')}</h3>
                <div className="mt-4 space-y-8">
                  {[...priceGroups.entries()].map(([style, rules]) => (
                    <div key={style}>
                      <h4 className="text-[0.95rem] font-semibold text-sun">
                        {style === 'ANY' ? t('prices.anyStyle') : m(TRAVEL_STYLE_KEYS[style])}
                      </h4>
                      <table className="table-stack mt-2 w-full border-t border-mist/20 text-left text-[0.98rem]">
                        <thead>
                          <tr className="text-[0.8125rem] text-mist">
                            <th scope="col" className="py-2.5 pr-4 font-semibold">{t('prices.option')}</th>
                            <th scope="col" className="py-2.5 pr-4 font-semibold">{t('prices.travellers')}</th>
                            <th scope="col" className="py-2.5 pr-4 font-semibold">{t('prices.adult')}</th>
                            <th scope="col" className="py-2.5 font-semibold">{t('prices.child')}</th>
                          </tr>
                        </thead>
                        <tbody>
                          {rules.map((rule) => {
                            const tier = rule.accommodationTier ? m(ACCOMMODATION_TIER_KEYS[rule.accommodationTier]) : null;
                            const name = [rule.label, tier].filter(Boolean).join(' · ') || typeLabel;
                            const season = [
                              rule.seasonName,
                              rule.seasonStart && rule.seasonEnd ? formatDateRange(rule.seasonStart, rule.seasonEnd, locale) : null,
                            ]
                              .filter(Boolean)
                              .join(', ');
                            const basis = rule.basis === 'PER_GROUP' ? t('prices.perGroup') : t('prices.perPerson');
                            const adult = formatPrice(rule.adultPrice, rule.currency, locale);
                            const child = rule.childPrice !== null ? formatPrice(rule.childPrice, rule.currency, locale) : null;
                            return (
                              <tr key={rule.id} className="border-b border-mist/20 align-top">
                                <td data-primary className="py-3.5 pr-4">
                                  <span className="block font-semibold text-paper">{name}</span>
                                  {season && <span className="block text-sm text-mist">{season}</span>}
                                </td>
                                <td data-label={t('prices.travellers')} className="py-3.5 pr-4 text-sand">
                                  {paxLabel(rule)}
                                </td>
                                <td data-label={t('prices.adult')} className="py-3.5 pr-4">
                                  {adult ? (
                                    <span>
                                      <span className="font-display text-[1.25rem] text-paper">{adult}</span>{' '}
                                      <span className="text-sm text-mist">{basis}</span>
                                    </span>
                                  ) : (
                                    <span className="text-mist">{t('prices.noChildPrice')}</span>
                                  )}
                                </td>
                                <td data-label={t('prices.child')} className="py-3.5">
                                  {child ? (
                                    <span className="font-display text-[1.25rem] text-paper">{child}</span>
                                  ) : (
                                    <span className="text-mist">{t('prices.noChildPrice')}</span>
                                  )}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  ))}
                </div>
              </Reveal>
            ) : (
              <Reveal delay={100} className="rounded-[14px] border border-mist/20 bg-deep/80 p-6 lg:p-8">
                <h3 className="text-[1.6rem] text-paper">{t('prices.onRequestTitle')}</h3>
                <p className="mt-3 max-w-[56ch] text-[1.0625rem] leading-relaxed text-sand">{t('prices.onRequestBody')}</p>
                {!pkg.isBookable && <p className="mt-4 font-semibold text-sun">{t('cta.notBookable')}</p>}
                <div className="mt-6 flex flex-wrap items-center gap-3">
                  {mainAction('md', 'night')}
                  <WhatsAppButton variant="inline" tone="night" message={t('cta.whatsapp', { title: pkg.title })} />
                </div>
              </Reveal>
            )}
          </div>
        </div>
      </Section>

      {/* ───────────── Gallery ───────────── */}
      {pkg.images.length > 0 && (
        <Section tone="sand" id="gallery" labelledBy="gallery-heading" space="md" className={ANCHOR}>
          <SectionHeading id="gallery-heading" tone="paper" eyebrow={t('gallery.eyebrow')} title={t('gallery.title')} />
          <div className="mt-8">
            <Gallery
              images={pkg.images}
              fallbackAlt={pkg.title}
              labels={{
                open: pkg.images.map((_, i) => t('gallery.open', { n: i + 1, total: pkg.images.length })),
                counter: pkg.images.map((_, i) => t('gallery.counter', { n: i + 1, total: pkg.images.length })),
                more: pkg.images.length > 5 ? t('gallery.more', { count: pkg.images.length - 5 }) : '',
                dialog: t('gallery.dialogLabel'),
                close: t('gallery.close'),
                previous: t('gallery.previous'),
                next: t('gallery.next'),
              }}
            />
          </div>
        </Section>
      )}

      {/* ───────────── Related trips ───────────── */}
      {related.length > 0 && (
        <Section tone="deep" space="md" labelledBy="related-heading">
          <SectionHeading
            id="related-heading"
            align="split"
            eyebrow={t('related.eyebrow')}
            title={t('related.title')}
            action={{ href: '/tours', label: t('related.viewAll') }}
          />
          <Rail
            className="mt-8"
            label={t('related.railLabel')}
            prevLabel={c('carousel.previous')}
            nextLabel={c('carousel.next')}
            bleed
            progress
          >
            {related.map((item) => (
              <PackageCard
                key={item.id}
                package={item}
                durationLabel={formatDuration(item.durationDays, item.durationNights, locale)}
                typeLabel={m(SERVICE_LINE_KEYS[item.serviceLine])}
                difficultyLabel={item.difficulty ? m(DIFFICULTY_KEYS[item.difficulty]) : undefined}
                fromLabel={m('from')}
                quoteLabel={m('requestQuote')}
                locale={locale}
              />
            ))}
          </Rail>
        </Section>
      )}

      <BeforeYouGo locale={locale} />

      {/* The phone action bar leaves when this comes on screen, so it never sits over the closing band or footer. */}
      <div id="tour-end" aria-hidden />
      <QuoteBand photo={CLOSING[pkg.serviceLine]} tourSlug={pkg.isBookable ? pkg.slug : undefined} />

      <ActionBar endId="tour-end">
        <div className="min-w-0">
          <p className="truncate text-[0.8125rem] text-mist">{pkg.title}</p>
          <PriceTag
            price={pkg.startingPrice}
            currency={pkg.startingCurrency}
            fromLabel={m('from')}
            quoteLabel={pkg.isBookable ? t('price.onRequest') : t('cta.notBookable')}
            locale={locale}
            size="sm"
          />
        </div>
        <div className="shrink-0">{mainAction('md', 'night')}</div>
      </ActionBar>
    </>
  );
}
