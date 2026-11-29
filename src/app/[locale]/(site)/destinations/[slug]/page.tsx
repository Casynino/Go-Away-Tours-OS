// One destination: a big framed photo with the facts on an ivory sheet, what the place is like beside a small
// locator map, what to look for and when to go, photos on the one night band, a window on the landscape,
// the published tours that visit it, and the nearest places as a list. Phones get a fixed action bar at the bottom.
// Data: getDestinationBySlug() and listDestinations() from src/lib/catalog.ts. Text: messages/<locale>/destinations.json (detail.*).

import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { routing } from '@/i18n/routing';
import { ArrowDown, ArrowRight, ChevronRight, MapPin } from 'lucide-react';
import { getDestinationBySlug, listDestinations } from '@/lib/catalog';
import { DIFFICULTY_KEYS, SERVICE_LINE_KEYS, formatDuration } from '@/lib/format';
import { absoluteUrl, assetUrl, breadcrumbLd, buildMetadata, type JsonLdData } from '@/lib/seo';
import { Link } from '@/i18n/navigation';
import { JsonLd } from '@/components/seo/JsonLd';
import { PackageCard } from '@/components/catalog/PackageCard';
import { PageHero } from '@/components/media/PageHero';
import { Photo } from '@/components/media/Photo';
import { Rail } from '@/components/motion/Rail';
import { Reveal } from '@/components/motion/Reveal';
import { RevealImage } from '@/components/motion/RevealImage';
import { Breadcrumbs } from '@/components/site/Breadcrumbs';
import { ButtonLink } from '@/components/site/ButtonLink';
import { QuoteBand } from '@/components/site/QuoteBand';
import { BeforeYouGo } from '@/components/editorial/BeforeYouGo';
import { tourHref } from '@/components/tours/query';
import { Section } from '@/components/site/Section';
import { cn } from '@/lib/cn';
import { SectionHeading } from '@/components/site/SectionHeading';
import { buttonClass } from '@/components/ui/Button';
import { LocatorMap } from '@/components/destinations/LocatorMap';
import { ReadMore } from '@/components/destinations/ReadMore';
import { StickyPlanBar } from '@/components/destinations/StickyPlanBar';
import { formatCoordinates, nearestPlaces, splitLead } from '@/components/destinations/geo';

type Props = { params: Promise<{ locale: string; slug: string }> };

/** How many sights are listed before the rest fold away. */
const SIGHTS_SHOWN = 6;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const place = await getDestinationBySlug(slug);
  if (!place) return {};
  const t = await getTranslations({ locale, namespace: 'destinations' });
  return buildMetadata({
    locale,
    path: `/destinations/${place.slug}`,
    title: place.seoTitle ?? t('detail.metaTitle', { name: place.name }),
    description: place.seoDescription ?? place.summary ?? t('detail.metaDescription', { name: place.name }),
    image: place.heroImageUrl,
    imageAlt: place.heroImageAlt,
  });
}

export default async function DestinationPage({ params }: Props) {
  const { locale, slug } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  const place = await getDestinationBySlug(slug);
  if (!place) notFound();

  const [t, m, c, nav, all] = await Promise.all([
    getTranslations('destinations'),
    getTranslations('meta'),
    getTranslations('common'),
    getTranslations('nav'),
    listDestinations(),
  ]);

  const name = place.name;
  // "Plan a trip here" opens the planner with this place already ticked.
  const planHref = { pathname: '/plan-your-trip', query: { destination: place.slug } };
  const pageUrl = absoluteUrl(locale, `/destinations/${place.slug}`);
  const hasPosition = typeof place.latitude === 'number' && typeof place.longitude === 'number';
  const coordinates = hasPosition ? formatCoordinates(place.latitude as number, place.longitude as number, locale) : null;
  const kmFormat = new Intl.NumberFormat(locale);

  const { lead, paragraphs } = splitLead(place.description);
  const hasStory = Boolean(lead) || paragraphs.length > 0;

  // The first gallery photo sits beside the list of sights; the rest go in the rail.
  const sidePhoto = place.images[0] ?? (place.heroImageUrl ? { url: place.heroImageUrl, alt: place.heroImageAlt } : null);
  const gallery = place.images.slice(1);
  const sights = place.attractions.filter((line) => line.trim().length > 0);
  const firstSights = sights.slice(0, SIGHTS_SHOWN);
  const moreSights = sights.slice(SIGHTS_SHOWN);
  const hasSights = sights.length > 0 || Boolean(place.bestTimeToVisit);

  const nearby = nearestPlaces(place, all, 3);

  // The chips that jump down the page: only the sections this place really has.
  const jumps = [
    { id: 'about', label: t('detail.nav.about') },
    ...(hasSights ? [{ id: 'sights', label: t('detail.nav.sights') }] : []),
    ...(gallery.length > 0 ? [{ id: 'photos', label: t('detail.nav.photos') }] : []),
    { id: 'tours', label: t('detail.nav.tours') },
    ...(nearby.length > 0 ? [{ id: 'nearby', label: t('detail.nav.nearby') }] : []),
  ];
  const sightRow = 'flex items-baseline gap-4 border-b border-ink/10 py-3.5 lg:py-[1.125rem]';
  const sightNumber = 'w-7 shrink-0 font-display text-[1.15rem] leading-none text-teal';
  const sightText = 'text-base leading-snug text-ink lg:text-[1.125rem]';

  const placeLd: JsonLdData = {
    '@context': 'https://schema.org',
    '@type': 'TouristDestination',
    name,
    url: pageUrl,
    ...(place.summary || place.seoDescription ? { description: place.summary ?? place.seoDescription } : {}),
    ...(place.heroImageUrl ? { image: assetUrl(place.heroImageUrl) } : {}),
    ...(hasPosition ? { geo: { '@type': 'GeoCoordinates', latitude: place.latitude, longitude: place.longitude } } : {}),
    ...(place.region ? { containedInPlace: { '@type': 'Place', name: place.region } } : {}),
  };

  return (
    <>
      <JsonLd
        data={[
          placeLd,
          breadcrumbLd([
            { name: m('breadcrumbHome'), url: absoluteUrl(locale, '/') },
            { name: nav('destinations'), url: absoluteUrl(locale, '/destinations') },
            { name, url: pageUrl },
          ]),
        ]}
      />

      {/* A big rounded photograph with the name on it; the summary, facts and actions sit on a sheet over its edge. */}
      <div id="destination-hero">
        <PageHero
          size="tall"
          panel="sheet"
          className="max-md:[&>div:first-child]:min-h-[max(56dvh,24rem)]"
          imageUrl={place.heroImageUrl}
          imageAlt={place.heroImageAlt}
          eyebrow={place.region ?? nav('destinations')}
          title={name}
          intro={place.summary ?? undefined}
          breadcrumb={
            <Breadcrumbs
              tone="night"
              items={[{ label: m('breadcrumbHome'), href: '/' }, { label: nav('destinations'), href: '/destinations' }, { label: name }]}
            />
          }
          actions={
            <>
              <a href="#tours" className={buttonClass('primary', 'md', 'group !rounded-full max-sm:grow')}>
                {t('detail.seeTours')}
                <ArrowDown className="size-4 transition-transform duration-500 ease-out-soft group-hover:translate-y-0.5" strokeWidth={1.75} aria-hidden="true" />
              </a>
              <ButtonLink href={planHref} variant="secondary" tone="paper" className="max-sm:grow">
                {nav('plan')}
              </ButtonLink>
            </>
          }
        >
          {(coordinates || place.packageCount > 0) && (
            <dl className={cn('flex flex-wrap gap-x-9 gap-y-3 text-[0.9rem]', place.summary && 'border-t border-ink/10 pt-4')}>
              {coordinates && (
                <div>
                  <dt className="text-ink/60">{t('detail.position')}</dt>
                  <dd className="mt-0.5 font-semibold tabular-nums text-ink">{coordinates}</dd>
                </div>
              )}
              {place.packageCount > 0 && (
                <div>
                  <dt className="text-ink/60">{t('detail.visitedBy')}</dt>
                  <dd className="mt-0.5 font-semibold text-ink">{m('tripCount', { count: place.packageCount })}</dd>
                </div>
              )}
            </dl>
          )}
        </PageHero>
      </div>

      {/* The place in words, with the locator pinned beside it. */}
      <Section id="about" labelledBy="about-heading" space="md" className="scroll-mt-16">
        <nav aria-label={t('detail.nav.label')} className="rail-track -mx-4 mb-6 overflow-x-auto px-4 md:mb-9 lg:mx-0 lg:px-0">
          <ul className="flex w-max gap-2 py-1">
            {jumps.map((jump, index) => (
              <li key={jump.id}>
                <a href={`#${jump.id}`} className={cn('chip', index === 0 && 'chip-active')} aria-current={index === 0 ? 'true' : undefined}>
                  {jump.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="grid grid-cols-1 gap-x-8 gap-y-7 md:grid-cols-12 lg:gap-x-12">
          <div className="min-w-0 md:col-span-7">
            <SectionHeading id="about-heading" title={t('detail.about.title')} />

            {hasStory ? (
              <>
                {lead && (
                  <Reveal as="p" className="mt-5 border-l-2 border-teal pl-4 font-display text-[clamp(1.3rem,2.4vw,1.9rem)] leading-[1.24] text-ink md:mt-8 lg:pl-6">
                    {lead}
                  </Reveal>
                )}
                {paragraphs.length > 0 && (
                  <ReadMore moreLabel={t('detail.about.more')} lessLabel={t('detail.about.less')} className="mt-5 md:mt-7">
                    <div className="max-w-[64ch] space-y-4 text-base leading-[1.7] text-ink/80 md:space-y-5 md:text-[1.0625rem] md:leading-[1.75]">
                      {paragraphs.map((paragraph, index) => (
                        <p key={index}>{paragraph}</p>
                      ))}
                    </div>
                  </ReadMore>
                )}
              </>
            ) : (
              <p className="mt-5 max-w-[60ch] text-base leading-[1.7] text-ink/80 md:mt-7 md:text-[1.0625rem]">{place.summary ?? t('detail.about.empty', { name })}</p>
            )}
          </div>

          <aside aria-labelledby="locator-heading" className="min-w-0 md:col-span-5 xl:col-span-4 xl:col-start-9">
            <Reveal className="flex overflow-hidden rounded-[20px] border border-ink/8 bg-paper shadow-card sm:rounded-card md:sticky md:top-20 md:block lg:top-24">
              <div className="grid w-[8.25rem] shrink-0 place-items-center bg-sand/60 sm:w-44 md:w-full md:p-3">
                <LocatorMap current={place} others={all} tone="paper" label={t('detail.locator.label', { name })} />
              </div>
              <div className="flex min-w-0 grow flex-col justify-center border-l border-ink/8 px-4 py-3 md:border-l-0 md:border-t md:p-5 lg:p-6">
                <p className="eyebrow !text-teal">{t('detail.locator.eyebrow')}</p>
                <h3 id="locator-heading" className="mt-1.5 text-[1.2rem] leading-[1.12] text-ink md:text-[1.35rem] lg:text-[1.5rem]">
                  {name}
                </h3>
                {(place.region || coordinates) && (
                  <p className="mt-1 text-[0.85rem] leading-snug text-ink/65">
                    {place.region && <span className="block max-md:truncate">{place.region}</span>}
                    {coordinates && <span className="block tabular-nums">{coordinates}</span>}
                  </p>
                )}
                <Link href="/destinations" className="group mt-1 inline-flex min-h-11 w-fit items-center gap-1.5 text-[0.95rem] font-semibold text-teal hover:text-forest md:mt-2">
                  {t('detail.locator.all')}
                  <ArrowRight className="size-4 transition-transform duration-500 ease-out-soft group-hover:translate-x-1" strokeWidth={1.75} aria-hidden="true" />
                </Link>
              </div>
            </Reveal>
          </aside>
        </div>
      </Section>

      {/* What to look for, beside a photograph with the season note laid over its corner. */}
      {hasSights && (
        <Section tone="sheet-sand" id="sights" labelledBy="sights-heading" className="scroll-mt-16">
          <div className="grid grid-cols-1 gap-x-10 gap-y-8 md:grid-cols-12 md:items-start lg:gap-x-12">
            <div className="order-2 md:order-1 md:col-span-5">
              {sidePhoto && (
                <RevealImage from="left" className="aspect-[16/10] rounded-[20px] sm:rounded-card md:aspect-[4/5]">
                  <Photo src={sidePhoto.url} alt={sidePhoto.alt ?? ''} fill quality={60} sizes="(min-width: 768px) 40vw, 92vw" />
                </RevealImage>
              )}

              {place.bestTimeToVisit && sights.length > 0 && (
                <Reveal
                  delay={200}
                  className={cn(
                    'relative z-10 rounded-[20px] border border-ink/8 bg-paper p-5 shadow-card lg:p-7',
                    sidePhoto && 'mx-3 -mt-12 sm:mx-6 sm:-mt-16 md:-mr-6 md:-mt-20 md:ml-4 lg:-mr-10 lg:-mt-28 lg:ml-10',
                  )}
                >
                  <div className="flex items-baseline justify-between gap-4">
                    <h3 className="eyebrow font-sans !text-teal">{t('detail.when.title')}</h3>
                    <span className="-rotate-2 font-script text-[1.35rem] leading-none text-teal" aria-hidden="true">
                      {t('detail.when.note')}
                    </span>
                  </div>
                  <p className="mt-3 text-[0.975rem] leading-relaxed text-ink/80">{place.bestTimeToVisit}</p>
                </Reveal>
              )}
            </div>

            <div className="order-1 md:order-2 md:col-span-7 lg:col-span-6 lg:col-start-7 lg:pt-2">
              {sights.length > 0 ? (
                <>
                  <SectionHeading id="sights-heading" eyebrow={t('detail.sights.eyebrow')} title={t('detail.sights.title')} />
                  <ol className="mt-5 border-t border-ink/10 md:mt-8">
                    {firstSights.map((line, index) => (
                      <Reveal as="li" key={line} delay={index * 70} className={sightRow}>
                        <span className={sightNumber} aria-hidden="true">
                          {String(index + 1).padStart(2, '0')}
                        </span>
                        <span className={sightText}>{line}</span>
                      </Reveal>
                    ))}
                  </ol>

                  {moreSights.length > 0 && (
                    <details className="group/more">
                      <summary className="flex min-h-12 cursor-pointer list-none items-center gap-1.5 text-[0.95rem] font-semibold text-teal [&::-webkit-details-marker]:hidden">
                        {t('detail.sights.more', { count: moreSights.length })}
                        <ArrowDown className="size-4 transition-transform duration-300 group-open/more:rotate-180" strokeWidth={1.75} aria-hidden="true" />
                      </summary>
                      <ol start={SIGHTS_SHOWN + 1} className="border-t border-ink/10">
                        {moreSights.map((line, index) => (
                          <li key={line} className={sightRow}>
                            <span className={sightNumber} aria-hidden="true">
                              {String(SIGHTS_SHOWN + index + 1).padStart(2, '0')}
                            </span>
                            <span className={sightText}>{line}</span>
                          </li>
                        ))}
                      </ol>
                    </details>
                  )}
                </>
              ) : (
                <>
                  <SectionHeading id="sights-heading" title={t('detail.when.title')} note={t('detail.when.note')} />
                  <p className="mt-4 max-w-[60ch] text-base leading-[1.7] text-ink/80 md:mt-6 md:text-[1.0625rem]">{place.bestTimeToVisit}</p>
                </>
              )}
            </div>
          </div>
        </Section>
      )}

      {/* Photographs on the one night band: a rail when there are several, one wide frame for a single picture. */}
      {gallery.length > 0 && (
        <Section tone="night" space="md" id="photos" labelledBy="gallery-heading" className="scroll-mt-16">
          <SectionHeading id="gallery-heading" title={t('detail.gallery.title')} note={t('detail.gallery.note')} />

          {gallery.length === 1 ? (
            <figure className="mt-5 md:mt-9">
              <RevealImage className="aspect-[4/3] rounded-[20px] sm:rounded-card md:aspect-[21/9]">
                <Photo src={gallery[0].url} alt={gallery[0].alt ?? ''} fill quality={60} sizes="(min-width: 1280px) 1200px, 92vw" />
              </RevealImage>
              {gallery[0].alt && <figcaption className="mt-3 text-[0.875rem] text-mist">{gallery[0].alt}</figcaption>}
            </figure>
          ) : (
            <div className="mt-5 md:mt-9">
              <Rail
                label={t('detail.gallery.label', { name })}
                prevLabel={c('carousel.previous')}
                nextLabel={c('carousel.next')}
                itemClassName="w-[84%] sm:w-[58%] lg:w-[44%]"
                gapClassName="gap-3.5 lg:gap-6"
                progress
                bleed
              >
                {gallery.map((image, index) => (
                  <figure key={image.url}>
                    <div className="group relative aspect-[4/3] overflow-hidden rounded-[20px] bg-deep sm:rounded-card">
                      <div className="absolute inset-0 transition-transform duration-[1100ms] ease-out-soft group-hover:scale-[1.04]">
                        <Photo src={image.url} alt={image.alt ?? ''} fill quality={60} sizes="(min-width: 1024px) 44vw, (min-width: 640px) 58vw, 84vw" />
                      </div>
                    </div>
                    <figcaption className="mt-3 flex items-baseline gap-3 text-[0.875rem] leading-snug text-mist">
                      <span className="font-display text-base text-sun" aria-hidden="true">
                        {String(index + 1).padStart(2, '0')}
                      </span>
                      {image.alt}
                    </figcaption>
                  </figure>
                ))}
              </Rail>
            </div>
          )}
        </Section>
      )}

      {/* A window on the landscape before the trips. */}
      <Section tone="window">{t('detail.window', { name })}</Section>

      {/* Published tours that pass through here. */}
      <Section id="tours" labelledBy="tours-heading" className="scroll-mt-16">
        <SectionHeading
          id="tours-heading"
          title={
            <>
              <span className="md:hidden">{t('detail.seeTours')}</span>
              <span className="max-md:hidden">{t('detail.tours.title', { name })}</span>
            </>
          }
          action={place.packages.length > 0 ? { href: tourHref({ destination: place.slug }), label: nav('tours') } : undefined}
        />

        {place.packages.length > 0 ? (
          <div className="mt-5 md:mt-10">
            <Rail
              label={t('detail.tours.label', { name })}
              prevLabel={c('carousel.previous')}
              nextLabel={c('carousel.next')}
              tone="paper"
              gapClassName="gap-3.5 lg:gap-6"
              progress
              bleed
            >
              {place.packages.map((pkg) => (
                <PackageCard
                  key={pkg.id}
                  package={pkg}
                  durationLabel={formatDuration(pkg.durationDays, pkg.durationNights, locale)}
                  typeLabel={m(SERVICE_LINE_KEYS[pkg.serviceLine])}
                  difficultyLabel={pkg.difficulty ? m(DIFFICULTY_KEYS[pkg.difficulty]) : undefined}
                  fromLabel={m('from')}
                  quoteLabel={m('requestQuote')}
                  locale={locale}
                />
              ))}
            </Rail>
          </div>
        ) : (
          <Reveal className="relative mt-5 overflow-hidden rounded-[20px] border border-ink/8 bg-sand/60 sm:rounded-card md:mt-10">
            <div className="contour-lines pointer-events-none absolute inset-0 opacity-70" aria-hidden="true" />
            <div className="relative grid gap-5 p-5 md:grid-cols-12 md:items-end md:p-10">
              <div className="md:col-span-8">
                <p className="font-display text-[clamp(1.4rem,2.6vw,2.1rem)] leading-[1.15] text-ink">{t('detail.tours.emptyTitle', { name })}</p>
                <p className="mt-3 max-w-[56ch] text-base leading-relaxed text-ink/75 md:text-[1.0625rem]">{t('detail.tours.emptyBody', { name })}</p>
              </div>
              <div className="md:col-span-4 md:justify-self-end">
                <ButtonLink href={planHref} fullOnPhone>
                  {nav('plan')}
                  <ArrowRight className="size-4" strokeWidth={1.75} aria-hidden="true" />
                </ButtonLink>
              </div>
            </div>
          </Reveal>
        )}
      </Section>

      {/* The nearest places as one tidy list: small rows on phones, wide rows with the summary and distance from iPad up. */}
      {nearby.length > 0 && (
        <Section tone="sheet-sand" space="md" id="nearby" labelledBy="nearby-heading" className="scroll-mt-16">
          <div className="grid grid-cols-1 gap-x-12 gap-y-4 md:gap-y-7 lg:grid-cols-12 lg:items-start">
            <div className="lg:sticky lg:top-24 lg:col-span-4">
              <SectionHeading id="nearby-heading" title={t('detail.nearby.title')} action={{ href: '/destinations', label: t('detail.nearby.all') }} />
              <p className="mt-3 max-w-[44ch] text-[0.9rem] leading-relaxed text-ink/65 max-md:hidden lg:mt-5">{t('detail.nearby.intro', { name })}</p>
            </div>

            <ul className="divide-y divide-ink/8 overflow-hidden rounded-[20px] border border-ink/8 bg-paper shadow-card sm:rounded-card lg:col-span-8">
              {nearby.map(({ place: other, km }, index) => {
                const distance = km !== null ? t('detail.nearby.distance', { km: kmFormat.format(km) }) : null;
                return (
                  <Reveal as="li" key={other.slug} delay={index * 80}>
                    <Link
                      href={`/destinations/${other.slug}`}
                      className="group flex items-center gap-3.5 p-3 transition-colors hover:bg-sand/45 active:bg-sand/60 md:gap-6 md:p-4"
                    >
                      <span className="relative size-[4.5rem] shrink-0 overflow-hidden rounded-[14px] bg-sand md:h-[7.5rem] md:w-44 md:rounded-[16px] lg:w-48">
                        {other.heroImageUrl && (
                          <span className="absolute inset-0 transition-transform duration-[900ms] ease-out-soft group-hover:scale-[1.05]">
                            <Photo src={other.heroImageUrl} alt="" fill quality={60} sizes="(min-width: 768px) 192px, 72px" />
                          </span>
                        )}
                      </span>
                      <span className="min-w-0 grow">
                        <span className="block truncate font-display text-[1.2rem] leading-tight text-ink md:text-[1.55rem]">{other.name}</span>
                        <span className="mt-1 block truncate text-[0.85rem] text-ink/65 md:hidden">{distance ?? other.region}</span>
                        {other.summary && (
                          <span className="mt-1.5 hidden max-w-[48ch] text-[0.95rem] leading-snug text-ink/70 md:line-clamp-2">{other.summary}</span>
                        )}
                        {distance && (
                          <span className="mt-2.5 hidden items-center gap-1.5 text-[0.85rem] font-medium tabular-nums text-teal md:flex">
                            <MapPin className="size-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                            {distance}
                          </span>
                        )}
                      </span>
                      <ChevronRight
                        className="size-4 shrink-0 text-ink/40 transition-transform duration-500 ease-out-soft group-hover:translate-x-1 group-hover:text-teal md:mr-2 md:size-5"
                        strokeWidth={1.75}
                        aria-hidden="true"
                      />
                    </Link>
                  </Reveal>
                );
              })}
            </ul>
          </div>
        </Section>
      )}

      {/* The guides are extra reading: they stay off the phone page so it ends on the tours, the neighbours and the call to plan. */}
      <div className="max-md:hidden">
        <BeforeYouGo locale={locale} />
      </div>

      <div id="destination-close">
        <QuoteBand />
      </div>

      <StickyPlanBar
        afterId="destination-hero"
        untilId="destination-close"
        label={t('detail.sticky.label')}
        title={name}
        action={t('detail.sticky.action')}
        href={planHref}
      />
    </>
  );
}
