// One destination: hero, what the place is like, what to look for and when to go, photos, where it is,
// the published tours that visit it, and the places nearest to it.
// Data: getDestinationBySlug() and listDestinations() from src/lib/catalog.ts. Text: messages/<locale>/destinations.json (detail.*).

import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { routing } from '@/i18n/routing';
import { ArrowDown, ArrowRight } from 'lucide-react';
import { getDestinationBySlug, listDestinations } from '@/lib/catalog';
import { DIFFICULTY_KEYS, SERVICE_LINE_KEYS, formatDuration } from '@/lib/format';
import { absoluteUrl, assetUrl, breadcrumbLd, buildMetadata, type JsonLdData } from '@/lib/seo';
import { Link } from '@/i18n/navigation';
import { JsonLd } from '@/components/seo/JsonLd';
import { DestinationCard } from '@/components/catalog/DestinationCard';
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
import { SectionHeading } from '@/components/site/SectionHeading';
import { buttonClass } from '@/components/ui/Button';
import { LocatorMap } from '@/components/destinations/LocatorMap';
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
          size="tall"
          imageUrl={place.heroImageUrl}
          imageAlt={place.heroImageAlt}
          eyebrow={place.region ?? nav('destinations')}
          title={name}
          intro={place.summary ?? undefined}
          breadcrumb={
            <Breadcrumbs
              items={[{ label: m('breadcrumbHome'), href: '/' }, { label: nav('destinations'), href: '/destinations' }, { label: name }]}
            />
          }
          actions={
            <>
              <a href="#tours" className={buttonClass('primary', 'md', 'group')}>
                {t('detail.seeTours')}
                <ArrowDown className="size-4 transition-transform duration-500 ease-out-soft group-hover:translate-y-0.5" strokeWidth={1.75} aria-hidden="true" />
              </a>
              <ButtonLink href={planHref} variant="secondary">
                {nav('plan')}
              </ButtonLink>
            </>
          }
        >
          {(coordinates || place.packageCount > 0) && (
            <dl className="flex flex-wrap gap-x-8 gap-y-3 border-t border-paper/20 pt-4 text-[0.9rem]">
              {coordinates && (
                <div>
                  <dt className="text-mist">{t('detail.position')}</dt>
                  <dd className="mt-0.5 tabular-nums text-paper">{coordinates}</dd>
                </div>
              )}
              {place.packageCount > 0 && (
                <div>
                  <dt className="text-mist">{t('detail.visitedBy')}</dt>
                  <dd className="mt-0.5 text-paper">{m('tripCount', { count: place.packageCount })}</dd>
                </div>
              )}
            </dl>
          )}
        </PageHero>
      </div>

      {/* The place in words, with the locator pinned beside it. */}
      <Section tone="paper" labelledBy="about-heading">
        <div className="grid gap-x-12 gap-y-12 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <p className="eyebrow !text-teal">{t('detail.about.eyebrow')}</p>
            <h2 id="about-heading" className="mt-4 text-[clamp(2rem,4.5vw,3.5rem)] leading-[1.04] text-ink">
              {t('detail.about.title', { name })}
            </h2>

            {hasStory ? (
              <>
                {lead && (
                  <Reveal as="p" className="mt-9 border-l-2 border-teal pl-5 font-display text-[clamp(1.4rem,2.5vw,2rem)] leading-[1.22] text-ink lg:pl-7">
                    {lead}
                  </Reveal>
                )}
                <div className="mt-8 max-w-[64ch] space-y-5 text-[1.0625rem] leading-[1.75] text-ink/80">
                  {paragraphs.map((paragraph, index) => (
                    <Reveal as="p" key={index} delay={index * 60}>
                      {paragraph}
                    </Reveal>
                  ))}
                </div>
              </>
            ) : (
              <p className="mt-8 max-w-[60ch] text-[1.0625rem] leading-[1.75] text-ink/80">{place.summary ?? t('detail.about.empty', { name })}</p>
            )}
          </div>

          <aside aria-labelledby="locator-heading" className="lg:col-span-5 lg:col-start-8 xl:col-span-4 xl:col-start-9">
            <Reveal className="overflow-hidden rounded-[14px] bg-night text-sand lg:sticky lg:top-28">
              <div className="relative">
                <div className="contour-lines-light pointer-events-none absolute inset-0 opacity-50" aria-hidden="true" />
                <LocatorMap current={place} others={all} label={t('detail.locator.label', { name })} className="mx-auto max-w-[22rem] lg:max-w-none" />
              </div>
              <div className="border-t p-5 hairline">
                <p className="eyebrow">{t('detail.locator.eyebrow')}</p>
                <h3 id="locator-heading" className="mt-2 text-[1.5rem] leading-tight text-paper">
                  {name}
                </h3>
                <p className="mt-1 text-[0.9rem] text-mist">
                  {[place.region, coordinates].filter(Boolean).join(' · ')}
                </p>
                <Link
                  href="/destinations"
                  className="group mt-3 inline-flex min-h-11 items-center gap-2 font-semibold text-sun"
                >
                  {t('detail.locator.all')}
                  <ArrowRight className="size-4 transition-transform duration-500 ease-out-soft group-hover:translate-x-1" strokeWidth={1.75} aria-hidden="true" />
                </Link>
              </div>
            </Reveal>
          </aside>
        </div>
      </Section>

      {/* What to look for, beside a tall photograph with the season note laid over its corner. */}
      {hasSights && (
        <Section tone="deep" labelledBy="sights-heading">
          <div className="grid gap-x-12 gap-y-10 lg:grid-cols-12 lg:items-start">
            <div className="relative lg:col-span-5">
              {sidePhoto ? (
                <RevealImage from="left" className="aspect-[4/5] rounded-[14px] sm:aspect-[16/10] lg:aspect-[4/5]">
                  <Photo src={sidePhoto.url} alt={sidePhoto.alt ?? ''} fill quality={60} sizes="(min-width: 1024px) 40vw, 92vw" />
                </RevealImage>
              ) : (
                <div className="contour-lines-light aspect-[16/10] rounded-[14px] bg-forest lg:aspect-[4/5]" aria-hidden="true" />
              )}

              {place.bestTimeToVisit && (
                <Reveal
                  delay={200}
                  className="relative z-10 -mt-14 ml-5 rounded-[14px] bg-sand p-5 text-ink sm:ml-auto sm:max-w-md lg:-mr-16 lg:-mt-28 lg:ml-12 lg:max-w-none lg:p-7"
                >
                  <div className="flex items-baseline justify-between gap-4">
                    <h3 className="eyebrow font-sans !text-teal">{t('detail.when.title')}</h3>
                    <span className="-rotate-2 font-script text-[1.35rem] leading-none text-teal" aria-hidden="true">
                      {t('detail.when.note')}
                    </span>
                  </div>
                  <p className="mt-3 text-[0.975rem] leading-relaxed text-ink/85">{place.bestTimeToVisit}</p>
                </Reveal>
              )}
            </div>

            <div className="lg:col-span-6 lg:col-start-7 lg:pt-4">
              <SectionHeading id="sights-heading" eyebrow={t('detail.sights.eyebrow')} title={t('detail.sights.title')} />

              {sights.length > 0 && (
                <>
                  <ol className="mt-8 border-t hairline">
                    {firstSights.map((line, index) => (
                      <Reveal
                        as="li"
                        key={line}
                        delay={index * 70}
                        className="group flex items-baseline gap-5 border-b py-4 transition-colors duration-500 hairline hover:border-sun/60 lg:py-5"
                      >
                        <span className="w-8 shrink-0 font-display text-[1.35rem] leading-none text-sun" aria-hidden="true">
                          {String(index + 1).padStart(2, '0')}
                        </span>
                        <span className="text-[1.0625rem] leading-snug text-paper transition-transform duration-500 ease-out-soft group-hover:translate-x-1 lg:text-[1.2rem]">
                          {line}
                        </span>
                      </Reveal>
                    ))}
                  </ol>

                  {moreSights.length > 0 && (
                    <details className="group/more">
                      <summary className="flex min-h-12 cursor-pointer list-none items-center gap-2 font-semibold text-sun [&::-webkit-details-marker]:hidden">
                        {t('detail.sights.more', { count: moreSights.length })}
                        <ArrowDown className="size-4 transition-transform duration-300 group-open/more:rotate-180" strokeWidth={1.75} aria-hidden="true" />
                      </summary>
                      <ol start={SIGHTS_SHOWN + 1} className="border-t hairline">
                        {moreSights.map((line, index) => (
                          <li key={line} className="flex items-baseline gap-5 border-b py-4 hairline lg:py-5">
                            <span className="w-8 shrink-0 font-display text-[1.35rem] leading-none text-sun" aria-hidden="true">
                              {String(SIGHTS_SHOWN + index + 1).padStart(2, '0')}
                            </span>
                            <span className="text-[1.0625rem] leading-snug text-paper lg:text-[1.2rem]">{line}</span>
                          </li>
                        ))}
                      </ol>
                    </details>
                  )}
                </>
              )}
            </div>
          </div>
        </Section>
      )}

      {/* Photographs: a rail when there are several, one wide frame when there is a single picture, nothing when there are none. */}
      {gallery.length > 0 && (
        <Section tone="night" space="md" labelledBy="gallery-heading">
          <SectionHeading id="gallery-heading" eyebrow={t('detail.gallery.eyebrow')} title={t('detail.gallery.title')} note={t('detail.gallery.note')} />

          {gallery.length === 1 ? (
            <figure className="mt-9">
              <RevealImage className="aspect-[4/3] rounded-[14px] md:aspect-[21/9]">
                <Photo src={gallery[0].url} alt={gallery[0].alt ?? ''} fill quality={60} sizes="(min-width: 1280px) 1200px, 92vw" />
              </RevealImage>
              {gallery[0].alt && <figcaption className="mt-3 text-[0.875rem] text-mist">{gallery[0].alt}</figcaption>}
            </figure>
          ) : (
            <div className="mt-9">
              <Rail
                label={t('detail.gallery.label', { name })}
                prevLabel={c('carousel.previous')}
                nextLabel={c('carousel.next')}
                itemClassName="w-[84%] sm:w-[58%] lg:w-[44%]"
                progress
                bleed
              >
                {gallery.map((image, index) => (
                  <figure key={image.url}>
                    <div className="group relative aspect-[4/3] overflow-hidden rounded-[14px] bg-deep">
                      <div className="absolute inset-0 transition-transform duration-[1100ms] ease-out-soft group-hover:scale-[1.04]">
                        <Photo src={image.url} alt={image.alt ?? ''} fill quality={60} sizes="(min-width: 1024px) 44vw, (min-width: 640px) 58vw, 84vw" />
                      </div>
                    </div>
                    <figcaption className="mt-3 flex items-baseline gap-4 text-[0.875rem] text-mist">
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

      {/* Published tours that pass through here. */}
      <Section tone="sand" id="tours" labelledBy="tours-heading" className="scroll-mt-20">
        <SectionHeading
          id="tours-heading"
          tone="paper"
          align="split"
          eyebrow={t('detail.tours.eyebrow')}
          title={t('detail.tours.title', { name })}
          intro={place.packages.length > 0 ? t('detail.tours.intro') : undefined}
          action={place.packages.length > 0 ? { href: tourHref({ destination: place.slug }), label: nav('tours') } : undefined}
        />

        {place.packages.length > 0 ? (
          <div className="mt-10">
            <Rail
              label={t('detail.tours.label', { name })}
              prevLabel={c('carousel.previous')}
              nextLabel={c('carousel.next')}
              tone="paper"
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
          <Reveal className="relative mt-10 overflow-hidden rounded-[14px] border border-ink/15 bg-paper">
            <div className="contour-lines pointer-events-none absolute inset-0 opacity-70" aria-hidden="true" />
            <div className="relative grid gap-6 p-6 md:grid-cols-12 md:items-end md:p-10">
              <div className="md:col-span-8">
                <p className="font-display text-[clamp(1.5rem,2.6vw,2.1rem)] leading-[1.15] text-ink">{t('detail.tours.emptyTitle', { name })}</p>
                <p className="mt-3 max-w-[56ch] text-[1.0625rem] leading-relaxed text-ink/75">{t('detail.tours.emptyBody', { name })}</p>
              </div>
              <div className="md:col-span-4 md:justify-self-end">
                <ButtonLink href={planHref} tone="paper">
                  {nav('plan')}
                  <ArrowRight className="size-4" strokeWidth={1.75} aria-hidden="true" />
                </ButtonLink>
              </div>
            </div>
          </Reveal>
        )}
      </Section>

      {nearby.length > 0 && (
        <Section tone="night" labelledBy="nearby-heading">
          <SectionHeading
            id="nearby-heading"
            align="split"
            eyebrow={t('detail.nearby.eyebrow')}
            title={t('detail.nearby.title')}
            intro={t('detail.nearby.intro', { name })}
            action={{ href: '/destinations', label: t('detail.nearby.all') }}
          />
          <div className="mt-10">
            <Rail
              label={t('detail.nearby.label', { name })}
              prevLabel={c('carousel.previous')}
              nextLabel={c('carousel.next')}
              itemClassName="w-[74%] sm:w-[44%] lg:w-[calc((100%-3rem)/3)]"
              progress
            >
              {nearby.map(({ place: other, km }) => (
                <div key={other.slug}>
                  <DestinationCard destination={other} countLabel={m('tripCount', { count: other.packageCount })} sizes="(min-width: 1024px) 30vw, (min-width: 640px) 44vw, 74vw" />
                  {km !== null && <p className="mt-3 text-[0.875rem] text-mist">{t('detail.nearby.distance', { km: kmFormat.format(km) })}</p>}
                </div>
              ))}
            </Rail>
          </div>
        </Section>
      )}

      <BeforeYouGo locale={locale} />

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
