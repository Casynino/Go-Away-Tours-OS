// Destinations: moving footage in a framed hero, the map of Tanzania on an ivory sheet as the way in, a window
// on the landscape, then every published destination as cards (a swipe rail on phones, an uneven spread from iPad up).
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
import { PageHero } from '@/components/media/PageHero';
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

type Cell = { place: DestinationCardData; span: string; lead: boolean; sizes: string; nudge: boolean };

/** How many cards go in each row on wide screens: twos and threes in turn, never a card left alone at the end. */
function rowSizes(count: number): number[] {
  const rows: number[] = [];
  let left = count;
  let next = 2;
  while (left > 0) {
    if (left === 4) {
      rows.push(2, 2);
      break;
    }
    if (left <= 3) {
      rows.push(left);
      break;
    }
    rows.push(next);
    left -= next;
    next = next === 2 ? 3 : 2;
  }
  return rows;
}

/** Lays the cards out in rows of two and three with uneven widths, so the grid reads as a spread and not a table. */
function layOut(places: DestinationCardData[]): Cell[] {
  const cells: Cell[] = [];
  let i = 0;
  let pairs = 0;
  rowSizes(places.length).forEach((size, row) => {
    const spans =
      size === 3
        ? ['lg:col-span-4', 'lg:col-span-4', 'lg:col-span-4']
        : size === 1
          ? ['md:col-span-2 lg:col-span-12']
          : pairs % 2 === 0
            ? ['lg:col-span-7', 'lg:col-span-5']
            : ['lg:col-span-5', 'lg:col-span-7'];
    if (size === 2) pairs += 1;
    spans.forEach((span, column) => {
      cells.push({
        place: places[i + column],
        span,
        // The first row is the lead: two large photographs with the words on them.
        lead: row === 0 && size <= 2,
        sizes: size === 3 ? '(min-width: 1024px) 31vw, 46vw' : '(min-width: 1024px) 56vw, 46vw',
        nudge: size === 3 && column === 1,
      });
    });
    i += size;
  });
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

      {/* Moving footage in the framed hero. Only the title sits on it, so the film stays clear. */}
      <PageHero
        size="compact"
        clips={['savannah-aerial', 'zebras', 'zanzibar-coast', 'giraffe']}
        portraitClip="elephant-portrait"
        pauseLabel={c('video.pause')}
        playLabel={c('video.play')}
        eyebrow={t('index.eyebrow')}
        title={t('index.title')}
        note={hasPlaces ? t('index.note') : undefined}
        intro={hasPlaces ? undefined : t('index.empty.body')}
        breadcrumb={<Breadcrumbs items={crumbs} tone="night" />}
        actions={
          hasPlaces ? undefined : (
            <>
              <ButtonLink href="/plan-your-trip" tone="night">
                {nav('plan')}
              </ButtonLink>
              <ButtonLink href="/tours" variant="secondary" tone="night">
                {nav('tours')}
              </ButtonLink>
            </>
          )
        }
      />

      {hasPlaces && (
        <>
          {/* The explorer: the country on an ivory sheet. A pin, a chip or a name in the list brings up that place. */}
          <Section id="map" labelledBy="map-heading" space="md" className="scroll-mt-16">
            <SectionHeading id="map-heading" title={t('index.map.title')} intro={t('index.intro')} />
            <div className="mt-5 md:mt-8">
              <TanzaniaMap
                destinations={destinations}
                className="lg:!items-start"
                tone="paper"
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
          </Section>

          {/* A window on the landscape, with the one thing worth knowing before choosing. */}
          <Section tone="window">{t('index.reel.title')}</Section>

          <Section tone="sheet-sand" labelledBy="places-heading">
            <SectionHeading
              id="places-heading"
              eyebrow={t('index.grid.eyebrow')}
              title={t('index.grid.title')}
              intro={<span className="max-md:hidden">{t('index.reel.body')}</span>}
              action={{ href: '/tours', label: nav('tours') }}
            />

            {/* Phones: one swipe rail in place of a long stack. */}
            <div className="mt-2 md:hidden">
              <Rail
                label={t('index.grid.railLabel')}
                prevLabel={c('carousel.previous')}
                nextLabel={c('carousel.next')}
                tone="paper"
                itemClassName="w-[78%] sm:w-[46%]"
                gapClassName="gap-3.5"
                progress
                bleed
              >
                {destinations.map((place, index) => (
                  <DestinationCard
                    key={place.slug}
                    destination={place}
                    index={index + 1}
                    countLabel={m('tripCount', { count: place.packageCount })}
                    sizes="(min-width: 640px) 46vw, 78vw"
                  />
                ))}
              </Rail>
            </div>

            {/* iPad and up: an uneven spread. The lead row is two large photographs, the rest are ivory cards. */}
            <ul className="mt-9 hidden gap-5 md:grid md:grid-cols-2 lg:mt-14 lg:grid-cols-12 lg:gap-6">
              {layOut(destinations).map((cell, index) => (
                <Reveal as="li" key={cell.place.slug} delay={(index % 3) * 90} className={cn(cell.span, cell.lead && 'lg:h-[31rem]', cell.nudge && 'lg:mt-10')}>
                  <DestinationCard
                    destination={cell.place}
                    index={index + 1}
                    countLabel={m('tripCount', { count: cell.place.packageCount })}
                    variant={cell.lead ? 'overlay' : 'sheet'}
                    sizes={cell.sizes}
                    className={cell.lead ? 'md:aspect-[4/5] lg:aspect-auto' : undefined}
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
