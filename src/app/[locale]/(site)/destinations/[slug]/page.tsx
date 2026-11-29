// One destination, set straight on the live world: a compact header with one photo and the facts, what the place
// is like beside a small locator map and the season note, what to look for as a compact list, a small rail of
// photographs, the published tours that visit it, and the nearest places. Phones get a slim action bar at the bottom.
// Data: getDestinationBySlug() and listDestinations() from src/lib/catalog.ts. Text: messages/<locale>/destinations.json (detail.*).

import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { routing } from '@/i18n/routing';
import { ArrowDown, ArrowRight, ChevronDown, ChevronRight, MapPin } from 'lucide-react';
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
import { Breadcrumbs } from '@/components/site/Breadcrumbs';
import { ButtonLink } from '@/components/site/ButtonLink';
import { QuoteBand } from '@/components/site/QuoteBand';
import { BeforeYouGo } from '@/components/editorial/BeforeYouGo';
import { tourHref } from '@/components/tours/query';
import { LocatorMap } from '@/components/destinations/LocatorMap';
import { ReadMore } from '@/components/destinations/ReadMore';
import { StickyPlanBar } from '@/components/destinations/StickyPlanBar';
import { formatCoordinates, nearestPlaces, splitLead } from '@/components/destinations/geo';
import { CHIP, H2, LABEL, MORE, PRIMARY, QUIET, TwoTone } from '@/components/destinations/world';
import { NudgeArrow } from '@/components/site/NudgeArrow';

type Props = { params: Promise<{ locale: string; slug: string }> };

/** How many sights are listed before the rest fold away. */
const SIGHTS_SHOWN = 9;

const SIGHT_GRID = 'grid gap-x-8 sm:grid-cols-2 xl:grid-cols-3';
const SIGHT_ROW = 'flex items-baseline gap-3 py-2 text-[0.9063rem] leading-snug text-sand';
const SIGHT_NUMBER = 'w-5 shrink-0 text-[0.75rem] font-semibold tabular-nums text-sun';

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

  const gallery = place.images;
  const sights = place.attractions.filter((line) => line.trim().length > 0);
  const firstSights = sights.slice(0, SIGHTS_SHOWN);
  const moreSights = sights.slice(SIGHTS_SHOWN);

  const nearby = nearestPlaces(place, all, 3);
  // Five tours sit in one row of five on a wide screen, so no card is left alone on a second row.
  const tourCols = place.packages.length === 5 ? 'xl:grid-cols-5' : 'xl:grid-cols-4 2xl:grid-cols-5';

  // The facts under the title: only the ones this place really has.
  const facts = [
    ...(coordinates ? [{ label: t('detail.position'), value: coordinates }] : []),
    ...(place.packageCount > 0 ? [{ label: t('detail.visitedBy'), value: m('tripCount', { count: place.packageCount }) }] : []),
  ];

  // The chips that jump down the page: only the sections this place really has.
  const jumps = [
    { id: 'about', label: t('detail.nav.about') },
    ...(sights.length > 0 ? [{ id: 'sights', label: t('detail.nav.sights') }] : []),
    ...(gallery.length > 0 ? [{ id: 'photos', label: t('detail.nav.photos') }] : []),
    { id: 'tours', label: t('detail.nav.tours') },
    ...(nearby.length > 0 ? [{ id: 'nearby', label: t('detail.nav.nearby') }] : []),
  ];

  // One photograph of the gallery, with its caption on the lower shade.
  const frame = (image: { url: string; alt: string | null }) => (
    <figure className="group relative isolate aspect-[4/3] overflow-hidden rounded-[14px] ring-1 ring-white/10 md:aspect-[3/2]">
      <Photo
        src={image.url}
        alt={image.alt ?? ''}
        fill
        quality={60}
        sizes="(min-width: 768px) 30vw, 15.5rem"
        className="-z-10 object-cover transition-transform duration-700 group-hover:scale-[1.04]"
      />
      {image.alt && (
        <figcaption className="absolute inset-x-0 bottom-0 line-clamp-2 bg-gradient-to-t from-night/90 via-night/55 to-transparent px-3.5 pb-3 pt-9 text-[0.8125rem] leading-snug text-paper/90">
          {image.alt}
        </figcaption>
      )}
    </figure>
  );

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

      <div id="destination-hero">
        <PageHero
          imageUrl={place.heroImageUrl}
          imageAlt={place.heroImageAlt}
          eyebrow={place.region ?? nav('destinations')}
          title={name}
          intro={place.summary ?? undefined}
          breadcrumb={
            <Breadcrumbs items={[{ label: m('breadcrumbHome'), href: '/' }, { label: nav('destinations'), href: '/destinations' }, { label: name }]} />
          }
          actions={
            <>
              <a href="#tours" className={`${PRIMARY} group`}>
                {t('detail.seeTours')}
                <ArrowDown className="size-4 transition-transform group-hover:translate-y-0.5" aria-hidden />
              </a>
              <Link href={planHref} className={QUIET}>
                {nav('plan')}
                <NudgeArrow className="text-sun" />
              </Link>
            </>
          }
        >
          {facts.length > 0 && (
            <dl className="glass inline-flex max-w-full flex-wrap !rounded-[10px]">
              {facts.map((fact, index) => (
                <div key={fact.label} className={`px-3.5 py-2.5 ${index > 0 ? 'border-l border-white/10' : ''}`}>
                  <dt className="text-xs text-mist">{fact.label}</dt>
                  <dd className="mt-0.5 text-[0.875rem] font-semibold tabular-nums text-paper">{fact.value}</dd>
                </div>
              ))}
            </dl>
          )}
        </PageHero>
      </div>

      <div className="space-y-11 pb-2 sm:space-y-14">
        {/* The place in words, with the locator and the season note beside it. */}
        <section id="about" aria-labelledby="about-heading" className="column scroll-mt-20">
          <nav aria-label={t('detail.nav.label')} className="rail-track -mx-5 mb-6 overflow-x-auto px-5 sm:mx-0 sm:px-0 md:mb-8">
            <ul className="flex w-max gap-2 py-1.5">
              {jumps.map((jump) => (
                <li key={jump.id}>
                  <a href={`#${jump.id}`} className={CHIP}>
                    {jump.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <div className="grid gap-x-10 gap-y-6 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)] xl:gap-x-14">
            <div className="min-w-0">
              <h2 id="about-heading" className={H2}>
                <TwoTone text={t('detail.about.title')} />
              </h2>

              {hasStory ? (
                <>
                  {lead && (
                    <p className="mt-4 max-w-[58ch] border-l-2 border-sun pl-4 font-display text-[1.1875rem] leading-[1.38] text-paper on-world sm:text-[1.3125rem]">
                      {lead}
                    </p>
                  )}
                  {paragraphs.length > 0 && (
                    <ReadMore moreLabel={t('detail.about.more')} lessLabel={t('detail.about.less')} className="mt-4">
                      <div className="max-w-[70ch] space-y-3.5 text-[0.9688rem] leading-[1.72] text-sand on-world">
                        {paragraphs.map((paragraph, index) => (
                          <p key={index}>{paragraph}</p>
                        ))}
                      </div>
                    </ReadMore>
                  )}
                </>
              ) : (
                <p className="mt-4 max-w-[62ch] text-[0.9688rem] leading-[1.72] text-sand on-world">{place.summary ?? t('detail.about.empty', { name })}</p>
              )}
            </div>

            <aside aria-labelledby="locator-heading" className="grid min-w-0 gap-3 self-start sm:grid-cols-2 lg:grid-cols-1">
              <div className="glass flex items-center gap-4 p-3">
                <div className="w-[7.25rem] shrink-0 overflow-hidden rounded-[10px] bg-night/45 p-1.5 sm:w-32 xl:w-36">
                  <LocatorMap current={place} others={all} label={t('detail.locator.label', { name })} />
                </div>
                <div className="min-w-0">
                  <p className={LABEL}>{t('detail.locator.eyebrow')}</p>
                  <h3 id="locator-heading" className="mt-1 font-display text-[1.125rem] leading-tight text-paper">
                    {name}
                  </h3>
                  {(place.region || coordinates) && (
                    <p className="mt-1 text-[0.8125rem] leading-snug text-mist">
                      {place.region && <span className="block truncate">{place.region}</span>}
                      {coordinates && <span className="block tabular-nums">{coordinates}</span>}
                    </p>
                  )}
                  <Link href="/destinations#map" className="group mt-0.5 inline-flex min-h-11 items-center gap-1.5 text-[0.8438rem] font-semibold text-paper hover:text-sun">
                    {t('detail.locator.all')}
                    <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
                  </Link>
                </div>
              </div>

              {place.bestTimeToVisit && (
                <div className="glass p-4">
                  <h3 className={LABEL}>{t('detail.when.title')}</h3>
                  <p className="mt-1.5 text-[0.875rem] leading-relaxed text-sand">{place.bestTimeToVisit}</p>
                </div>
              )}
            </aside>
          </div>
        </section>

        {/* What to look for, as one compact list that fills the width. */}
        {sights.length > 0 && (
          <section id="sights" aria-labelledby="sights-heading" className="column scroll-mt-20">
            <h2 id="sights-heading" className={H2}>
              <TwoTone text={t('detail.sights.title')} />
            </h2>
            <div className="glass mt-4 px-4 py-2.5 sm:px-5 sm:py-3">
              <ol className={SIGHT_GRID}>
                {firstSights.map((line, index) => (
                  <li key={line} className={SIGHT_ROW}>
                    <span className={SIGHT_NUMBER} aria-hidden="true">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    {line}
                  </li>
                ))}
              </ol>

              {moreSights.length > 0 && (
                <details className="group/more mt-1.5 border-t border-white/10">
                  <summary className="flex min-h-11 cursor-pointer list-none items-center gap-1.5 text-[0.875rem] font-semibold text-sun [&::-webkit-details-marker]:hidden">
                    {t('detail.sights.more', { count: moreSights.length })}
                    <ChevronDown className="size-4 transition-transform duration-300 group-open/more:rotate-180" aria-hidden />
                  </summary>
                  <ol start={SIGHTS_SHOWN + 1} className={SIGHT_GRID}>
                    {moreSights.map((line, index) => (
                      <li key={line} className={SIGHT_ROW}>
                        <span className={SIGHT_NUMBER} aria-hidden="true">
                          {String(SIGHTS_SHOWN + index + 1).padStart(2, '0')}
                        </span>
                        {line}
                      </li>
                    ))}
                  </ol>
                </details>
              )}
            </div>
          </section>
        )}

        {/* A small rail of photographs. */}
        {gallery.length > 0 && (
          <section id="photos" aria-labelledby="gallery-heading" className="column scroll-mt-20">
            <h2 id="gallery-heading" className={H2}>
              <TwoTone text={t('detail.gallery.title')} />
            </h2>
            {gallery.length <= 4 ? (
              // A few photographs: a swipe row on phones, side by side from tablets up so the width is used.
              <ul
                aria-label={t('detail.gallery.label', { name })}
                className={`rail-track -mx-5 mt-4 flex snap-x snap-mandatory scroll-px-5 gap-2.5 overflow-x-auto px-5 sm:gap-3 md:mx-0 md:grid md:overflow-visible md:px-0 ${gallery.length === 4 ? 'md:grid-cols-4' : 'md:grid-cols-3'}`}
              >
                {gallery.map((image) => (
                  <li key={image.url} className="w-[15.5rem] shrink-0 snap-start md:w-auto">
                    {frame(image)}
                  </li>
                ))}
              </ul>
            ) : (
              <div className="mt-4">
                <Rail
                  label={t('detail.gallery.label', { name })}
                  prevLabel={c('carousel.previous')}
                  nextLabel={c('carousel.next')}
                  tone="night"
                  itemClassName="w-[15.5rem] sm:w-[18.5rem] xl:w-[21rem]"
                  gapClassName="gap-2.5 sm:gap-3"
                >
                  {gallery.map((image) => (
                    <div key={image.url}>{frame(image)}</div>
                  ))}
                </Rail>
              </div>
            )}
          </section>
        )}

        {/* Published tours that pass through here: a swipe row on phones, a grid from tablets up. */}
        <section id="tours" aria-labelledby="tours-heading" className="column scroll-mt-20">
          <div className="flex items-end justify-between gap-4">
            <h2 id="tours-heading" className={H2}>
              <span className="md:hidden">
                <TwoTone text={t('detail.seeTours')} />
              </span>
              <span className="max-md:hidden">
                <TwoTone text={t('detail.tours.title', { name })} accent={name} />
              </span>
            </h2>
            {place.packages.length > 0 && (
              <Link href={tourHref({ destination: place.slug })} className={MORE}>
                {nav('tours')}
                <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
              </Link>
            )}
          </div>

          {place.packages.length > 0 ? (
            <ul
              aria-label={t('detail.tours.label', { name })}
              className={`rail-track -mx-5 mt-4 flex snap-x snap-mandatory scroll-px-5 gap-2.5 overflow-x-auto px-5 sm:gap-3 md:mx-0 md:grid md:grid-cols-3 md:overflow-visible md:px-0 ${tourCols}`}
            >
              {place.packages.map((pkg) => (
                <li key={pkg.id} className="w-[14rem] shrink-0 snap-start md:w-auto">
                  <PackageCard
                    package={pkg}
                    durationLabel={formatDuration(pkg.durationDays, pkg.durationNights, locale)}
                    typeLabel={m(SERVICE_LINE_KEYS[pkg.serviceLine])}
                    difficultyLabel={pkg.difficulty ? m(DIFFICULTY_KEYS[pkg.difficulty]) : undefined}
                    fromLabel={m('from')}
                    quoteLabel={m('requestQuote')}
                    locale={locale}
                    sizes="(min-width: 1280px) 22vw, (min-width: 768px) 30vw, 14rem"
                  />
                </li>
              ))}
            </ul>
          ) : (
            <div className="glass mt-4 grid gap-4 p-4 sm:p-5 md:grid-cols-[minmax(0,1fr)_auto] md:items-center md:gap-8">
              <div>
                <p className="font-display text-[1.25rem] leading-tight text-paper">{t('detail.tours.emptyTitle', { name })}</p>
                <p className="mt-1.5 max-w-[64ch] text-[0.9063rem] leading-relaxed text-sand/90">{t('detail.tours.emptyBody', { name })}</p>
              </div>
              <ButtonLink href={planHref} fullOnPhone>
                {nav('plan')}
                <NudgeArrow />
              </ButtonLink>
            </div>
          )}
        </section>

        {/* The nearest places, three small rows side by side. */}
        {nearby.length > 0 && (
          <section id="nearby" aria-labelledby="nearby-heading" className="column scroll-mt-20">
            <div className="flex items-end justify-between gap-4">
              <h2 id="nearby-heading" className={H2}>
                <TwoTone text={t('detail.nearby.title')} />
              </h2>
              <Link href="/destinations" className={MORE}>
                {t('detail.nearby.all')}
                <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
              </Link>
            </div>
            <p className="mt-1.5 max-w-xl text-[0.875rem] leading-relaxed text-paper/80 on-world max-md:hidden">{t('detail.nearby.intro', { name })}</p>

            <ul aria-label={t('detail.nearby.label', { name })} className="mt-4 grid gap-2.5 sm:gap-3 md:grid-cols-3">
              {nearby.map(({ place: other, km }, index) => {
                const distance = km !== null ? t('detail.nearby.distance', { km: kmFormat.format(km) }) : null;
                return (
                  <Reveal as="li" key={other.slug} delay={index * 70}>
                    <Link href={`/destinations/${other.slug}`} className="glass group flex h-full items-center gap-3.5 p-2.5 transition-colors hover:border-white/25">
                      <span className="relative size-[4.5rem] shrink-0 overflow-hidden rounded-[10px] bg-forest xl:size-20">
                        {other.heroImageUrl && (
                          <Photo src={other.heroImageUrl} alt="" fill quality={60} sizes="80px" className="object-cover transition-transform duration-700 group-hover:scale-[1.06]" />
                        )}
                      </span>
                      <span className="min-w-0 grow">
                        <span className="block font-display text-[1.0625rem] leading-tight text-paper">{other.name}</span>
                        {distance ? (
                          <span className="mt-1 flex items-center gap-1.5 text-xs font-medium tabular-nums text-sun">
                            <MapPin className="size-3.5 shrink-0" aria-hidden />
                            {distance}
                          </span>
                        ) : (
                          other.region && <span className="mt-1 block truncate text-xs text-mist">{other.region}</span>
                        )}
                      </span>
                      <ChevronRight className="mr-1 size-4 shrink-0 text-mist transition-transform group-hover:translate-x-0.5 group-hover:text-paper" aria-hidden />
                    </Link>
                  </Reveal>
                );
              })}
            </ul>
          </section>
        )}
      </div>

      {/* The guides are extra reading: they stay off the phone page so it ends on the tours, the neighbours and the call to plan. */}
      <div className="max-md:hidden">
        <BeforeYouGo locale={locale} />
      </div>

      <div id="destination-close">
        <QuoteBand title={t('detail.window', { name })} />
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
