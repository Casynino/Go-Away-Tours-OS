import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { routing } from '@/i18n/routing';
import { ArrowLeft } from 'lucide-react';
import { Link } from '@/i18n/navigation';
import { getFeaturedPackages, getGuideBySlug, listDestinations, listGuides, listPackages, type GuideCardData, type PackageCardData } from '@/lib/catalog';
import { formatDate, isoDate } from '@/lib/format';
import { absoluteUrl, articleLd, breadcrumbLd, buildMetadata } from '@/lib/seo';
import { JsonLd } from '@/components/seo/JsonLd';
import { PageHero } from '@/components/media/PageHero';
import { Rail } from '@/components/motion/Rail';
import { Reveal } from '@/components/motion/Reveal';
import { Breadcrumbs } from '@/components/site/Breadcrumbs';
import { ButtonLink } from '@/components/site/ButtonLink';
import { QuoteBand } from '@/components/site/QuoteBand';
import { Section } from '@/components/site/Section';
import { SectionHeading } from '@/components/site/SectionHeading';
import { WhatsAppButton } from '@/components/site/WhatsAppButton';
import { ROUTES } from '@/components/site/nav';
import { GuideCard } from '@/components/editorial/GuideCard';
import { ReadingProgress } from '@/components/editorial/ReadingProgress';
import { readingMinutes, toBlocks } from '@/components/editorial/reading';
import { mentionedDestinations } from '@/components/editorial/related';
import { ArrowLink, TripRail } from '@/components/services/shared';
import { tourHref } from '@/components/tours/query';

type Props = { params: Promise<{ locale: string; slug: string }> };

const BODY_ID = 'guide-body';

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
        size="tall"
        imageUrl={guide.coverImageUrl}
        imageAlt={guide.coverImageAlt}
        eyebrow={guide.category ?? t('eyebrow')}
        title={guide.title}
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
        <p className="flex flex-wrap items-center gap-x-5 gap-y-1 text-[0.95rem] text-sand/90">
          {published && <time dateTime={isoDate(guide.publishedAt ?? '')}>{t('published', { date: published })}</time>}
          <span className="flex items-center gap-2">
            <span aria-hidden className="h-px w-5 bg-sun" />
            {t('readingTime', { minutes })}
          </span>
        </p>
      </PageHero>

      <Section tone="paper">
        <div className="grid grid-cols-1 gap-x-10 gap-y-12 lg:grid-cols-12">
          <article id={BODY_ID} className="min-w-0 lg:col-span-8 lg:col-start-5 lg:row-start-1">
            {guide.excerpt && (
              <p className="max-w-[34ch] border-l-2 border-sun pl-5 font-display text-[clamp(1.45rem,2.6vw,2rem)] leading-[1.22] text-ink sm:max-w-[40ch]">
                {guide.excerpt}
              </p>
            )}

            <div className={guide.excerpt ? 'mt-10 lg:mt-12' : undefined}>
              {blocks.map((block, i) =>
                block.type === 'heading' ? (
                  <Reveal as="h2" key={i} y={12} className="mb-4 mt-12 max-w-[30ch] text-[clamp(1.5rem,2.6vw,2rem)] leading-tight text-ink">
                    {block.text}
                  </Reveal>
                ) : i === firstParagraph ? (
                  // The opening paragraph carries the drop cap. It is on screen at load, so it does not animate.
                  <p
                    key={i}
                    className="mb-6 max-w-[68ch] whitespace-pre-line text-[1.1875rem] leading-[1.7] text-ink first-letter:float-left first-letter:pr-3 first-letter:pt-1 first-letter:font-display first-letter:text-[4.4rem] first-letter:leading-[0.8] first-letter:text-teal"
                  >
                    {block.text}
                  </p>
                ) : (
                  <Reveal as="p" key={i} y={12} className="mb-6 max-w-[68ch] whitespace-pre-line text-[1.125rem] leading-[1.75] text-ink/85">
                    {block.text}
                  </Reveal>
                ),
              )}
            </div>

            <footer className="mt-10 max-w-[68ch]">
              <svg aria-hidden viewBox="0 0 150 14" className="h-3 w-32 text-teal/60" fill="none">
                <path d="M2 9c18-6 34 5 52-1s30-6 46-1 30 3 48-3" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
              </svg>
              <p lang="sw" className="mt-3 inline-block -rotate-2 font-script text-[2rem] leading-none text-teal">
                {t('article.signoff')}
              </p>
              {updated && <p className="mt-5 text-sm text-ink/60">{t('updated', { date: updated })}</p>}
            </footer>
          </article>

          <aside className="lg:sticky lg:top-28 lg:col-span-3 lg:col-start-1 lg:row-start-1 lg:self-start">
            <Link
              href={ROUTES.travelGuide}
              className="group/back hidden min-h-11 items-center gap-2 font-semibold text-teal lg:inline-flex"
            >
              <ArrowLeft aria-hidden className="size-4 transition-transform duration-300 group-hover/back:-translate-x-1" />
              {t('article.back')}
            </Link>

            <div className="rounded-[14px] border border-ink/10 bg-sand p-6 lg:mt-6">
              <h2 className="text-[1.5rem] leading-tight text-ink">{t('article.askTitle')}</h2>
              <p className="mt-2 leading-relaxed text-ink/75">{t('article.askText')}</p>
              <div className="mt-5 flex flex-wrap gap-3 lg:flex-col lg:items-stretch">
                <ButtonLink href={ROUTES.contact} tone="paper">
                  {t('article.askCta')}
                </ButtonLink>
                <WhatsAppButton variant="inline" tone="paper" />
              </div>
            </div>

            <Link
              href={ROUTES.travelGuide}
              className="group/back mt-6 inline-flex min-h-11 items-center gap-2 font-semibold text-teal lg:hidden"
            >
              <ArrowLeft aria-hidden className="size-4 transition-transform duration-300 group-hover/back:-translate-x-1" />
              {t('article.back')}
            </Link>
          </aside>
        </div>
      </Section>

      {/* From the journal into the catalogue: trips and places this guide leads to. */}
      {(trips.length > 0 || placeLinks.length > 0) && (
        <Section tone="deep" space="md" labelledBy="guide-trips">
          <SectionHeading
            id="guide-trips"
            align="split"
            eyebrow={td('detail.tours.eyebrow')}
            title={onePlace ? td('detail.tours.title', { name: onePlace.name }) : th('title')}
            action={{ href: onePlace ? tourHref({ destination: onePlace.slug }) : '/tours', label: tp('viewAll') }}
          />
          {trips.length > 0 && (
            <div className="mt-9 lg:mt-12">
              <TripRail packages={trips} locale={locale} label={tp('railLabel')} itemClassName="w-[82%] sm:w-[46%] lg:w-[31%]" />
            </div>
          )}
          {placeLinks.length > 0 && (
            <div className="mt-9 flex flex-col gap-x-10 gap-y-2 border-t pt-5 hairline sm:flex-row sm:items-baseline">
              <p className="shrink-0 font-display text-[1.35rem] text-paper">{td('index.eyebrow')}</p>
              <ul className="flex flex-wrap gap-x-8 gap-y-1">
                {placeLinks.map((place) => (
                  <li key={place.slug}>
                    <ArrowLink href={`/destinations/${place.slug}`}>{place.name}</ArrowLink>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </Section>
      )}

      {more.length > 0 && (
        <Section tone="sand" space="md" labelledBy="guide-more">
          <SectionHeading
            id="guide-more"
            tone="paper"
            align="split"
            eyebrow={t('article.keepEyebrow')}
            title={t('article.keepTitle')}
            action={{ href: ROUTES.travelGuide, label: t('article.back') }}
          />
          <Rail
            label={t('article.railLabel')}
            prevLabel={c('carousel.previous')}
            nextLabel={c('carousel.next')}
            tone="paper"
            className="mt-9 lg:mt-12"
          >
            {more.map((item) => (
              <GuideCard
                key={item.slug}
                guide={item}
                date={item.publishedAt ? formatDate(item.publishedAt, locale, 'medium') : ''}
                dateTime={item.publishedAt ? isoDate(item.publishedAt) : ''}
              />
            ))}
          </Rail>
        </Section>
      )}

      <QuoteBand photo="serengeti-balloons" />
    </>
  );
}
