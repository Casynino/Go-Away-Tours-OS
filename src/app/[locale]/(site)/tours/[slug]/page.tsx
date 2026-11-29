// Tour Package Details: the template every package page is built from. All content comes from the database
// through getPackageBySlug; a price is printed only when the package really has one.

import type { Metadata } from 'next';
import type { ServiceLine, TravelStyle } from '@prisma/client';
import { notFound } from 'next/navigation';
import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { routing } from '@/i18n/routing';
import { ArrowDown, ArrowRight, ArrowUpRight, Check, ChevronDown, X } from 'lucide-react';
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
import { Scrim } from '@/components/media/Scrim';
import { KenBurns } from '@/components/motion/KenBurns';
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
import { SheetHead, TourSheet } from '@/components/tours/TourSheet';
import styles from '@/components/tours/tours.module.css';

type Props = { params: Promise<{ locale: string; slug: string }> };

// Stock photographs used only when a package has no photo of its own.
const FALLBACK_HERO: Record<ServiceLine, PhotoName> = {
  SAFARI: 'serengeti-acacia-sunset',
  KILIMANJARO: 'kili-peak',
  ZANZIBAR: 'zanzibar-beach-palms',
  CULTURAL_ADVENTURE: 'manyara-lake',
  DAY_TRIP: 'kili-giraffes',
};
const CLOSING: Record<ServiceLine, PhotoName> = {
  SAFARI: 'giraffe-golden',
  KILIMANJARO: 'kili-trail',
  ZANZIBAR: 'dhow-sunset',
  CULTURAL_ADVENTURE: 'elephants-sunset',
  DAY_TRIP: 'giraffe-golden',
};

// A part reached from the section chips stops below the header and the chips, not under them.
const ANCHOR = 'scroll-mt-[7.5rem] md:scroll-mt-32 lg:scroll-mt-36';

// Key facts between the phone and the wide layout: how many sit on one line, by how many there are.
const FACT_COLUMNS: Record<number, string> = {
  1: 'md:grid-cols-1',
  2: 'md:grid-cols-2',
  3: 'md:grid-cols-3',
  4: 'md:grid-cols-4',
  5: 'md:grid-cols-3 lg:grid-cols-5',
  6: 'md:grid-cols-3',
  7: 'md:grid-cols-4',
};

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

  // ── Key facts ── (the trip type is on the photograph, so it is not repeated here)
  const sameEnds = pkg.startLocation && pkg.endLocation && pkg.startLocation === pkg.endLocation;
  const groupSize =
    pkg.maxTravelers === null
      ? t('facts.groupFrom', { min: pkg.minTravelers })
      : pkg.maxTravelers === pkg.minTravelers
        ? t('facts.groupExact', { max: pkg.maxTravelers })
        : t('facts.groupRange', { min: pkg.minTravelers, max: pkg.maxTravelers });
  const facts = [
    { label: t('facts.duration'), value: duration },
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
  const lead = paragraphs[0] ?? pkg.summary ?? null;
  const rest = paragraphs.slice(1);
  const sidePhoto = pkg.images[1] ?? pkg.images[0] ?? null;
  const hasSide = Boolean(sidePhoto) || pkg.highlights.length > 0;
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

  // The one main action of the page. A trip that cannot be booked sends the visitor to the contact page instead.
  const mainAction = (className?: string) => (
    <ButtonLink href={pkg.isBookable ? quoteHref : '/contact'} tone="night" className={className}>
      {pkg.isBookable ? m('requestQuote') : t('cta.contact')}
    </ButtonLink>
  );
  const whatsappMessage = t('cta.whatsapp', { title: pkg.title });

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

  const lists = [
    { title: t('included.included'), items: pkg.included, yes: true },
    { title: t('included.excluded'), items: pkg.excluded, yes: false },
  ].filter((list) => list.items.length > 0);
  const hasWays = pkg.accommodationTiers.length > 0 || pkg.travelStyles.length > 0;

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

      {/* ───────────── Hero: one large rounded photograph with the title on its foot ───────────── */}
      <section className="gutter-x gutter-t relative">
        <div
          className={cn(
            styles.frame,
            'relative isolate mx-auto flex min-h-[max(58dvh,24rem)] w-full max-w-[110rem] flex-col overflow-hidden rounded-[24px] bg-deep text-paper shadow-card-lg md:min-h-[max(56dvh,30rem)] md:rounded-sheet lg:rounded-[32px] xl:min-h-[max(74dvh,35rem)]',
          )}
        >
          <div className="absolute inset-0 -z-20 overflow-hidden">
            <KenBurns toward="right" duration={30}>
              {pkg.heroImageUrl ? (
                <Photo src={pkg.heroImageUrl} alt={pkg.heroImageAlt ?? ''} fill priority sizes="100vw" />
              ) : (
                <Photo name={FALLBACK_HERO[pkg.serviceLine]} alt={fallbackHero.alt} fill priority sizes="100vw" />
              )}
            </KenBurns>
          </div>
          <Scrim kind="head" className="-z-10 h-28 md:h-32" />
          <div aria-hidden className={cn(styles.heroShade, '-z-10')} />

          <div className="mx-auto flex w-full max-w-7xl grow flex-col px-4 pt-[4.25rem] md:px-6 md:pt-[5.25rem] lg:px-10">
            <div className={cn(styles.crumb, 'rise-in self-start')} style={{ animationDelay: '60ms' }}>
              <Breadcrumbs
                tone="night"
                items={[{ label: m('breadcrumbHome'), href: '/' }, { label: nav('tours'), href: '/tours' }, { label: pkg.title }]}
              />
            </div>

            {/* The summary card overlaps the foot of the frame, so the words stop above it. */}
            <div className="mt-auto pb-14 pt-16 md:pb-[4.75rem] xl:max-w-[calc(100%-25.5rem)] xl:pb-14">
              <p className="rise-in" style={{ animationDelay: '100ms' }}>
                <span className={styles.pill}>{[typeLabel, pkg.categoryName].filter(Boolean).join(' · ')}</span>
              </p>
              <h1
                className="rise-in mt-3 max-w-[17ch] text-balance text-[clamp(2.05rem,8.4vw,2.75rem)] leading-[1.04] text-paper md:mt-4 md:text-[clamp(2.75rem,5.6vw,4.5rem)] md:leading-[1]"
                style={{ animationDelay: '150ms' }}
              >
                {pkg.title}
              </h1>
              {pkg.summary && (
                <p className="rise-in mt-4 hidden max-w-[54ch] text-[1.0625rem] leading-relaxed text-paper/90 md:block lg:text-lg" style={{ animationDelay: '240ms' }}>
                  {pkg.summary}
                </p>
              )}
            </div>
          </div>
        </div>
      </section>

      <div className="gutter-x relative z-10">
        <div className="mx-auto grid max-w-7xl gap-2 md:gap-3 lg:gap-4 xl:grid-cols-[minmax(0,1fr)_22.5rem] xl:items-start">
          {/* ───────────── Summary card: key facts under the photo; on wide screens the booking card that stays beside the content ───────────── */}
          <aside
            aria-label={t('facts.label')}
            className="relative -mt-10 px-1 md:-mt-14 md:px-3 xl:sticky xl:top-20 xl:col-start-2 xl:row-start-1 xl:-mt-48 xl:px-0"
          >
            <div
              className="rise-in rounded-[22px] border border-ink/8 bg-paper p-5 text-ink shadow-card-lg md:px-7 md:py-6 xl:p-7"
              style={{ animationDelay: '320ms' }}
            >
              {pkg.summary && <p className="border-b border-ink/10 pb-4 text-[1.0125rem] leading-relaxed text-ink/80 md:hidden">{pkg.summary}</p>}

              <div className="hidden xl:block">
                <p className="text-[0.8125rem] text-ink/60">{t('price.label')}</p>
                <p className="mt-1">
                  <PriceTag
                    price={pkg.startingPrice}
                    currency={pkg.startingCurrency}
                    fromLabel={m('from')}
                    quoteLabel={t('price.onRequest')}
                    locale={locale}
                    tone="paper"
                    size="lg"
                    className={cn(!hasPrice && '!font-display !text-[1.75rem] !font-normal !leading-tight !text-ink')}
                  />
                </p>
                <div className="mt-5 grid gap-2.5">
                  {mainAction('w-full')}
                  <WhatsAppButton variant="inline" tone="paper" message={whatsappMessage} className="w-full" />
                </div>
              </div>

              <dl
                className={cn(
                  'grid grid-cols-2 gap-x-5 gap-y-3.5 xl:mt-6 xl:grid-cols-1 xl:gap-y-0 xl:border-b xl:border-ink/10',
                  pkg.summary && 'max-md:pt-4',
                  FACT_COLUMNS[facts.length],
                )}
              >
                {facts.map((fact, i) => (
                  <div
                    key={fact.label}
                    className={cn(
                      'min-w-0 xl:flex xl:items-baseline xl:justify-between xl:gap-5 xl:border-t xl:border-ink/10 xl:py-3',
                      facts.length % 2 === 1 && i === facts.length - 1 && 'max-md:col-span-2',
                    )}
                  >
                    <dt className="text-[0.78rem] leading-5 text-ink/60 xl:shrink-0 xl:text-[0.875rem]">{fact.label}</dt>
                    <dd className="text-[0.975rem] font-semibold leading-snug text-ink xl:text-right xl:text-[0.94rem]">{fact.value}</dd>
                  </div>
                ))}
              </dl>

              {!pkg.isBookable && (
                <p className="mt-4 rounded-[14px] bg-sand px-4 py-3 text-[0.94rem] leading-snug text-ink/80">
                  <span className="block font-semibold text-ink">{t('cta.notBookable')}</span>
                  {t('cta.notBookableHint')}
                </p>
              )}

              <div className="mt-4 empty:hidden xl:hidden">
                <WhatsAppButton variant="inline" tone="paper" message={whatsappMessage} className="max-md:w-full" />
              </div>

              <a
                href="#prices"
                className="group mt-4 hidden min-h-11 items-center gap-2 text-[0.94rem] font-semibold text-teal transition-colors hover:text-forest focus-visible:outline-teal xl:inline-flex"
              >
                {t('price.seePrices')}
                <ArrowDown aria-hidden className="size-4 transition-transform duration-300 group-hover:translate-y-0.5" strokeWidth={1.75} />
              </a>
            </div>
          </aside>

          <div className="flex min-w-0 flex-col gap-2 md:gap-3 lg:gap-4 xl:col-start-1 xl:row-start-1">
            {/* ───────────── Section chips: they stay under the header while the page scrolls ───────────── */}
            <SectionNav items={sections} label={t('nav.label')} />

            {/* ───────────── Overview ───────────── */}
            <TourSheet id="overview" labelledBy="overview-heading" className={ANCHOR}>
              <div className="grid gap-x-10 gap-y-6 md:grid-cols-12">
                <div className={hasSide ? 'md:col-span-7' : 'md:col-span-12'}>
                  <SheetHead id="overview-heading" title={t('overview.title')} />
                  {lead && (
                    <Reveal
                      as="p"
                      className="mt-4 max-w-[60ch] font-display text-[1.1875rem] leading-[1.42] text-ink md:mt-6 md:text-[1.375rem] md:leading-[1.38]"
                    >
                      {lead}
                    </Reveal>
                  )}
                  {rest.length > 0 && (
                    <>
                      {/* Phones show the opening paragraph; this opens the rest without any script. */}
                      <input type="checkbox" id="overview-more" className={cn(styles.more, 'sr-only md:hidden')} />
                      <div className={cn(styles.rest, 'mt-4 max-w-[64ch] space-y-4 leading-relaxed text-ink/80 md:mt-5 md:text-[1.0625rem]')}>
                        {rest.map((text, i) => (
                          <p key={i}>{text}</p>
                        ))}
                      </div>
                      <label
                        htmlFor="overview-more"
                        className={cn(
                          styles.moreLabel,
                          'mt-2 inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-[6px] text-[0.94rem] font-semibold text-teal md:hidden',
                        )}
                      >
                        {t('overview.readMore')}
                        <ChevronDown aria-hidden className="size-4" strokeWidth={1.75} />
                      </label>
                    </>
                  )}

                  {/* Without coordinates there is no map, so the places are simply listed. */}
                  {mapped.length === 0 && pkg.destinations.length > 0 && (
                    <div className="mt-7">
                      <h3 className="text-[1.25rem] text-ink md:text-[1.375rem]">{t('overview.placesTitle')}</h3>
                      <ul className="mt-2 border-t border-ink/10">
                        {pkg.destinations.map((place) => (
                          <li key={place.slug} className="border-b border-ink/10">
                            <Link href={`/destinations/${place.slug}`} className="group flex min-h-12 items-center gap-4 py-2 focus-visible:outline-teal">
                              <span className="min-w-0 flex-1">
                                <span className="block font-semibold text-ink transition-colors group-hover:text-teal">{place.name}</span>
                                {place.region && <span className="block truncate text-sm text-ink/60">{place.region}</span>}
                              </span>
                              <ArrowUpRight aria-hidden className="size-4 shrink-0 text-teal" strokeWidth={1.75} />
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>

                {/* A photograph with the highlights card laid over its lower edge (the card alone on phones). */}
                {hasSide && (
                  <div className="md:col-span-5">
                    {sidePhoto && (
                      <RevealImage from="right" className="hidden aspect-square rounded-[20px] md:block">
                        <Photo src={sidePhoto.url} alt={sidePhoto.alt ?? pkg.title} fill quality={60} sizes="(min-width: 768px) 30vw, 1px" />
                      </RevealImage>
                    )}
                    {pkg.highlights.length > 0 && (
                      <Reveal
                        className={cn(
                          'relative rounded-[20px] border border-ink/8 bg-sand p-5 md:p-6',
                          sidePhoto && 'md:z-10 md:mx-3 md:-mt-16 md:shadow-card',
                        )}
                      >
                        <h3 className="text-[1.25rem] text-ink md:text-[1.375rem]">{t('overview.highlightsTitle')}</h3>
                        <ul className="mt-3 space-y-2.5">
                          {pkg.highlights.map((item, i) => (
                            <li key={i} className="flex gap-3 text-[0.95rem] leading-snug text-ink/85">
                              <span aria-hidden className="mt-[0.62em] h-px w-3.5 shrink-0 bg-sun" />
                              {item}
                            </li>
                          ))}
                        </ul>
                      </Reveal>
                    )}
                  </div>
                )}
              </div>
            </TourSheet>

            {/* ───────────── The route on the map ───────────── */}
            {mapped.length > 0 && (
              <TourSheet tone="sand" labelledBy="route-heading">
                <SheetHead id="route-heading" title={t('route.title')} intro={mapped.length > 1 ? t('route.intro') : undefined} />
                <TanzaniaMap
                  className="mt-5 md:mt-7"
                  tone="paper"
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
              </TourSheet>
            )}

            {/* ───────────── Day-by-day itinerary ───────────── */}
            <TourSheet id="itinerary" labelledBy="itinerary-heading" className={ANCHOR}>
              {days.length > 0 ? (
                <ItineraryTimeline
                  days={days}
                  heading={
                    <>
                      <h2 id="itinerary-heading" className="text-[1.625rem] leading-[1.1] text-ink md:text-[2rem] lg:text-[2.25rem]">
                        {t('itinerary.title')}
                      </h2>
                      <p className="mt-1.5 text-[0.94rem] text-ink/65 md:mt-2 md:text-base">
                        <span className="font-semibold text-ink/80">{itineraryLength}</span>
                        <span className="max-md:hidden">
                          {' · '}
                          {t('itinerary.intro')}
                        </span>
                      </p>
                    </>
                  }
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
                <>
                  <SheetHead id="itinerary-heading" title={t('itinerary.title')} />
                  <div className="mt-5 rounded-[20px] border border-ink/8 bg-sand p-5 md:p-7">
                    <h3 className="text-[1.375rem] leading-tight text-ink md:text-[1.6rem]">{t('itinerary.emptyTitle')}</h3>
                    <p className="mt-2.5 max-w-[52ch] leading-relaxed text-ink/75 md:text-[1.0625rem]">{t('itinerary.emptyBody')}</p>
                    <div className="mt-5">{mainAction('max-md:w-full')}</div>
                  </div>
                </>
              )}
            </TourSheet>

            {/* ───────────── Included and not included ───────────── */}
            <TourSheet tone="sand" id="included" labelledBy="included-heading" className={ANCHOR}>
              <SheetHead id="included-heading" title={t('included.title')} />

              {lists.length > 0 ? (
                <div className={cn('mt-5 grid gap-3 md:mt-7 md:gap-4', lists.length > 1 && 'md:grid-cols-2')}>
                  {lists.map((list, n) => (
                    <Reveal key={list.title} delay={n * 110} className="rounded-[20px] border border-ink/8 bg-paper p-5 md:p-6">
                      <h3 className="text-[1.25rem] text-ink md:text-[1.375rem]">{list.title}</h3>
                      <ul className="mt-3.5 space-y-2.5">
                        {list.items.map((item, i) => (
                          <li key={i} className="flex gap-3 text-[0.975rem] leading-snug text-ink/85">
                            {list.yes ? (
                              <Check aria-hidden className="mt-[0.18rem] size-4 shrink-0 text-teal" strokeWidth={2.25} />
                            ) : (
                              <X aria-hidden className="mt-[0.18rem] size-4 shrink-0 text-ink/40" strokeWidth={1.75} />
                            )}
                            {item}
                          </li>
                        ))}
                      </ul>
                    </Reveal>
                  ))}
                </div>
              ) : (
                <p className="mt-4 max-w-[52ch] leading-relaxed text-ink/75 md:text-[1.0625rem]">{t('included.onRequest')}</p>
              )}

              {(pkg.optionalActivities.length > 0 || hasWays) && (
                <div className={cn('mt-8 grid gap-x-10 gap-y-8 md:mt-10', pkg.optionalActivities.length > 0 && hasWays && 'md:grid-cols-2')}>
                  {pkg.optionalActivities.length > 0 && (
                    <div>
                      <h3 className="text-[1.25rem] text-ink md:text-[1.375rem]">{t('included.optionalTitle')}</h3>
                      <p className="mt-1.5 text-[0.94rem] text-ink/70">{t('included.optionalIntro')}</p>
                      <ul className="mt-3 border-t border-ink/12">
                        {pkg.optionalActivities.map((activity) => {
                          const price =
                            activity.price !== null && activity.currency && Number(activity.price) > 0
                              ? formatPrice(activity.price, activity.currency, locale)
                              : null;
                          return (
                            <li key={activity.id} className="flex items-baseline justify-between gap-5 border-b border-ink/12 py-3">
                              <span className="min-w-0">
                                <span className="block font-semibold text-ink">{activity.name}</span>
                                {activity.description && <span className="mt-0.5 block text-[0.94rem] leading-snug text-ink/70">{activity.description}</span>}
                              </span>
                              <span className={cn('shrink-0 text-right', price ? 'font-display text-[1.15rem] text-ink' : 'text-sm text-ink/60')}>
                                {price ?? t('included.optionalOnRequest')}
                              </span>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  )}

                  {hasWays && (
                    <div>
                      <h3 className="text-[1.25rem] text-ink md:text-[1.375rem]">{t('included.waysTitle')}</h3>
                      <div className={cn('mt-3 grid gap-x-10 gap-y-5', pkg.optionalActivities.length === 0 && 'md:grid-cols-2')}>
                        {pkg.accommodationTiers.length > 0 && (
                          <div>
                            <h4 className="text-[0.8125rem] font-semibold text-ink/60">{t('included.tiersTitle')}</h4>
                            <ul className="mt-2 flex flex-wrap gap-1.5">
                              {pkg.accommodationTiers.map((tier) => (
                                <li key={tier} className="inline-flex h-8 items-center rounded-full border border-ink/12 bg-paper px-3 text-[0.875rem] font-semibold text-ink">
                                  {m(ACCOMMODATION_TIER_KEYS[tier])}
                                </li>
                              ))}
                            </ul>
                            <p className="mt-2.5 max-w-[44ch] text-[0.94rem] leading-relaxed text-ink/70">{t('included.tiersBody')}</p>
                          </div>
                        )}
                        {pkg.travelStyles.length > 0 && (
                          <div>
                            <h4 className="text-[0.8125rem] font-semibold text-ink/60">{t('included.stylesTitle')}</h4>
                            <dl className="mt-2 space-y-2.5">
                              {pkg.travelStyles.map((style) => (
                                <div key={style}>
                                  <dt className="font-semibold text-ink">{m(TRAVEL_STYLE_KEYS[style])}</dt>
                                  <dd className="max-w-[44ch] text-[0.94rem] leading-relaxed text-ink/70">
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
            </TourSheet>

            {/* ───────────── Dates and prices: the one night band of the page ───────────── */}
            <TourSheet tone="night" id="prices" labelledBy="prices-heading" className={ANCHOR}>
              <SheetHead id="prices-heading" title={t('prices.title')} />

              <div className={cn('mt-6 grid gap-x-10 gap-y-8 md:mt-8', !hasRules && 'md:grid-cols-2')}>
                {/* Departures from the database, or an honest "your own dates". */}
                <Reveal>
                  <h3 className="text-[1.25rem] text-paper md:text-[1.375rem]">{hasDates ? t('prices.datesTitle') : t('prices.ownDatesTitle')}</h3>
                  {hasDates ? (
                    <ul className="mt-3 border-t border-mist/20">
                      {pkg.availability.map((slot) => (
                        <li key={slot.id} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 border-b border-mist/20 py-3.5">
                          <div>
                            <p className="font-display text-[1.2rem] leading-tight text-paper">
                              <time dateTime={isoDate(slot.startDate)}>{formatDateRange(slot.startDate, slot.endDate, locale)}</time>
                            </p>
                            <p className="mt-1 text-[0.94rem] text-mist">
                              {slot.spotsTotal !== null && slot.spotsLeft !== null ? t('prices.spotsLeft', { count: slot.spotsLeft }) : t('prices.spotsOpen')}
                              {slot.note && ` · ${slot.note}`}
                            </p>
                          </div>
                          {pkg.isBookable && (
                            <Link
                              href={quoteHref}
                              className="group inline-flex min-h-11 items-center gap-2 text-[0.94rem] font-semibold text-sun transition-colors hover:text-sun-hover"
                            >
                              {t('prices.askDate')}
                              <ArrowRight aria-hidden className="size-4 transition-transform duration-300 group-hover:translate-x-1" strokeWidth={1.75} />
                            </Link>
                          )}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-2.5 max-w-[48ch] leading-relaxed text-sand/90 md:text-[1.0625rem]">{t('prices.ownDatesBody')}</p>
                  )}
                </Reveal>

                {/* Price rules exactly as staff entered them, grouped by travel style. Nothing is calculated here. */}
                {hasRules ? (
                  <Reveal delay={100}>
                    <h3 className="text-[1.25rem] text-paper md:text-[1.375rem]">{t('prices.rulesTitle')}</h3>
                    <div className="mt-3 space-y-7">
                      {[...priceGroups.entries()].map(([style, rules]) => (
                        <div key={style}>
                          <h4 className="text-[0.94rem] font-semibold text-sun">{style === 'ANY' ? t('prices.anyStyle') : m(TRAVEL_STYLE_KEYS[style])}</h4>
                          <table className={cn(styles.rules, 'table-stack mt-2 w-full border-t border-mist/20 text-left text-[0.975rem]')}>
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
                                          <span className="font-display text-[1.2rem] text-paper">{adult}</span> <span className="text-sm text-mist">{basis}</span>
                                        </span>
                                      ) : (
                                        <span className="text-mist">{t('prices.noChildPrice')}</span>
                                      )}
                                    </td>
                                    <td data-label={t('prices.child')} className="py-3.5">
                                      {child ? <span className="font-display text-[1.2rem] text-paper">{child}</span> : <span className="text-mist">{t('prices.noChildPrice')}</span>}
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
                  <Reveal delay={100}>
                    <h3 className="text-[1.25rem] text-paper md:text-[1.375rem]">{t('prices.onRequestTitle')}</h3>
                    <p className="mt-2.5 max-w-[52ch] leading-relaxed text-sand/90 md:text-[1.0625rem]">{t('prices.onRequestBody')}</p>
                  </Reveal>
                )}
              </div>

              {pkg.priceNote && (
                <div className="mt-7 max-w-[60ch] border-l-2 border-sun pl-4">
                  <p className="text-[0.8125rem] font-semibold text-mist">{t('prices.noteLabel')}</p>
                  <p className="mt-1 leading-relaxed text-sand">{pkg.priceNote}</p>
                </div>
              )}

              <div className="mt-7 flex flex-wrap items-center gap-3 border-t border-mist/15 pt-6 md:mt-9">
                {mainAction('max-md:w-full')}
                <WhatsAppButton variant="inline" tone="night" message={whatsappMessage} className="max-md:w-full" />
                {!pkg.isBookable && <p className="text-[0.94rem] font-semibold text-sun max-md:w-full">{t('cta.notBookable')}</p>}
              </div>
            </TourSheet>

            {/* ───────────── Gallery ───────────── */}
            {pkg.images.length > 0 && (
              <TourSheet id="gallery" labelledBy="gallery-heading" className={ANCHOR}>
                <SheetHead
                  id="gallery-heading"
                  title={t('gallery.title')}
                  aside={<p className="text-[0.94rem] text-ink/60">{t('gallery.counter', { n: 1, total: pkg.images.length })}</p>}
                />
                <div className="mt-5 md:mt-7">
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
              </TourSheet>
            )}
          </div>
        </div>
      </div>

      {/* ───────────── A window on the landscape ───────────── */}
      <Section tone="window">{t('window')}</Section>

      {/* ───────────── Related trips ───────────── */}
      {related.length > 0 && (
        <Section tone="sand" space="md" labelledBy="related-heading">
          <SectionHeading id="related-heading" title={t('related.title')} action={{ href: '/tours', label: t('related.viewAll') }} />
          <Rail
            className="mt-5 md:mt-8"
            label={t('related.railLabel')}
            prevLabel={c('carousel.previous')}
            nextLabel={c('carousel.next')}
            tone="paper"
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

      {/* The action bar leaves when this comes on screen, so it never sits over the closing band or footer. */}
      <div id="tour-end" aria-hidden />
      <QuoteBand photo={CLOSING[pkg.serviceLine]} tourSlug={pkg.isBookable ? pkg.slug : undefined} />

      {/* Phones and tablets: price on the left, the main button on the right, at the very bottom of the screen. */}
      <ActionBar endId="tour-end">
        <div className="min-w-0">
          <p className="truncate text-[0.8125rem] leading-5 text-ink/60">{pkg.title}</p>
          <p className="leading-tight">
            <PriceTag
              price={pkg.startingPrice}
              currency={pkg.startingCurrency}
              fromLabel={m('from')}
              quoteLabel={pkg.isBookable ? t('price.onRequest') : t('cta.notBookable')}
              locale={locale}
              tone="paper"
              size="sm"
              className={cn(!hasPrice && '!text-[0.975rem] !text-ink')}
            />
          </p>
        </div>
        <div className="shrink-0">{mainAction()}</div>
      </ActionBar>
    </>
  );
}
