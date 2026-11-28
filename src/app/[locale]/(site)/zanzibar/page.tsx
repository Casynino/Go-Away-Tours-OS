// Zanzibar Holidays: coast video hero, kinds of island holiday, a day on the island hour by hour, trips, safari and beach.

import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Plane } from 'lucide-react';
import { routing } from '@/i18n/routing';
import { listCategories, listDestinations, listPackages } from '@/lib/catalog';
import { PHOTOS, type PhotoName } from '@/lib/media';
import { absoluteUrl, breadcrumbLd, buildMetadata } from '@/lib/seo';
import { cn } from '@/lib/cn';
import { Link } from '@/i18n/navigation';
import { PageHero } from '@/components/media/PageHero';
import { Photo } from '@/components/media/Photo';
import { Reveal } from '@/components/motion/Reveal';
import { RevealImage } from '@/components/motion/RevealImage';
import { JsonLd } from '@/components/seo/JsonLd';
import { Breadcrumbs } from '@/components/site/Breadcrumbs';
import { ButtonLink } from '@/components/site/ButtonLink';
import { QuoteBand } from '@/components/site/QuoteBand';
import { Section } from '@/components/site/Section';
import { SectionHeading } from '@/components/site/SectionHeading';
import { buttonClass } from '@/components/ui/Button';
import { IslandDays, type IslandMoment } from '@/components/services/IslandDays';
import { ArrowLink, CategoryPhoto, EmptyTrips, ServiceMotion, TripRail, toursHref } from '@/components/services/shared';

type Props = { params: Promise<{ locale: string }> };

const PATH = '/zanzibar';
const CAP = 9;

const WAY_PHOTOS: readonly PhotoName[] = ['zanzibar-beach-palms', 'dhow-sunset', 'stone-town-alley', 'sea-turtle', 'zanzibar-hammock', 'zanzibar-aerial-boat'];
// Tile widths on wide screens, in twelfths, so no two rows split the same way.
const WAY_SPANS = ['lg:col-span-7', 'lg:col-span-5', 'lg:col-span-4', 'lg:col-span-8', 'lg:col-span-6', 'lg:col-span-6'] as const;
const MOMENT_PHOTOS: readonly PhotoName[] = ['stone-town-alley', 'sea-turtle', 'zanzibar-hammock', 'dhow-sunset'];

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: 'services' });
  return buildMetadata({
    locale,
    path: PATH,
    title: t('zanzibar.metaTitle'),
    description: t('zanzibar.metaDescription'),
    image: PHOTOS['zanzibar-beach-palms'].src,
    imageAlt: PHOTOS['zanzibar-beach-palms'].alt,
  });
}

function readMoments(raw: unknown): Omit<IslandMoment, 'key' | 'photo'>[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((item: unknown) => {
    if (typeof item !== 'object' || item === null) return [];
    const { label, time, title, body, also } = item as Record<string, unknown>;
    if (typeof label !== 'string' || typeof time !== 'string' || typeof title !== 'string' || typeof body !== 'string') return [];
    return [{ label, time, title, body, also: Array.isArray(also) ? also.filter((line): line is string => typeof line === 'string') : [] }];
  });
}

export default async function ZanzibarPage({ params }: Props) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  const [t, m, c, nav, categories, trips, destinations] = await Promise.all([
    getTranslations('services'),
    getTranslations('meta'),
    getTranslations('common'),
    getTranslations('nav'),
    listCategories('ZANZIBAR'),
    listPackages({ serviceLine: 'ZANZIBAR', perPage: CAP }),
    listDestinations(),
  ]);
  const packages = trips.items;

  // The island's own page: the destination these trips visit most often.
  const visits = new Map<string, number>();
  for (const pkg of packages) for (const name of pkg.destinationNames) visits.set(name, (visits.get(name) ?? 0) + 1);
  const island = destinations
    .filter((place) => visits.has(place.name))
    .sort((a, b) => (visits.get(b.name) ?? 0) - (visits.get(a.name) ?? 0))[0];
  // A trip that also visits somewhere else is a safari and beach combination.
  const combo = packages.find((pkg) => pkg.destinationNames.length > 1);

  const moments: IslandMoment[] = readMoments(t.raw('zanzibar.days.moments')).map((moment, i) => ({
    ...moment,
    key: `moment-${i}`,
    photo: <Photo name={MOMENT_PHOTOS[i % MOMENT_PHOTOS.length]} alt={i === 0 ? undefined : ''} fill sizes="100vw" quality={60} />,
  }));

  const crumbs = [
    { name: m('breadcrumbHome'), url: absoluteUrl(locale, '/') },
    { name: nav('zanzibar'), url: absoluteUrl(locale, PATH) },
  ];

  return (
    <>
      <ServiceMotion />
      <JsonLd data={breadcrumbLd(crumbs)} />

      <PageHero
        size="tall"
        clips={['zanzibar-coast']}
        pauseLabel={c('video.pause')}
        playLabel={c('video.play')}
        eyebrow={t('zanzibar.hero.eyebrow')}
        title={t('zanzibar.hero.title')}
        intro={t('zanzibar.hero.intro')}
        note={t('zanzibar.hero.note')}
        breadcrumb={<Breadcrumbs items={[{ label: m('breadcrumbHome'), href: '/' }, { label: nav('zanzibar') }]} />}
        actions={
          <>
            <a href="#trips" className={buttonClass('primary', 'md')}>
              {t('zanzibar.hero.browse')}
            </a>
            <ButtonLink href="/plan-your-trip" variant="secondary">
              {nav('plan')}
            </ButtonLink>
          </>
        }
      />

      {/* Kinds of island holiday */}
      {categories.length > 0 && (
        <Section tone="paper" labelledBy="ways-heading">
          <SectionHeading
            id="ways-heading"
            tone="paper"
            align="split"
            eyebrow={t('zanzibar.ways.eyebrow')}
            title={t('zanzibar.ways.title')}
            intro={t('zanzibar.ways.intro')}
            action={island ? { href: `/destinations/${island.slug}`, label: t('zanzibar.island.read', { name: island.name }) } : undefined}
          />
          <ul
            aria-label={t('zanzibar.ways.list')}
            className="-mx-4 mt-10 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 [scrollbar-width:none] lg:mx-0 lg:mt-14 lg:grid lg:grid-cols-12 lg:gap-5 lg:overflow-visible lg:px-0 [&::-webkit-scrollbar]:hidden"
          >
            {categories.map((category, i) => {
              const hasTrips = category.packageCount > 0;
              return (
                <Reveal as="li" key={category.slug} delay={(i % 3) * 90} className={cn('w-[78%] shrink-0 snap-start sm:w-[46%] lg:w-auto', WAY_SPANS[i % WAY_SPANS.length])}>
                  <Link
                    href={hasTrips ? toursHref('ZANZIBAR', category.slug) : '/plan-your-trip'}
                    className="group relative isolate flex h-[24rem] flex-col justify-end overflow-hidden rounded-[14px] bg-deep p-6 text-paper lg:h-[23rem]"
                  >
                    <div className="absolute inset-0 -z-20 transition-transform duration-[1100ms] ease-out-soft group-hover:scale-[1.04] group-focus-visible:scale-[1.04]">
                      <CategoryPhoto category={category} fallback={WAY_PHOTOS[i % WAY_PHOTOS.length]} sizes="(min-width: 1024px) 55vw, (min-width: 640px) 46vw, 78vw" />
                    </div>
                    <div aria-hidden className="card-scrim absolute inset-0 -z-10" />
                    <p className="absolute left-6 top-5 flex items-center gap-2.5 text-[0.8125rem] font-semibold">
                      <span aria-hidden className="h-px w-5 bg-sun" />
                      {hasTrips ? m('tripCount', { count: category.packageCount }) : t('shared.toOrder')}
                    </p>
                    <div className="transition-transform duration-500 ease-out-soft group-hover:-translate-y-1">
                      <h3 className="text-[1.75rem] leading-[1.05] text-paper">{category.name}</h3>
                      {category.description && <p className="mt-2 max-w-[44ch] text-[0.95rem] leading-relaxed text-sand">{category.description}</p>}
                    </div>
                  </Link>
                </Reveal>
              );
            })}
          </ul>
        </Section>
      )}

      {/* A day on the island */}
      {moments.length > 0 && (
        <section aria-labelledby="days-heading">
          <IslandDays moments={moments} labels={{ group: t('zanzibar.days.group'), also: t('zanzibar.days.also') }}>
            <SectionHeading id="days-heading" eyebrow={t('zanzibar.days.eyebrow')} title={t('zanzibar.days.title')} intro={t('zanzibar.days.intro')} />
          </IslandDays>
        </section>
      )}

      {/* Trips */}
      <Section tone="paper" id="trips" labelledBy="trips-heading" className="scroll-mt-20">
        <SectionHeading
          id="trips-heading"
          tone="paper"
          align="split"
          eyebrow={t('zanzibar.trips.eyebrow')}
          title={t('zanzibar.trips.title')}
          intro={t('zanzibar.trips.intro')}
          action={packages.length > 0 ? { href: toursHref('ZANZIBAR'), label: t('zanzibar.trips.all') } : undefined}
        />
        <div className="mt-10 lg:mt-14">
          {packages.length > 0 ? (
            <Reveal>
              <TripRail packages={packages} locale={locale} label={t('zanzibar.trips.rail')} tone="paper" />
            </Reveal>
          ) : (
            <EmptyTrips tone="paper" title={t('zanzibar.trips.emptyTitle')} body={t('zanzibar.trips.emptyBody')} actionLabel={t('shared.emptyAction')} />
          )}
        </div>
      </Section>

      {/* Safari and beach: the bush on one side, the sea on the other, and the short flight that joins them. */}
      <Section tone="sand" labelledBy="combo-heading">
        <Reveal className="relative">
          <div className="grid grid-cols-2 gap-2 sm:gap-3">
            <RevealImage from="left" className="aspect-[4/5] rounded-[14px] sm:aspect-[4/3] lg:aspect-[16/10]">
              <Photo name="elephants-river" fill sizes="(min-width: 1280px) 600px, 48vw" quality={60} />
            </RevealImage>
            <RevealImage from="right" delay={160} className="mt-8 aspect-[4/5] rounded-[14px] sm:mt-12 sm:aspect-[4/3] lg:mt-16 lg:aspect-[16/10]">
              <Photo name="zanzibar-aerial-boat" fill sizes="(min-width: 1280px) 600px, 48vw" quality={60} />
            </RevealImage>
          </div>
          {/* The flight, drawn across both photographs. */}
          <div aria-hidden className="pointer-events-none absolute inset-0">
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full animate-[svc-wipe_1.8s_var(--ease-out-soft)_0.5s_both]" fill="none">
              <path d="M24 56Q50 16 76 62" className="stroke-paper" strokeWidth="1.5" strokeDasharray="2 7" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
            </svg>
            <span className="absolute left-[24%] top-[56%] size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-night bg-sun" />
            <span className="absolute left-[76%] top-[62%] size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-night bg-sun" />
            <span className="absolute left-1/2 top-[37.5%] grid size-11 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-paper text-teal">
              <Plane className="size-5 rotate-[52deg]" strokeWidth={1.5} />
            </span>
          </div>
        </Reveal>

        <div className="mt-9 grid gap-x-12 gap-y-5 lg:mt-12 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <SectionHeading id="combo-heading" tone="paper" eyebrow={t('zanzibar.combo.eyebrow')} title={t('zanzibar.combo.title')} note={t('zanzibar.combo.note')} />
          </div>
          <div className="lg:col-span-6 lg:col-start-7 lg:pt-9">
            <p className="max-w-[54ch] text-[1.0625rem] leading-relaxed text-ink/75">{t('zanzibar.combo.body')}</p>
            <div className="mt-5 flex flex-col items-start gap-1">
              {combo && (
                <ArrowLink href={`/tours/${combo.slug}`} tone="paper">
                  {combo.title}
                </ArrowLink>
              )}
              <ArrowLink href="/safaris" tone="paper">
                {t('zanzibar.combo.safaris')}
              </ArrowLink>
            </div>
          </div>
        </div>
      </Section>

      <QuoteBand photo="dhow-silhouette" title={t('zanzibar.band.title')} intro={t('zanzibar.band.intro')} />
    </>
  );
}
