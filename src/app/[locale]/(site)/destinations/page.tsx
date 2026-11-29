// Destinations: a compact header, the map of Tanzania in a glass panel as the way in (a pin, a chip or a name
// brings up that place), then every published destination as small cards in a grid that uses the width.
// Everything sits straight on the live world behind the site.
// Data: listDestinations() from src/lib/catalog.ts. Text: messages/<locale>/destinations.json (index.*).

import type { Metadata } from 'next';
import { hasLocale } from 'next-intl';
import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { ArrowDown, ArrowRight } from 'lucide-react';
import { Link } from '@/i18n/navigation';
import { routing } from '@/i18n/routing';
import { listDestinations } from '@/lib/catalog';
import { absoluteUrl, breadcrumbLd, buildMetadata, type JsonLdData } from '@/lib/seo';
import { JsonLd } from '@/components/seo/JsonLd';
import { DestinationCard } from '@/components/catalog/DestinationCard';
import { mapGuide } from '@/components/catalog/map-guide';
import { TanzaniaMap } from '@/components/catalog/TanzaniaMap';
import { PageHero } from '@/components/media/PageHero';
import { Reveal } from '@/components/motion/Reveal';
import { Breadcrumbs } from '@/components/site/Breadcrumbs';
import { ButtonLink } from '@/components/site/ButtonLink';
import { QuoteBand } from '@/components/site/QuoteBand';
import { H2, MORE, QUIET, TwoTone } from '@/components/destinations/world';
import { NudgeArrow } from '@/components/site/NudgeArrow';

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: 'destinations' });
  return buildMetadata({ locale, path: '/destinations', title: t('index.metaTitle'), description: t('index.metaDescription') });
}



export default async function DestinationsPage({ params }: Props) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  const [t, m, c, nav, destinations, guide] = await Promise.all([
    getTranslations('destinations'),
    getTranslations('meta'),
    getTranslations('common'),
    getTranslations('nav'),
    listDestinations(),
    mapGuide(locale),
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

      <PageHero
        clips={['zebras']}
        eyebrow={t('index.eyebrow')}
        title={t('index.title')}
        intro={hasPlaces ? t('index.intro') : t('index.empty.body')}
        breadcrumb={<Breadcrumbs items={crumbs} />}
        actions={
          hasPlaces ? undefined : (
            <>
              <ButtonLink href="/plan-your-trip">
                {nav('plan')}
                <NudgeArrow />
              </ButtonLink>
              <Link href="/tours" className={QUIET}>
                {nav('tours')}
              </Link>
            </>
          )
        }
      />

      {hasPlaces && (
        <div className="space-y-11 pb-2 pt-3 sm:space-y-14 md:pt-5">
          {/* The explorer: a pin, a chip or a name in the list brings up that place. */}
          <section id="map" aria-labelledby="map-heading" className="column scroll-mt-20">
            <div className="flex items-end justify-between gap-4">
              <h2 id="map-heading" className={H2}>
                <TwoTone text={t('index.map.title')} />
              </h2>
              <a href="#places" className={`${MORE} max-sm:hidden`}>
                {t('index.grid.eyebrow')}
                <ArrowDown className="size-4 transition-transform group-hover:translate-y-0.5" aria-hidden />
              </a>
            </div>
            <div className="glass mt-4 p-3 sm:p-5">
              <TanzaniaMap
                destinations={destinations}
                guide={guide}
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

          {/* Every place as a small card: two across on a phone, up to five on a large monitor. */}
          <section id="places" aria-labelledby="places-heading" className="column scroll-mt-20">
            <div className="flex items-end justify-between gap-4">
              <h2 id="places-heading" className={H2}>
                <TwoTone text={t('index.grid.title')} />
              </h2>
              <Link href="/tours" className={MORE}>
                {nav('tours')}
                <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
              </Link>
            </div>

            <ul className="mt-4 grid grid-cols-2 gap-2.5 sm:gap-3 md:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
              {destinations.map((place, index) => (
                <Reveal as="li" key={place.slug} delay={(index % 5) * 60}>
                  <DestinationCard
                    destination={place}
                    index={index + 1}
                    countLabel={m('tripCount', { count: place.packageCount })}
                    sizes="(min-width: 1536px) 18vw, (min-width: 1280px) 22vw, (min-width: 768px) 30vw, 46vw"
                    priority={index < 2}
                  />
                </Reveal>
              ))}
            </ul>

            {/* The one thing worth knowing before choosing. */}
            <div className="glass mt-3 grid gap-x-8 gap-y-1.5 px-4 py-4 sm:px-5 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] md:items-center">
              <p className="font-display text-[1.125rem] leading-snug text-paper sm:text-[1.25rem]">{t('index.reel.title')}</p>
              <p className="text-[0.875rem] leading-relaxed text-sand/90">{t('index.reel.body')}</p>
            </div>
          </section>
        </div>
      )}

      <QuoteBand photo="elephants-river" />
    </>
  );
}
