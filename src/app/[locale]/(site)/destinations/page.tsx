// Destinations: the map of Tanzania as the way in, then every published destination as an editorial grid.
// Data: listDestinations() from src/lib/catalog.ts. Text: messages/<locale>/destinations.json (index.*).

import type { Metadata } from 'next';
import { hasLocale } from 'next-intl';
import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { routing } from '@/i18n/routing';
import { listDestinations, type DestinationCardData } from '@/lib/catalog';
import { absoluteUrl, breadcrumbLd, buildMetadata, type JsonLdData } from '@/lib/seo';
import { JsonLd } from '@/components/seo/JsonLd';
import { DestinationCard } from '@/components/catalog/DestinationCard';
import { TanzaniaMap } from '@/components/catalog/TanzaniaMap';
import { Photo } from '@/components/media/Photo';
import { VideoReel } from '@/components/media/VideoReel';
import { KenBurns } from '@/components/motion/KenBurns';
import { Rail } from '@/components/motion/Rail';
import { Reveal } from '@/components/motion/Reveal';
import { Breadcrumbs } from '@/components/site/Breadcrumbs';
import { ButtonLink } from '@/components/site/ButtonLink';
import { QuoteBand } from '@/components/site/QuoteBand';
import { Section } from '@/components/site/Section';
import { SectionHeading } from '@/components/site/SectionHeading';
import { cn } from '@/lib/cn';

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: 'destinations' });
  return buildMetadata({ locale, path: '/destinations', title: t('index.metaTitle'), description: t('index.metaDescription') });
}

type Cell = { place: DestinationCardData; span: string; height: string; sizes: string; nudge: boolean };

const SPAN = {
  4: 'lg:col-span-4',
  5: 'lg:col-span-5',
  6: 'lg:col-span-6',
  7: 'lg:col-span-7',
  12: 'lg:col-span-12',
} as const;

const ROWS: ReadonlyArray<ReadonlyArray<keyof typeof SPAN>> = [[7, 5], [4, 4, 4], [5, 7]];

/** Lays the cards out in rows of two and three with uneven widths, so the grid reads as a spread and not a table. */
function layOut(places: DestinationCardData[]): Cell[] {
  const cells: Cell[] = [];
  let row = 0;
  let i = 0;
  while (i < places.length) {
    const left = places.length - i;
    const pattern = ROWS[row % ROWS.length];
    const spans: ReadonlyArray<keyof typeof SPAN> = left >= pattern.length ? pattern : left === 1 ? [12] : [6, 6];
    spans.forEach((span, column) => {
      cells.push({
        place: places[i + column],
        span: SPAN[span],
        height: spans.length === 3 ? 'lg:h-[28rem]' : span === 12 ? 'lg:h-[26rem]' : 'lg:h-[34rem]',
        sizes: span === 12 ? '(min-width: 1024px) 94vw, 46vw' : span >= 6 ? '(min-width: 1024px) 56vw, 46vw' : '(min-width: 1024px) 40vw, 46vw',
        nudge: spans.length === 3 && column === 1,
      });
    });
    i += spans.length;
    row += 1;
  }
  return cells;
}

export default async function DestinationsPage({ params }: Props) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  const [t, m, c, nav, destinations] = await Promise.all([
    getTranslations('destinations'),
    getTranslations('meta'),
    getTranslations('common'),
    getTranslations('nav'),
    listDestinations(),
  ]);

  const pageUrl = absoluteUrl(locale, '/destinations');
  const crumbs = [{ label: m('breadcrumbHome'), href: '/' }, { label: nav('destinations') }];
  const hasPlaces = destinations.length > 0;

  const itemList: JsonLdData | null = hasPlaces
    ? {
        '@context': 'https://schema.org',
        '@type': 'ItemList',
        name: t('index.title'),
        itemListElement: destinations.map((place, index) => ({
          '@type': 'ListItem',
          position: index + 1,
          name: place.name,
          url: absoluteUrl(locale, `/destinations/${place.slug}`),
        })),
      }
    : null;

  return (
    <>
      <JsonLd
        data={[
          breadcrumbLd([
            { name: m('breadcrumbHome'), url: absoluteUrl(locale, '/') },
            { name: nav('destinations'), url: pageUrl },
          ]),
          itemList,
        ]}
      />

      {/* The map is the hero: a photograph fades out behind the heading and the country is drawn underneath it. */}
      <section className="relative isolate overflow-hidden bg-night text-paper">
        <div className="absolute inset-x-0 top-0 -z-20 h-[34rem] overflow-hidden lg:h-[40rem]" aria-hidden="true">
          <KenBurns toward="right" duration={34}>
            <Photo name="ngorongoro-view" alt="" fill priority quality={60} sizes="100vw" className="opacity-45" />
          </KenBurns>
          <div className="absolute inset-0 bg-gradient-to-b from-night/55 via-night/75 to-night" />
        </div>
        <div className="contour-lines-light pointer-events-none absolute inset-x-0 bottom-0 top-[30rem] -z-10 opacity-60" aria-hidden="true" />

        <div className="mx-auto max-w-7xl px-safe pb-12 pt-28 lg:px-10 lg:pb-20 lg:pt-36">
          <div className="rise-in w-fit" style={{ animationDelay: '60ms' }}>
            <Breadcrumbs items={crumbs} />
          </div>

          <div className="mt-7 grid gap-x-10 gap-y-5 lg:mt-10 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-7">
              <p className="rise-in eyebrow flex items-center gap-3" style={{ animationDelay: '80ms' }}>
                <span className="h-px w-8 bg-sun" aria-hidden="true" />
                {t('index.eyebrow')}
              </p>
              <h1 className="rise-in mt-4 max-w-[14ch] text-[clamp(2.5rem,6.6vw,5.25rem)] leading-[0.98] text-paper" style={{ animationDelay: '140ms' }}>
                {t('index.title')}
              </h1>
            </div>
            <div className="rise-in lg:col-span-4 lg:col-start-9 lg:pb-2" style={{ animationDelay: '240ms' }}>
              <p className="max-w-[46ch] text-[1.0625rem] leading-relaxed text-sand">{hasPlaces ? t('index.intro') : t('index.empty.body')}</p>
              {hasPlaces ? (
                <p className="mt-3 hidden -rotate-2 font-script text-[1.7rem] leading-none text-sun sm:inline-block" aria-hidden="true">
                  {t('index.note')}
                </p>
              ) : (
                <div className="mt-6 flex flex-wrap gap-3">
                  <ButtonLink href="/plan-your-trip">{nav('plan')}</ButtonLink>
                  <ButtonLink href="/tours" variant="secondary">
                    {nav('tours')}
                  </ButtonLink>
                </div>
              )}
            </div>
          </div>

          {hasPlaces && (
            <div className="mt-8 border-t pt-6 hairline lg:mt-12 lg:pt-10">
              <TanzaniaMap
                destinations={destinations}
                heading="h2"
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
          )}
        </div>
      </section>

      {hasPlaces && (
        <>
          {/* Moving footage between the map and the grid, with a few plain words on how the places join up. */}
          <section aria-labelledby="reel-heading" className="relative isolate flex min-h-[max(58dvh,26rem)] items-end overflow-hidden bg-night text-paper">
            <VideoReel
              clips={['savannah-aerial', 'zebras', 'zanzibar-coast', 'giraffe']}
              portraitClip="elephant-portrait"
              ticks
              overlayClassName="hero-scrim"
              pauseLabel={c('video.pause')}
              playLabel={c('video.play')}
              controlClassName="right-4 top-4 lg:right-10 lg:top-8"
            />
            <div className="pointer-events-none relative z-10 mx-auto w-full max-w-7xl px-safe pb-10 pt-24 lg:px-10 lg:pb-16">
              <Reveal className="max-w-2xl">
                <h2 id="reel-heading" className="text-[clamp(1.9rem,4.2vw,3.25rem)] leading-[1.04] text-paper">
                  {t('index.reel.title')}
                </h2>
                <p className="mt-4 max-w-[52ch] text-[1.0625rem] leading-relaxed text-sand">{t('index.reel.body')}</p>
              </Reveal>
            </div>
          </section>

          <Section tone="paper" labelledBy="places-heading">
            <SectionHeading
              id="places-heading"
              tone="paper"
              align="split"
              eyebrow={t('index.grid.eyebrow')}
              title={t('index.grid.title')}
              intro={t('index.grid.intro')}
              action={{ href: '/tours', label: nav('tours') }}
            />

            {/* Phones: one swipe rail in place of a long stack. */}
            <div className="mt-9 md:hidden">
              <Rail
                label={t('index.grid.railLabel')}
                prevLabel={c('carousel.previous')}
                nextLabel={c('carousel.next')}
                tone="paper"
                itemClassName="w-[76%] sm:w-[46%]"
                progress
                bleed
              >
                {destinations.map((place, index) => (
                  <DestinationCard
                    key={place.slug}
                    destination={place}
                    index={index + 1}
                    countLabel={m('tripCount', { count: place.packageCount })}
                    sizes="(min-width: 640px) 46vw, 76vw"
                  />
                ))}
              </Rail>
            </div>

            {/* iPad and up: an uneven spread. */}
            <ul className="mt-12 hidden gap-5 md:grid md:grid-cols-2 lg:mt-16 lg:grid-cols-12 lg:gap-6">
              {layOut(destinations).map((cell, index) => (
                <Reveal
                  as="li"
                  key={cell.place.slug}
                  delay={(index % 3) * 90}
                  className={cn(cell.span, cell.height, cell.nudge && 'lg:mt-10')}
                >
                  <DestinationCard
                    destination={cell.place}
                    index={index + 1}
                    countLabel={m('tripCount', { count: cell.place.packageCount })}
                    sizes={cell.sizes}
                    className="lg:!aspect-auto"
                  />
                </Reveal>
              ))}
            </ul>
          </Section>
        </>
      )}

      <QuoteBand photo="elephants-river" />
    </>
  );
}
