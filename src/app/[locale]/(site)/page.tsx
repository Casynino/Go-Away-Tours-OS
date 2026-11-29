import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { ArrowRight, ChevronDown, MessageCircle } from 'lucide-react';
import { getFeaturedPackages, listDestinations, listPackages, listTestimonials } from '@/lib/catalog';
import { formatDuration } from '@/lib/format';
import { Link } from '@/i18n/navigation';
import { routing } from '@/i18n/routing';
import { VIDEOS, type PhotoName, type VideoName } from '@/lib/media';
import { buildMetadata, organizationLd } from '@/lib/seo';
import { getSettings, whatsappLink } from '@/lib/settings';
import { TanzaniaMap } from '@/components/catalog/TanzaniaMap';
import { Photo } from '@/components/media/Photo';
import { Rail } from '@/components/motion/Rail';
import { Reveal } from '@/components/motion/Reveal';
import { JsonLd } from '@/components/seo/JsonLd';
import { ROUTES } from '@/components/site/nav';
import { AutoVideo } from '@/components/media/AutoVideo';
import { Testimonials } from '@/components/home/Testimonials';
import { TripLine } from '@/components/home/TripLine';
import { NudgeArrow } from '@/components/site/NudgeArrow';

type Props = { params: Promise<{ locale: string }> };

// How the company works, as four short facts, each with a picture. Plain facts only.
const HOW = [
  { key: 'moshi', photo: 'kili-forest' },
  { key: 'order', photo: 'safari-vehicle-grass' },
  { key: 'direct', photo: 'kili-hikers' },
  { key: 'comfort', photo: 'dhow-sunset' },
] as const;

// Small, quiet building blocks. Everything on this page sits straight on the live world behind it
// (src/components/site/WorldScene.tsx), so shapes stay small and the picture stays in view.
const H2 = 'font-display text-[1.75rem] leading-[1.08] text-paper on-world sm:text-[2.15rem]';
const MORE = 'group inline-flex min-h-11 shrink-0 items-center gap-1.5 text-sm font-semibold text-paper on-world hover:text-sun';
const QUIET = 'inline-flex min-h-10 items-center gap-1.5 text-[0.9rem] font-semibold text-paper underline decoration-paper/35 underline-offset-[5px] transition-colors on-world hover:decoration-sun';

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: 'home' });
  return buildMetadata({ locale, path: '/', title: t('metaTitle'), description: t('metaDescription') });
}

export default async function HomePage({ params }: Props) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  const [t, nav, c, m, settings, featured, destinations, testimonials, safaris, climbs, island, dayTrips, culture] = await Promise.all([
    getTranslations('home'),
    getTranslations('nav'),
    getTranslations('common'),
    getTranslations('meta'),
    getSettings(),
    getFeaturedPackages(8),
    listDestinations(),
    listTestimonials({ featuredOnly: true, perPage: 6 }),
    // How many published trips there are of each kind (real counts, shown on the tiles).
    listPackages({ serviceLine: 'SAFARI', perPage: 1 }),
    listPackages({ serviceLine: 'KILIMANJARO', perPage: 1 }),
    listPackages({ serviceLine: 'ZANZIBAR', perPage: 1 }),
    listPackages({ serviceLine: 'DAY_TRIP', perPage: 1 }),
    listPackages({ serviceLine: 'CULTURAL_ADVENTURE', perPage: 1 }),
  ]);

  const whatsapp = whatsappLink(settings);
  const trips = (total: number) => (total > 0 ? m('tripCount', { count: total }) : null);

  // The way in most people take, shown large…
  const lead = { name: nav('safaris'), href: ROUTES.safaris as string, text: t('ways.items.safaris.text'), cta: t('ways.items.safaris.cta'), count: trips(safaris.total) };
  // …the other two beside it…
  const pair: { key: string; name: string; href: string; cta: string; photo: PhotoName; video?: VideoName; count: string | null }[] = [
    { key: 'kilimanjaro', name: nav('kilimanjaro'), href: ROUTES.kilimanjaro, cta: t('ways.items.kilimanjaro.cta'), photo: 'kili-forest', count: trips(climbs.total) },
    { key: 'zanzibar', name: nav('zanzibar'), href: ROUTES.zanzibar, cta: t('ways.items.zanzibar.cta'), photo: 'zanzibar-aerial-boat', video: 'zanzibar-coast', count: trips(island.total) },
  ];
  // …and the side doors as slim rows under them.
  const side: { key: string; name: string; href: string; note: string | null; photo: PhotoName }[] = [
    { key: 'dayTrips', name: nav('dayTrips'), href: ROUTES.dayTrips, note: trips(dayTrips.total), photo: 'safari-vehicle-road' },
    { key: 'culture', name: m('enums.serviceLine.CULTURAL_ADVENTURE'), href: `${ROUTES.tours}?type=CULTURAL_ADVENTURE`, note: trips(culture.total), photo: 'serengeti-balloons' },
    { key: 'plan', name: nav('plan'), href: ROUTES.plan, note: t('ways.items.plan.cta'), photo: 'serengeti-acacia-sunset' },
  ];

  return (
    <>
      <JsonLd data={organizationLd(settings)} />

      {/* ── The world, with a few words on it ── */}
      <section className="relative flex min-h-[100svh] flex-col justify-end">
        {/* Shade only where the words sit, so the sun side of the picture stays bright. */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[linear-gradient(100deg,rgb(3_26_26/0.62)_0%,rgb(3_26_26/0.30)_38%,transparent_66%)] max-md:bg-[linear-gradient(180deg,rgb(3_26_26/0.50)_0%,rgb(3_26_26/0.16)_42%,rgb(3_26_26/0.50)_100%)]"
        />
        <div className="column relative pb-[max(5.5rem,12svh)] pt-28">
          <p className="rise-in font-script text-[1.6rem] leading-none text-sun on-world">{t('hero.note')}</p>
          <h1 className="rise-in mt-3 font-display text-[clamp(2.9rem,8.2vw,5.6rem)] leading-[0.94] text-paper on-world [animation-delay:80ms]">
            {t('hero.line1')}
            <br />
            {t('hero.line2')}
            <br />
            <span className="text-sun">{t('hero.line3')}</span>
          </h1>
          <p className="rise-in mt-6 flex max-w-[24rem] gap-3 text-[0.9688rem] leading-relaxed text-paper/90 on-world [animation-delay:160ms]">
            <span aria-hidden className="mt-[0.7em] h-px w-5 shrink-0 bg-sun" />
            {t('hero.intro')}
          </p>
          <div className="rise-in mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 [animation-delay:240ms]">
            <Link href={ROUTES.safaris} className="cta">
              {t('hero.explore')}
              <ArrowRight className="size-4" aria-hidden />
            </Link>
            <Link href={ROUTES.plan} className={QUIET}>
              {nav('plan')}
              <NudgeArrow className="text-sun" />
            </Link>
          </div>
        </div>
        <a
          href="#doors"
          className="absolute inset-x-0 bottom-5 mx-auto flex w-max flex-col items-center gap-1 text-[0.6875rem] font-semibold uppercase tracking-[0.2em] text-paper/80 on-world hover:text-paper"
        >
          {t('hero.scroll')}
          <ChevronDown className="size-4 motion-safe:animate-bounce" aria-hidden />
        </a>
      </section>

      <div className="space-y-16 pb-10 pt-6 sm:space-y-20 md:pt-10">
        {/* ── Ways in: one large, two beside it, three slim side doors ── */}
        <section id="doors" aria-label={t('ways.label')} className="column scroll-mt-24">
          <div className="grid gap-2.5 sm:gap-3 md:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
            <Reveal>
              <Link
                href={lead.href}
                className="group relative isolate flex h-64 flex-col justify-end overflow-hidden rounded-[14px] p-5 ring-1 ring-white/10 md:h-full md:min-h-[27rem] md:p-7"
              >
                <Photo name="lion-pride" alt="" fill sizes="(min-width: 768px) 60vw, 100vw" className="-z-20 object-cover" />
                <AutoVideo src={VIDEOS['lioness-walk'].src} poster={VIDEOS['lioness-walk'].poster} className="absolute inset-0 -z-20 size-full object-cover" />
                <span aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-t from-night/90 via-night/20 to-transparent" />
                {lead.count && <span className="absolute left-4 top-4 rounded-full bg-night/60 px-2.5 py-1 text-[0.6875rem] font-semibold text-paper backdrop-blur-sm md:left-6 md:top-6">{lead.count}</span>}
                <span className="font-display text-[2.1rem] leading-none text-paper md:text-[2.9rem]">{lead.name}</span>
                <span className="mt-2.5 hidden max-w-[34rem] text-[0.9375rem] leading-relaxed text-paper/85 md:block">{lead.text}</span>
                <span className="mt-3 inline-flex items-center gap-1.5 text-[0.875rem] font-semibold text-sun">
                  {lead.cta}
                  <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden />
                </span>
              </Link>
            </Reveal>

            <ul className="grid grid-cols-2 gap-2.5 sm:gap-3 md:grid-cols-1">
              {pair.map((door, index) => (
                <Reveal as="li" key={door.key} delay={80 + index * 70}>
                  <Link
                    href={door.href}
                    className="group relative isolate flex h-44 flex-col justify-end overflow-hidden rounded-[14px] p-4 ring-1 ring-white/10 md:h-full md:min-h-[13.1rem] md:p-5"
                  >
                    <Photo name={door.photo} alt="" fill sizes="(min-width: 768px) 38vw, 50vw" className="-z-20 object-cover transition-transform duration-700 group-hover:scale-[1.05]" />
                    {door.video && <AutoVideo src={VIDEOS[door.video].src} poster={VIDEOS[door.video].poster} className="absolute inset-0 -z-20 size-full object-cover" />}
                    <span aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-t from-night/88 via-night/15 to-transparent" />
                    {door.count && <span className="absolute left-3 top-3 rounded-full bg-night/60 px-2.5 py-1 text-[0.6875rem] font-semibold text-paper backdrop-blur-sm">{door.count}</span>}
                    <span className="font-display text-[1.5rem] leading-none text-paper md:text-[1.9rem]">{door.name}</span>
                    <span className="mt-1.5 inline-flex items-center gap-1.5 text-[0.8125rem] font-semibold text-sun">
                      {door.cta}
                      <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-1" aria-hidden />
                    </span>
                  </Link>
                </Reveal>
              ))}
            </ul>
          </div>

          <ul className="mt-2.5 grid gap-2.5 sm:mt-3 sm:grid-cols-3 sm:gap-3">
            {side.map((door) => (
              <li key={door.key}>
                <Link href={door.href} className="glass group flex items-center gap-3 p-2 pr-3.5">
                  <span className="relative size-12 shrink-0 overflow-hidden rounded-[9px]">
                    <Photo name={door.photo} alt="" fill sizes="48px" className="object-cover" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[0.9375rem] font-semibold leading-tight text-paper">{door.name}</span>
                    {door.note && <span className="mt-0.5 block truncate text-xs text-mist">{door.note}</span>}
                  </span>
                  <ArrowRight className="size-4 shrink-0 text-mist transition-[transform,color] group-hover:translate-x-0.5 group-hover:text-sun" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        </section>

        {/* ── From the mountain to the sea: the places, in a line ── */}
        {destinations.length > 0 && (
          <section aria-labelledby="home-route">
            <div className="column flex items-end justify-between gap-4">
              <h2 id="home-route" className={H2}>
                {t('route.a')} <span className="text-sun">{t('route.b')}</span>
              </h2>
              <Link href={ROUTES.destinations} className={MORE}>
                {t('destinations.viewAll')}
                <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
              </Link>
            </div>
            <div className="column mt-5">
              <Rail
                label={t('destinations.title')}
                prevLabel={c('carousel.previous')}
                nextLabel={c('carousel.next')}
                tone="night"
                itemClassName="w-[11.5rem] sm:w-[13.5rem] xl:w-[15rem]"
                gapClassName="gap-2.5 sm:gap-3"
              >
                {destinations.map((place, index) => (
                  <Link key={place.slug} href={`${ROUTES.destinations}/${place.slug}`} className="glass group block overflow-hidden">
                    <span className="relative block aspect-[4/3] overflow-hidden">
                      {place.heroImageUrl && (
                        <Photo src={place.heroImageUrl} alt={place.heroImageAlt ?? ''} fill sizes="14rem" className="object-cover transition-transform duration-700 group-hover:scale-[1.05]" />
                      )}
                    </span>
                    <span className="block px-3.5 pb-3.5 pt-3">
                      <span className="block text-[0.6875rem] font-semibold tabular-nums text-sun">{String(index + 1).padStart(2, '0')}</span>
                      <span className="mt-0.5 block font-display text-[1.0625rem] leading-tight text-paper">{place.name}</span>
                      {place.region && <span className="mt-1 block truncate text-xs text-mist">{place.region}</span>}
                    </span>
                  </Link>
                ))}
              </Rail>
            </div>
          </section>
        )}

        {/* ── A few trips to start from ── */}
        {featured.length > 0 && (
          <section aria-labelledby="home-trips">
            <div className="column flex items-end justify-between gap-4">
              <h2 id="home-trips" className={H2}>
                {t('trips.a')} <span className="text-sun">{t('trips.b')}</span>
              </h2>
              <Link href={ROUTES.tours} className={MORE}>
                {t('featured.viewAll')}
                <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
              </Link>
            </div>
            <div className="mt-5">
              <TripLine
                label={t('featured.title')}
                items={featured.map((trip) => ({
                  href: `${ROUTES.tours}/${trip.slug}`,
                  title: trip.title,
                  image: trip.heroImageUrl,
                  alt: trip.heroImageAlt ?? '',
                  chip: formatDuration(trip.durationDays, trip.durationNights, locale),
                  sub: trip.destinationNames.slice(0, 2).join(' · '),
                }))}
              />
            </div>
          </section>
        )}

        {/* ── The map ── */}
        {destinations.length > 0 && (
          <section aria-labelledby="home-map" className="column">
            <h2 id="home-map" className={H2}>
              {t('mapTitle.a')} <span className="text-sun">{t('mapTitle.b')}</span>
            </h2>
            <div className="glass mt-4 p-3 sm:p-5">
              <TanzaniaMap
                destinations={destinations}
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

        {/* ── How a trip with us is put together: the line, the way in, then four pictures with one fact each ── */}
        <section aria-labelledby="home-how" className="column">
          <div className="flex flex-col gap-x-10 gap-y-4 md:flex-row md:items-end md:justify-between">
            <h2 id="home-how" className={`${H2} max-w-[24ch]`}>
              {t('how.a')} <span className="text-sun">{t('how.b')}</span>
            </h2>
            <div className="flex shrink-0 flex-col items-start gap-1 md:items-end">
              <Link href={ROUTES.plan} className="group inline-flex min-h-12 items-center gap-3.5 font-display text-[1.75rem] leading-none text-sun on-world sm:text-[2.15rem]">
                {nav('plan')}
                <NudgeArrow />
              </Link>
              {whatsapp && (
                <a href={whatsapp} target="_blank" rel="noopener noreferrer" className={QUIET}>
                  <MessageCircle className="size-4" aria-hidden />
                  {t('how.whatsapp')}
                </a>
              )}
            </div>
          </div>

          <ol className="mt-5 grid grid-cols-2 gap-x-2.5 gap-y-5 sm:gap-x-3 lg:grid-cols-4">
            {HOW.map((step, index) => (
              <Reveal as="li" key={step.key} delay={index * 70}>
                <span className="relative block aspect-[4/3] overflow-hidden rounded-[14px] ring-1 ring-white/10 lg:aspect-[16/11]">
                  <Photo name={step.photo} alt="" fill sizes="(min-width: 1024px) 22rem, 50vw" className="object-cover" />
                </span>
                <span className="mt-3 flex items-baseline gap-2.5 border-t border-white/20 pt-2.5">
                  <span aria-hidden className="font-display text-[1.35rem] leading-none text-sun">{`0${index + 1}`}</span>
                  <span className="text-[0.875rem] font-medium leading-snug text-paper on-world sm:text-[0.9375rem]">{t(`why.items.${step.key}.title`)}</span>
                </span>
              </Reveal>
            ))}
          </ol>
        </section>

        {/* Reviews appear only once real ones have been added in the admin. */}
        {testimonials.items.length > 0 && <Testimonials items={testimonials.items} />}
      </div>
    </>
  );
}
