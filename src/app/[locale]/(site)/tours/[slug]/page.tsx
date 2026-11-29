// Tour Package Details: the template every package page is built from. All content comes from the database
// through getPackageBySlug; a price is printed only when the package really has one.

import type { Metadata } from 'next';
import type { ServiceLine, TravelStyle } from '@prisma/client';
import { notFound } from 'next/navigation';
import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { routing } from '@/i18n/routing';
import { ArrowDown, ArrowRight, ArrowUpRight, Check, ChevronDown, MessageCircle, X } from 'lucide-react';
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
import { getSettings, whatsappLink } from '@/lib/settings';
import { absoluteUrl, breadcrumbLd, buildMetadata, touristTripLd } from '@/lib/seo';
import { cn } from '@/lib/cn';
import { PackageCard } from '@/components/catalog/PackageCard';
import { PriceTag } from '@/components/catalog/PriceTag';
import { TanzaniaMap } from '@/components/catalog/TanzaniaMap';
import { PageHero } from '@/components/media/PageHero';
import { Rail } from '@/components/motion/Rail';
import { JsonLd } from '@/components/seo/JsonLd';
import { Breadcrumbs } from '@/components/site/Breadcrumbs';
import { ButtonLink } from '@/components/site/ButtonLink';
import { QuoteBand } from '@/components/site/QuoteBand';
import { BeforeYouGo } from '@/components/editorial/BeforeYouGo';
import { SectionHeading } from '@/components/site/SectionHeading';
import { ActionBar } from '@/components/tours/ActionBar';
import { Gallery } from '@/components/tours/Gallery';
import { ItineraryTimeline } from '@/components/tours/ItineraryTimeline';
import { SectionNav, type SectionNavItem } from '@/components/tours/SectionNav';
import styles from '@/components/tours/tours.module.css';
import { H2, H3, QUIET } from '@/components/tours/ui';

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

// Text inside a small glass card.
const CARD = 'glass p-4 sm:p-5';
const BODY = 'text-[0.9063rem] leading-relaxed text-sand/90';
const SMALL_LABEL = 'text-[0.75rem] font-semibold text-mist';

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

  const [t, m, nav, c, related, settings] = await Promise.all([
    getTranslations('packages.detail'),
    getTranslations('meta'),
    getTranslations('nav'),
    getTranslations('common'),
    getRelatedPackages(pkg, 4),
    getSettings(),
  ]);

  const url = absoluteUrl(locale, `/tours/${pkg.slug}`);
  const typeLabel = m(SERVICE_LINE_KEYS[pkg.serviceLine]);
  const duration = formatDuration(pkg.durationDays, pkg.durationNights, locale);
  const quoteHref = `/request-quote?tour=${encodeURIComponent(pkg.slug)}`;
  const hasPrice = pkg.startingPrice !== null && Number(pkg.startingPrice) > 0;

  // ── Key facts ── (the trip type is the small label above the title, so it is not repeated here)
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
  const hasHighlights = pkg.highlights.length > 0;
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
    <ButtonLink href={pkg.isBookable ? quoteHref : '/contact'} className={className}>
      {pkg.isBookable ? m('requestQuote') : t('cta.contact')}
    </ButtonLink>
  );
  // The quiet second action: a WhatsApp chat that already names this trip. Nothing until a number is saved in Settings.
  const whatsappHref = whatsappLink(settings, t('cta.whatsapp', { title: pkg.title }));
  const whatsapp = (className?: string) =>
    whatsappHref && (
      <a href={whatsappHref} target="_blank" rel="noopener noreferrer" className={cn(QUIET, className)}>
        <MessageCircle aria-hidden className="size-4" strokeWidth={1.75} />
        {c('whatsapp.label')}
      </a>
    );
  const notBookable = !pkg.isBookable && (
    <p className="rounded-[10px] border border-sun/40 bg-night/50 px-3.5 py-2.5 text-[0.8438rem] leading-snug text-sand/90">
      <span className="block font-semibold text-sun">{t('cta.notBookable')}</span>
      {t('cta.notBookableHint')}
    </p>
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

      {/* ───────────── Header: the words on the left, one modest photograph on the right ───────────── */}
      <PageHero
        eyebrow={[typeLabel, pkg.categoryName].filter(Boolean).join(' · ')}
        title={pkg.title}
        intro={pkg.summary ?? undefined}
        imageUrl={pkg.heroImageUrl}
        imageAlt={pkg.heroImageAlt}
        photo={FALLBACK_HERO[pkg.serviceLine]}
        // A long trip name is cut short on one line rather than wrapping the trail onto two.
        breadcrumb={
          <Breadcrumbs
            className="[&_li:not(:last-child)]:shrink-0 [&_ol]:flex-nowrap [&_span[aria-current]]:block [&_span[aria-current]]:leading-[2.75rem]"
            items={[{ label: m('breadcrumbHome'), href: '/' }, { label: nav('tours'), href: '/tours' }, { label: pkg.title }]}
          />
        }
        className="!pb-5 md:!pb-7"
      >
        <dl aria-label={t('facts.label')} className="grid grid-cols-2 gap-x-5 gap-y-3 sm:flex sm:flex-wrap sm:gap-x-7">
          {facts.map((fact) => (
            <div key={fact.label} className="min-w-0">
              <dt className="text-[0.75rem] leading-5 text-mist on-world">{fact.label}</dt>
              <dd className="text-[0.875rem] font-semibold leading-snug text-paper on-world">{fact.value}</dd>
            </div>
          ))}
        </dl>
        {notBookable && <div className="mt-4 max-w-md lg:hidden">{notBookable}</div>}
      </PageHero>

      <div className="column grid gap-x-6 gap-y-8 pb-4 lg:grid-cols-[minmax(0,1fr)_19rem] lg:items-start xl:grid-cols-[minmax(0,1fr)_21rem] xl:gap-x-8">
        {/* ───────────── Summary card: price, the main button and the key facts, beside the content on wide screens ───────────── */}
        <aside aria-label={t('facts.label')} className="hidden lg:sticky lg:top-20 lg:col-start-2 lg:row-start-1 lg:block">
          <div className="glass p-5">
            <p className={SMALL_LABEL}>{t('price.label')}</p>
            <p className="mt-1">
              <PriceTag
                price={pkg.startingPrice}
                currency={pkg.startingCurrency}
                fromLabel={m('from')}
                quoteLabel={t('price.onRequest')}
                locale={locale}
                size="md"
                className={cn(!hasPrice && '!font-display !text-[1.4rem] !font-normal !leading-tight !text-paper')}
              />
            </p>
            <div className="mt-4 grid justify-items-start gap-1">
              {mainAction('w-full')}
              {whatsapp()}
            </div>
            {notBookable && <div className="mt-3">{notBookable}</div>}

            <dl className="mt-3 border-b border-white/10">
              {facts.map((fact) => (
                <div key={fact.label} className="flex items-baseline justify-between gap-4 border-t border-white/10 py-2.5">
                  <dt className="shrink-0 text-[0.8125rem] text-mist">{fact.label}</dt>
                  <dd className="text-right text-[0.8438rem] font-semibold leading-snug text-paper">{fact.value}</dd>
                </div>
              ))}
            </dl>

            <a href="#prices" className={cn(QUIET, 'group mt-2')}>
              {t('price.seePrices')}
              <ArrowDown aria-hidden className="size-4 transition-transform duration-300 group-hover:translate-y-0.5" strokeWidth={1.75} />
            </a>
          </div>
        </aside>

        <div className="flex min-w-0 flex-col gap-9 sm:gap-11 lg:col-start-1 lg:row-start-1">
          {/* ───────────── Section chips: they stay under the header while the page scrolls ───────────── */}
          <SectionNav items={sections} label={t('nav.label')} className="-mb-4 sm:-mb-6" />

          {/* ───────────── Overview ───────────── */}
          <section id="overview" aria-labelledby="overview-heading" className={ANCHOR}>
            <h2 id="overview-heading" className={H2}>
              {t('overview.title')}
            </h2>
            <div className={cn('mt-4 grid gap-2.5 sm:gap-3', hasHighlights && 'md:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] md:items-start')}>
              <div className={CARD}>
                {lead && <p className="max-w-[68ch] text-[0.9688rem] leading-relaxed text-paper">{lead}</p>}
                {rest.length > 0 && (
                  <>
                    {/* Phones show the opening paragraph; this opens the rest without any script. */}
                    <input type="checkbox" id="overview-more" className={cn(styles.more, 'sr-only md:hidden')} />
                    <div className={cn(styles.rest, BODY, 'mt-3 max-w-[68ch] space-y-3')}>
                      {rest.map((text, i) => (
                        <p key={i}>{text}</p>
                      ))}
                    </div>
                    <label htmlFor="overview-more" className={cn(styles.moreLabel, QUIET, 'mt-1.5 cursor-pointer rounded-[6px] md:hidden')}>
                      {t('overview.readMore')}
                      <ChevronDown aria-hidden className="size-4" strokeWidth={1.75} />
                    </label>
                  </>
                )}

                {/* Without coordinates there is no map, so the places are simply listed. */}
                {mapped.length === 0 && pkg.destinations.length > 0 && (
                  <div className="mt-5">
                    <h3 className={H3}>{t('overview.placesTitle')}</h3>
                    <ul className="mt-2 border-t border-white/10">
                      {pkg.destinations.map((place) => (
                        <li key={place.slug} className="border-b border-white/10">
                          <Link href={`/destinations/${place.slug}`} className="group flex min-h-11 items-center gap-4 py-2">
                            <span className="min-w-0 flex-1">
                              <span className="block text-[0.9063rem] font-semibold text-paper transition-colors group-hover:text-sun">{place.name}</span>
                              {place.region && <span className="block truncate text-[0.8125rem] text-mist">{place.region}</span>}
                            </span>
                            <ArrowUpRight aria-hidden className="size-4 shrink-0 text-sun" strokeWidth={1.75} />
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              {hasHighlights && (
                <div className={CARD}>
                  <h3 className={H3}>{t('overview.highlightsTitle')}</h3>
                  <ul className="mt-3 space-y-2">
                    {pkg.highlights.map((item, i) => (
                      <li key={i} className="flex gap-2.5 text-[0.875rem] leading-snug text-sand/90">
                        <span aria-hidden className="mt-[0.62em] h-px w-3 shrink-0 bg-sun" />
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </section>

          {/* ───────────── Day-by-day itinerary ───────────── */}
          <section id="itinerary" aria-labelledby="itinerary-heading" className={ANCHOR}>
            {days.length > 0 ? (
              <ItineraryTimeline
                days={days}
                heading={
                  <>
                    <h2 id="itinerary-heading" className={H2}>
                      {t('itinerary.title')}
                    </h2>
                    <p className="mt-1.5 text-[0.875rem] text-paper/85 on-world">
                      <span className="font-semibold text-sun">{itineraryLength}</span>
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
                <h2 id="itinerary-heading" className={H2}>
                  {t('itinerary.title')}
                </h2>
                <div className={cn(CARD, 'mt-4 max-w-xl')}>
                  <h3 className={H3}>{t('itinerary.emptyTitle')}</h3>
                  <p className={cn(BODY, 'mt-2')}>{t('itinerary.emptyBody')}</p>
                  <div className="mt-4">{mainAction()}</div>
                </div>
              </>
            )}
          </section>

          {/* ───────────── Included and not included ───────────── */}
          <section id="included" aria-labelledby="included-heading" className={ANCHOR}>
            <h2 id="included-heading" className={H2}>
              {t('included.title')}
            </h2>

            {lists.length > 0 ? (
              <div className={cn('mt-4 grid gap-2.5 sm:gap-3', lists.length > 1 && 'md:grid-cols-2')}>
                {lists.map((list) => (
                  <div key={list.title} className={CARD}>
                    <h3 className={H3}>{list.title}</h3>
                    <ul className="mt-3 space-y-2">
                      {list.items.map((item, i) => (
                        <li key={i} className="flex gap-2.5 text-[0.875rem] leading-snug text-sand/90">
                          {list.yes ? (
                            <Check aria-hidden className="mt-[0.12rem] size-4 shrink-0 text-sun" strokeWidth={2.25} />
                          ) : (
                            <X aria-hidden className="mt-[0.12rem] size-4 shrink-0 text-mist/70" strokeWidth={1.75} />
                          )}
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-3 max-w-[52ch] text-[0.9375rem] leading-relaxed text-paper/85 on-world">{t('included.onRequest')}</p>
            )}

            {(pkg.optionalActivities.length > 0 || hasWays) && (
              <div className={cn('mt-2.5 grid gap-2.5 sm:mt-3 sm:gap-3', pkg.optionalActivities.length > 0 && hasWays && 'md:grid-cols-2')}>
                {pkg.optionalActivities.length > 0 && (
                  <div className={CARD}>
                    <h3 className={H3}>{t('included.optionalTitle')}</h3>
                    <p className="mt-1 text-[0.8125rem] text-mist">{t('included.optionalIntro')}</p>
                    <ul className="mt-3 border-t border-white/10">
                      {pkg.optionalActivities.map((activity) => {
                        const price =
                          activity.price !== null && activity.currency && Number(activity.price) > 0
                            ? formatPrice(activity.price, activity.currency, locale)
                            : null;
                        return (
                          <li key={activity.id} className="flex items-baseline justify-between gap-4 border-b border-white/10 py-2.5 last:border-b-0 last:pb-0">
                            <span className="min-w-0">
                              <span className="block text-[0.875rem] font-semibold text-paper">{activity.name}</span>
                              {activity.description && <span className="mt-0.5 block text-[0.8125rem] leading-snug text-sand/75">{activity.description}</span>}
                            </span>
                            <span className={cn('shrink-0 text-right', price ? 'font-display text-[1.0625rem] text-paper' : 'text-[0.8125rem] text-mist')}>
                              {price ?? t('included.optionalOnRequest')}
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                )}

                {hasWays && (
                  <div className={CARD}>
                    <h3 className={H3}>{t('included.waysTitle')}</h3>
                    <div className={cn('mt-3 grid gap-x-8 gap-y-4', pkg.optionalActivities.length === 0 && 'md:grid-cols-2')}>
                      {pkg.accommodationTiers.length > 0 && (
                        <div>
                          <h4 className={SMALL_LABEL}>{t('included.tiersTitle')}</h4>
                          <ul className="mt-2 flex flex-wrap gap-1.5">
                            {pkg.accommodationTiers.map((tier) => (
                              <li key={tier} className="inline-flex h-7 items-center rounded-[8px] border border-white/15 px-2.5 text-[0.8125rem] font-semibold text-sand">
                                {m(ACCOMMODATION_TIER_KEYS[tier])}
                              </li>
                            ))}
                          </ul>
                          <p className="mt-2 max-w-[44ch] text-[0.8438rem] leading-relaxed text-sand/75">{t('included.tiersBody')}</p>
                        </div>
                      )}
                      {pkg.travelStyles.length > 0 && (
                        <div>
                          <h4 className={SMALL_LABEL}>{t('included.stylesTitle')}</h4>
                          <dl className="mt-2 space-y-2">
                            {pkg.travelStyles.map((style) => (
                              <div key={style}>
                                <dt className="text-[0.875rem] font-semibold text-paper">{m(TRAVEL_STYLE_KEYS[style])}</dt>
                                <dd className="max-w-[44ch] text-[0.8438rem] leading-relaxed text-sand/75">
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
          </section>

          {/* ───────────── Dates and prices ───────────── */}
          <section id="prices" aria-labelledby="prices-heading" className={ANCHOR}>
            <h2 id="prices-heading" className={H2}>
              {t('prices.title')}
            </h2>

            <div className={cn('mt-4 grid gap-2.5 sm:gap-3', !hasRules && 'md:grid-cols-2')}>
              {/* Departures from the database, or an honest "your own dates". */}
              <div className={CARD}>
                <h3 className={H3}>{hasDates ? t('prices.datesTitle') : t('prices.ownDatesTitle')}</h3>
                {hasDates ? (
                  <ul className="mt-2.5 border-t border-white/10">
                    {pkg.availability.map((slot) => (
                      <li key={slot.id} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-0.5 border-b border-white/10 py-2.5 last:border-b-0 last:pb-0">
                        <div>
                          <p className="font-display text-[1.0625rem] leading-tight text-paper">
                            <time dateTime={isoDate(slot.startDate)}>{formatDateRange(slot.startDate, slot.endDate, locale)}</time>
                          </p>
                          <p className="mt-0.5 text-[0.8125rem] text-mist">
                            {slot.spotsTotal !== null && slot.spotsLeft !== null ? t('prices.spotsLeft', { count: slot.spotsLeft }) : t('prices.spotsOpen')}
                            {slot.note && ` · ${slot.note}`}
                          </p>
                        </div>
                        {pkg.isBookable && (
                          <Link href={quoteHref} className="group inline-flex min-h-10 items-center gap-1.5 text-[0.875rem] font-semibold text-sun transition-colors hover:text-sun-hover">
                            {t('prices.askDate')}
                            <ArrowRight aria-hidden className="size-4 transition-transform duration-300 group-hover:translate-x-1" strokeWidth={1.75} />
                          </Link>
                        )}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className={cn(BODY, 'mt-2 max-w-[52ch]')}>{t('prices.ownDatesBody')}</p>
                )}
              </div>

              {/* Price rules exactly as staff entered them, grouped by travel style. Nothing is calculated here. */}
              {hasRules ? (
                <div className={CARD}>
                  <h3 className={H3}>{t('prices.rulesTitle')}</h3>
                  <div className="mt-2.5 space-y-5">
                    {[...priceGroups.entries()].map(([style, rules]) => (
                      <div key={style}>
                        <h4 className="text-[0.8125rem] font-semibold text-sun">{style === 'ANY' ? t('prices.anyStyle') : m(TRAVEL_STYLE_KEYS[style])}</h4>
                        <table className={cn(styles.rules, 'table-stack mt-1.5 w-full border-t border-white/10 text-left text-[0.875rem]')}>
                          <thead>
                            <tr className="text-[0.75rem] text-mist">
                              <th scope="col" className="py-2 pr-4 font-semibold">{t('prices.option')}</th>
                              <th scope="col" className="py-2 pr-4 font-semibold">{t('prices.travellers')}</th>
                              <th scope="col" className="py-2 pr-4 font-semibold">{t('prices.adult')}</th>
                              <th scope="col" className="py-2 font-semibold">{t('prices.child')}</th>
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
                                <tr key={rule.id} className="border-b border-white/10 align-top last:border-b-0">
                                  <td data-primary className="py-2.5 pr-4">
                                    <span className="block font-semibold text-paper">{name}</span>
                                    {season && <span className="block text-[0.8125rem] text-mist">{season}</span>}
                                  </td>
                                  <td data-label={t('prices.travellers')} className="py-2.5 pr-4 text-sand">
                                    {paxLabel(rule)}
                                  </td>
                                  <td data-label={t('prices.adult')} className="py-2.5 pr-4">
                                    {adult ? (
                                      <span>
                                        <span className="font-display text-[1.0625rem] text-paper">{adult}</span> <span className="text-[0.8125rem] text-mist">{basis}</span>
                                      </span>
                                    ) : (
                                      <span className="text-mist">{t('prices.noChildPrice')}</span>
                                    )}
                                  </td>
                                  <td data-label={t('prices.child')} className="py-2.5">
                                    {child ? <span className="font-display text-[1.0625rem] text-paper">{child}</span> : <span className="text-mist">{t('prices.noChildPrice')}</span>}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className={CARD}>
                  <h3 className={H3}>{t('prices.onRequestTitle')}</h3>
                  <p className={cn(BODY, 'mt-2 max-w-[56ch]')}>{t('prices.onRequestBody')}</p>
                </div>
              )}
            </div>

            {pkg.priceNote && (
              <div className="mt-4 max-w-[60ch] border-l-2 border-sun pl-3.5">
                <p className={cn(SMALL_LABEL, 'on-world')}>{t('prices.noteLabel')}</p>
                <p className="mt-0.5 text-[0.875rem] leading-relaxed text-paper/90 on-world">{pkg.priceNote}</p>
              </div>
            )}

            <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-1">
              {mainAction()}
              {whatsapp('on-world')}
              {!pkg.isBookable && <p className="text-[0.8438rem] font-semibold text-sun on-world max-md:w-full">{t('cta.notBookable')}</p>}
            </div>
          </section>

          {/* ───────────── Gallery: a small rail; a tap opens the full-screen viewer ───────────── */}
          {pkg.images.length > 0 && (
            <section id="gallery" aria-labelledby="gallery-heading" className={ANCHOR}>
              <h2 id="gallery-heading" className={H2}>
                {t('gallery.title')}
              </h2>
              <div className="mt-4">
                <Gallery
                  images={pkg.images}
                  fallbackAlt={pkg.title}
                  labels={{
                    rail: t('gallery.title'),
                    open: pkg.images.map((_, i) => t('gallery.open', { n: i + 1, total: pkg.images.length })),
                    counter: pkg.images.map((_, i) => t('gallery.counter', { n: i + 1, total: pkg.images.length })),
                    dialog: t('gallery.dialogLabel'),
                    close: t('gallery.close'),
                    previous: t('gallery.previous'),
                    next: t('gallery.next'),
                  }}
                />
              </div>
            </section>
          )}

          {/* ───────────── The route on the map ───────────── */}
          {mapped.length > 0 && (
            <section aria-labelledby="route-heading">
              <h2 id="route-heading" className={H2}>
                {t('route.title')}
              </h2>
              {mapped.length > 1 && <p className="mt-1.5 text-[0.875rem] text-paper/85 on-world max-md:hidden">{t('route.intro')}</p>}
              {/* On tablets the map would fill the whole column and run a screen tall, so it is held to a modest square there. */}
              <div className="glass mt-4 p-3 sm:p-5 md:max-lg:[&_.tz-map>div:first-child>div]:max-w-[26rem]">
                <TanzaniaMap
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
              </div>
            </section>
          )}
        </div>
      </div>

      {/* ───────────── Related trips: four across on wide screens, a swipe rail below that ───────────── */}
      {related.length > 0 && (
        <section aria-labelledby="related-heading" className="column pt-8 sm:pt-10">
          <SectionHeading id="related-heading" title={t('related.title')} action={{ href: '/tours', label: t('related.viewAll') }} />
          <Rail
            className="mt-4"
            label={t('related.railLabel')}
            prevLabel={c('carousel.previous')}
            nextLabel={c('carousel.next')}
            tone="night"
            itemClassName="w-[13.5rem] sm:w-[14.75rem] lg:w-[calc((100%-2.25rem)/4)]"
            gapClassName="gap-2.5 sm:gap-3"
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
        </section>
      )}

      <BeforeYouGo locale={locale} />

      {/* The action bar leaves when this comes on screen, so it never sits over the closing band or footer. */}
      <div id="tour-end" aria-hidden />
      <QuoteBand photo={CLOSING[pkg.serviceLine]} tourSlug={pkg.isBookable ? pkg.slug : undefined} />

      {/* Phones and tablets: price on the left, the main button on the right, at the very bottom of the screen. */}
      <ActionBar endId="tour-end">
        <div className="min-w-0">
          <p className="truncate text-[0.75rem] leading-5 text-mist">{pkg.title}</p>
          <p className="leading-tight">
            <PriceTag
              price={pkg.startingPrice}
              currency={pkg.startingCurrency}
              fromLabel={m('from')}
              quoteLabel={pkg.isBookable ? t('price.onRequest') : t('cta.notBookable')}
              locale={locale}
              size="sm"
              className={cn(!hasPrice && '!text-[0.9063rem] !text-paper')}
            />
          </p>
        </div>
        <div className="shrink-0">{mainAction()}</div>
      </ActionBar>
    </>
  );
}
