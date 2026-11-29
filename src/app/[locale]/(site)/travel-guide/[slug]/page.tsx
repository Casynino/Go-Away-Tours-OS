import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { routing } from '@/i18n/routing';
import { ArrowRight, Clock, MapPin } from 'lucide-react';
import { Link } from '@/i18n/navigation';
import { getFeaturedPackages, getGuideBySlug, listDestinations, listGuides, listPackages, type GuideCardData, type PackageCardData } from '@/lib/catalog';
import { DIFFICULTY_KEYS, SERVICE_LINE_KEYS, formatDate, formatDuration, isoDate } from '@/lib/format';
import { absoluteUrl, articleLd, breadcrumbLd, buildMetadata } from '@/lib/seo';
import { JsonLd } from '@/components/seo/JsonLd';
import { PackageCard } from '@/components/catalog/PackageCard';
import { PageHero } from '@/components/media/PageHero';
import { Rail } from '@/components/motion/Rail';
import { Breadcrumbs } from '@/components/site/Breadcrumbs';
import { ButtonLink } from '@/components/site/ButtonLink';
import { QuoteBand } from '@/components/site/QuoteBand';
import { ROUTES } from '@/components/site/nav';
import { GuideRow } from '@/components/editorial/GuideRow';
import { ReadingProgress } from '@/components/editorial/ReadingProgress';
import { WhatsAppLink } from '@/components/editorial/WhatsAppLink';
import { readingMinutes, toBlocks } from '@/components/editorial/reading';
import { mentionedDestinations } from '@/components/editorial/related';
import { CHIP, CHIP_HIT, H2, H3, MORE } from '@/components/editorial/ui';
import { tourHref } from '@/components/tours/query';

type Props = { params: Promise<{ locale: string; slug: string }> };

const BODY_ID = 'guide-body';
// The reading measure: about 68 characters a line at the body size.
const MEASURE = 'mx-auto max-w-[35rem] lg:mx-0';

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  const guide = await getGuideBySlug(slug);
  if (!guide) return {};
  return buildMetadata({
    locale,
    path: `${ROUTES.travelGuide}/${guide.slug}`,
    title: guide.seoTitle ?? guide.title,
    description: guide.seoDescription ?? guide.excerpt ?? guide.title,
    image: guide.coverImageUrl,
    imageAlt: guide.coverImageAlt,
    type: 'article',
    publishedTime: guide.publishedAt,
    modifiedTime: guide.updatedAt,
  });
}

/** The guides either side of this one first (older, then newer), then whatever else is recent. */
function others(all: GuideCardData[], slug: string, limit: number): GuideCardData[] {
  const at = all.findIndex((g) => g.slug === slug);
  const rest = all.filter((g) => g.slug !== slug);
  if (at === -1) return rest.slice(0, limit);
  const neighbours = [all[at + 1], all[at - 1]].filter((g): g is GuideCardData => Boolean(g));
  const seen = new Set(neighbours.map((g) => g.slug));
  return [...neighbours, ...rest.filter((g) => !seen.has(g.slug))].slice(0, limit);
}

export default async function GuidePage({ params }: Props) {
  const { locale, slug } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  const guide = await getGuideBySlug(slug);
  if (!guide) notFound();

  const [t, m, c, nav, tp, td, th, recent, destinations] = await Promise.all([
    getTranslations('guides'),
    getTranslations('meta'),
    getTranslations('common'),
    getTranslations('nav'),
    getTranslations('packages.detail.related'),
    getTranslations('destinations'),
    getTranslations('home.featured'),
    listGuides({ perPage: 24 }),
    // The article must still open if the catalogue cannot be read; it then simply has no trips block.
    listDestinations().catch((error: unknown) => {
      console.error('Guide: destinations could not be loaded:', error instanceof Error ? error.name : 'unknown error');
      return [];
    }),
  ]);

  // Trips that go with this guide: the ones visiting the places it talks about, else a few featured ones.
  const places = mentionedDestinations(guide, destinations, 3);
  const perPlace = await Promise.all(places.map((place) => listPackages({ destinationSlug: place.slug, perPage: 6 })));
  const seen = new Set<string>();
  const matched: PackageCardData[] = [];
  // One from each place in turn, so a guide about two places does not show trips to only the first.
  for (let i = 0; i < 6 && matched.length < 6; i += 1) {
    for (const list of perPlace) {
      const pkg = list.items[i];
      if (pkg && !seen.has(pkg.id) && matched.length < 6) {
        seen.add(pkg.id);
        matched.push(pkg);
      }
    }
  }
  const trips = matched.length > 0 ? matched : await getFeaturedPackages(4).catch(() => []);
  const onePlace = matched.length > 0 && places.length === 1 ? places[0] : null;
  const placeLinks = places.length > 0 ? places : destinations.filter((place) => place.isFeatured).slice(0, 4);

  const blocks = toBlocks(guide.body);
  const minutes = readingMinutes(guide.body);
  const more = others(recent.items, guide.slug, 4);
  const url = absoluteUrl(locale, `${ROUTES.travelGuide}/${guide.slug}`);
  const published = guide.publishedAt ? formatDate(guide.publishedAt, locale, 'long') : '';
  // Only mention an update when it happened on a later day than publication.
  const updated =
    guide.publishedAt && isoDate(guide.updatedAt) > isoDate(guide.publishedAt) ? formatDate(guide.updatedAt, locale, 'long') : '';
  const firstParagraph = blocks.findIndex((block) => block.type === 'paragraph');

  // The trips this guide leads to: under the article on most screens, in the side column on very wide ones.
  const tripsTitle = onePlace ? td('detail.tours.title', { name: onePlace.name }) : th('title');
  const tripsLink = (
    <Link href={onePlace ? tourHref({ destination: onePlace.slug }) : ROUTES.tours} className={MORE}>
      {tp('viewAll')}
      <ArrowRight aria-hidden className="size-4 transition-transform group-hover/more:translate-x-0.5" />
    </Link>
  );
  const tripRail = (className: string) => (
    <Rail
      label={tp('railLabel')}
      prevLabel={c('carousel.previous')}
      nextLabel={c('carousel.next')}
      tone="night"
      itemClassName="w-[13.5rem] sm:w-[14.75rem] xl:w-[16.5rem] 2xl:w-[15rem]"
      gapClassName="gap-2.5 sm:gap-3"
      className={className}
    >
      {trips.map((pkg) => (
        <PackageCard
          key={pkg.id}
          package={pkg}
          durationLabel={formatDuration(pkg.durationDays, pkg.durationNights, locale)}
          typeLabel={pkg.categoryName ?? m(SERVICE_LINE_KEYS[pkg.serviceLine])}
          difficultyLabel={pkg.difficulty ? m(DIFFICULTY_KEYS[pkg.difficulty]) : undefined}
          fromLabel={m('from')}
          quoteLabel={m('requestQuote')}
          locale={locale}
        />
      ))}
    </Rail>
  );

  return (
    <>
      <JsonLd
        data={[
          articleLd(guide, url),
          breadcrumbLd([
            { name: m('breadcrumbHome'), url: absoluteUrl(locale, '/') },
            { name: nav('travelGuide'), url: absoluteUrl(locale, ROUTES.travelGuide) },
            { name: guide.title, url },
          ]),
        ]}
      />
      <ReadingProgress targetId={BODY_ID} />

      <PageHero
        imageUrl={guide.coverImageUrl}
        imageAlt={guide.coverImageAlt}
        eyebrow={guide.category ?? t('eyebrow')}
        title={guide.title}
        intro={guide.excerpt ?? undefined}
        breadcrumb={
          <Breadcrumbs
            items={[
              { label: m('breadcrumbHome'), href: '/' },
              { label: nav('travelGuide'), href: ROUTES.travelGuide },
              { label: guide.title },
            ]}
          />
        }
      >
        <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[0.8125rem] text-mist on-world">
          {published && <time dateTime={isoDate(guide.publishedAt ?? '')}>{t('published', { date: published })}</time>}
          <span className="flex items-center gap-1.5 font-semibold text-sun">
            <Clock aria-hidden className="size-4" strokeWidth={1.75} />
            {t('readingTime', { minutes })}
          </span>
        </p>
      </PageHero>

      {/* The article in one glass panel at a reading measure, and a side column that takes the rest of the width. */}
      <div className="column pb-4 pt-1 md:pt-2">
        <div className="grid gap-x-8 gap-y-5 lg:grid-cols-[minmax(0,1fr)_18.5rem] xl:grid-cols-[minmax(0,40.5rem)_minmax(0,1fr)]">
          <article id={BODY_ID} className="glass min-w-0 px-4 py-5 sm:px-8 sm:py-8 lg:px-10">
            {blocks.map((block, i) =>
              block.type === 'heading' ? (
                <h2 key={i} className={`mb-2.5 mt-8 font-display text-[1.35rem] leading-tight text-paper first:mt-0 sm:text-[1.5rem] ${MEASURE}`}>
                  {block.text}
                </h2>
              ) : (
                <p
                  key={i}
                  className={`mb-4 whitespace-pre-line last:mb-0 ${MEASURE} ${
                    // The opening paragraph is the standfirst of the article: a touch larger and brighter.
                    i === firstParagraph ? 'text-[1.125rem] leading-[1.65] text-paper' : 'text-[1.0625rem] leading-[1.75] text-sand/90'
                  }`}
                >
                  {block.text}
                </p>
              ),
            )}

            <footer className={`mt-7 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 border-t border-white/10 pt-4 ${MEASURE}`}>
              <p lang="sw" className="font-script text-[1.5rem] leading-none text-sun">
                {t('article.signoff')}
              </p>
              {updated && <p className="text-[0.8125rem] text-mist">{t('updated', { date: updated })}</p>}
            </footer>
          </article>

          {/* It stays in view beside the article when the window is tall enough to show all of it. */}
          <aside className="grid min-w-0 content-start gap-4 lg:self-start lg:[@media(min-height:800px)]:sticky lg:[@media(min-height:800px)]:top-24 2xl:grid-cols-2">
            {more.length > 0 && (
              <section aria-labelledby="guide-more" className="2xl:col-span-2">
                <div className="flex items-center justify-between gap-4">
                  <h2 id="guide-more" className={H3}>
                    {t('article.keepTitle')}
                  </h2>
                  <Link href={ROUTES.travelGuide} className={MORE}>
                    {t('article.back')}
                    <ArrowRight aria-hidden className="size-4 transition-transform group-hover/more:translate-x-0.5" />
                  </Link>
                </div>
                <ul aria-label={t('article.railLabel')} className="mt-1 grid gap-2.5 sm:max-lg:grid-cols-2 2xl:grid-cols-2">
                  {more.map((item) => (
                    <li key={item.slug}>
                      <GuideRow
                        guide={item}
                        compact
                        date={item.publishedAt ? formatDate(item.publishedAt, locale, 'medium') : ''}
                        dateTime={item.publishedAt ? isoDate(item.publishedAt) : ''}
                      />
                    </li>
                  ))}
                </ul>
              </section>
            )}

            <section aria-labelledby="guide-ask" className="glass p-4 sm:p-5">
              <h2 id="guide-ask" className="font-display text-[1.25rem] leading-tight text-paper">
                {t('article.askTitle')}
              </h2>
              <p className="mt-1.5 text-[0.875rem] leading-relaxed text-mist">{t('article.askText')}</p>
              <div className="mt-3.5 flex flex-wrap items-center gap-x-5 gap-y-1">
                <ButtonLink href={ROUTES.contact}>{t('article.askCta')}</ButtonLink>
                <WhatsAppLink />
              </div>
            </section>

            {placeLinks.length > 0 && (
              <section aria-labelledby="guide-places" className="glass p-4 sm:p-5">
                <h2 id="guide-places" className="font-display text-[1.25rem] leading-tight text-paper">
                  {td('index.eyebrow')}
                </h2>
                <ul className="mt-1.5 flex flex-wrap gap-x-2">
                  {placeLinks.map((place) => (
                    <li key={place.slug}>
                      <Link href={`${ROUTES.destinations}/${place.slug}`} className={CHIP_HIT}>
                        <span className={CHIP}>
                          <MapPin aria-hidden className="size-3.5 text-sun" strokeWidth={1.75} />
                          {place.name}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {trips.length > 0 && (
              <section aria-labelledby="guide-trips-side" className="min-w-0 max-2xl:hidden 2xl:col-span-2">
                <div className="flex items-center justify-between gap-4">
                  <h2 id="guide-trips-side" className={H3}>
                    {tripsTitle}
                  </h2>
                  {tripsLink}
                </div>
                {tripRail('mt-1')}
              </section>
            )}
          </aside>
        </div>
      </div>

      {/* From the journal into the catalogue. Very wide screens show these trips in the side column instead. */}
      {trips.length > 0 && (
        <section aria-labelledby="guide-trips" className="column pt-7 md:pt-9 2xl:hidden">
          <div className="flex items-end justify-between gap-4">
            <h2 id="guide-trips" className={H2}>
              {tripsTitle}
            </h2>
            {tripsLink}
          </div>
          {tripRail('mt-4')}
        </section>
      )}

      <QuoteBand photo="serengeti-balloons" />
    </>
  );
}
