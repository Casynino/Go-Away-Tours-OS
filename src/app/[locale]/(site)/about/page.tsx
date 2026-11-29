// About: the company story beside a few photographs, what we hold to, the four "how we plan a trip" steps,
// what we arrange, and where the office is. Everything sits straight on the live world in small glass cards.
// Address, hours, phone and email come from Settings; anything not saved there is simply not shown.

import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { ArrowDown, ArrowRight, ArrowUpRight, ChevronDown, MessageCircle } from 'lucide-react';
import { Link } from '@/i18n/navigation';
import type { PhotoName } from '@/lib/media';
import { absoluteUrl, breadcrumbLd, buildMetadata } from '@/lib/seo';
import { getSettings, whatsappLink } from '@/lib/settings';
import { routing } from '@/i18n/routing';
import { JsonLd } from '@/components/seo/JsonLd';
import { PageHero } from '@/components/media/PageHero';
import { Photo } from '@/components/media/Photo';
import { Reveal } from '@/components/motion/Reveal';
import { Breadcrumbs } from '@/components/site/Breadcrumbs';
import { ButtonLink } from '@/components/site/ButtonLink';
import { QuoteBand } from '@/components/site/QuoteBand';
import { ROUTES } from '@/components/site/nav';
import { BeliefQuotes } from '@/components/about/BeliefQuotes';
import { ContactList } from '@/components/about/ContactList';
import { JourneySteps, type JourneyStep } from '@/components/about/JourneySteps';
import { MoshiLocator } from '@/components/about/MoshiLocator';
import { heroBlockSchema, readBlock, storyBlockSchema } from '@/components/about/blocks';
import { H2, LABEL, MORE, QUIET, TwoTone } from '@/components/destinations/world';
import { NudgeArrow } from '@/components/site/NudgeArrow';

type Props = { params: Promise<{ locale: string }> };

const BELIEFS = [
  { key: 'pace', photo: 'elephants-river' },
  { key: 'season', photo: 'wildebeest-crossing' },
  { key: 'polepole', photo: 'kili-trail' },
  { key: 'plain', photo: 'safari-vehicle-road' },
] as const satisfies readonly { key: string; photo: PhotoName }[];

const STEPS = [
  { key: 'inquiry', photo: 'serengeti-acacia-sunset' },
  { key: 'design', photo: 'ngorongoro-view' },
  { key: 'confirm', photo: 'kili-camp-tent' },
  { key: 'travel', photo: 'safari-vehicle-grass' },
] as const satisfies readonly { key: string; photo: PhotoName }[];

const SERVICES = [
  { key: 'safaris', href: ROUTES.safaris, photo: 'lion-pride' },
  { key: 'kilimanjaro', href: ROUTES.kilimanjaro, photo: 'kili-hikers' },
  { key: 'zanzibar', href: ROUTES.zanzibar, photo: 'zanzibar-aerial-boat' },
  { key: 'dayTrips', href: ROUTES.dayTrips, photo: 'manyara-lake' },
  { key: 'culture', href: ROUTES.tours, photo: 'serengeti-balloons' },
  { key: 'tailor', href: ROUTES.plan, photo: 'safari-vehicle-road' },
] as const satisfies readonly { key: string; href: string; photo: PhotoName }[];

const BODY = 'text-[0.9688rem] leading-[1.72] text-sand on-world';

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: 'about' });
  return buildMetadata({ locale, path: '/about', title: t('meta.title'), description: t('meta.description') });
}

export default async function AboutPage({ params }: Props) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  const [t, m, nav, c, settings, heroBlock, storyBlock] = await Promise.all([
    getTranslations('about'),
    getTranslations('meta'),
    getTranslations('nav'),
    getTranslations('common'),
    getSettings(),
    readBlock('about.hero', locale, heroBlockSchema),
    readBlock('about.story', locale, storyBlockSchema),
  ]);
  const { company } = settings;
  const whatsapp = whatsappLink(settings, c('whatsapp.greeting', { name: company.name }));

  const storyParagraphs = storyBlock?.paragraphs ?? [t('story.p1'), t('story.p2'), t('story.p3')];
  const steps: JourneyStep[] = STEPS.map((step, i) => ({
    key: step.key,
    photo: step.photo,
    status: t(`journey.steps.${step.key}.status`),
    title: t(`journey.steps.${step.key}.title`),
    body: t(`journey.steps.${step.key}.body`),
    position: t('journey.position', { current: i + 1, total: STEPS.length }),
  }));

  return (
    <>
      <JsonLd
        data={breadcrumbLd([
          { name: m('breadcrumbHome'), url: absoluteUrl(locale, '/') },
          { name: nav('about'), url: absoluteUrl(locale, '/about') },
        ])}
      />

      <PageHero
        media={
          <div className="grid h-52 grid-cols-[1.3fr_1fr] gap-2.5 sm:h-72 md:h-[20rem] xl:h-[23rem]">
            <span className="relative overflow-hidden rounded-[14px] ring-1 ring-white/10">
              <Photo name="kili-forest" fill priority sizes="(min-width: 768px) 28vw, 55vw" className="object-cover object-[58%_50%]" />
            </span>
            <span className="grid grid-rows-2 gap-2.5">
              <span className="relative overflow-hidden rounded-[14px] ring-1 ring-white/10">
                <Photo name="lionesses-grass" fill sizes="(min-width: 768px) 21vw, 40vw" className="object-cover" />
              </span>
              <span className="relative overflow-hidden rounded-[14px] ring-1 ring-white/10">
                <Photo name="dhow-sunset" fill sizes="(min-width: 768px) 21vw, 40vw" className="object-cover" />
              </span>
            </span>
          </div>
        }
        eyebrow={t('hero.eyebrow')}
        title={heroBlock?.title ?? t('hero.title')}
        intro={heroBlock?.intro ?? t('hero.intro')}
        breadcrumb={<Breadcrumbs items={[{ label: m('breadcrumbHome'), href: '/' }, { label: nav('about') }]} />}
        actions={
          <>
            <ButtonLink href={ROUTES.plan}>
              {nav('plan')}
              <NudgeArrow />
            </ButtonLink>
            <a href="#how-we-plan" className={`${QUIET} group`}>
              {t('journey.eyebrow')}
              <ArrowDown aria-hidden className="size-4 transition-transform group-hover:translate-y-0.5" />
            </a>
          </>
        }
      />

      <div className="space-y-11 pb-2 pt-3 sm:space-y-14 md:pt-5">
        {/* The story, in one panel: the headline on the left, the words beside it. */}
        <section aria-labelledby="story-heading" className="column">
          <div className="glass grid gap-x-12 gap-y-5 p-5 sm:p-7 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] xl:gap-x-16">
            <div className="flex min-w-0 flex-col">
              <p className={LABEL}>{t('story.eyebrow')}</p>
              <h2 id="story-heading" className={`${H2} mt-1.5 max-w-[18ch]`}>
                <TwoTone text={storyBlock?.title ?? t('story.title')} />
              </h2>
              {company.tagline && <p className="mt-4 font-script text-[1.35rem] leading-none text-sun">{company.tagline}</p>}
              <Link href={ROUTES.team} className={`${QUIET} group mt-3 self-start max-lg:hidden lg:mt-auto`}>
                {t('story.teamLink')}
                <ArrowRight aria-hidden className="size-4 transition-transform group-hover:translate-x-0.5" />
              </Link>
            </div>
            <div className="min-w-0">
              <div className={`${BODY} max-w-[72ch] space-y-3.5`}>
                {storyParagraphs.map((paragraph, i) => (
                  // On phones only the opening paragraph is set out; the rest waits behind "Read the rest" below.
                  <p key={i} className={i === 0 ? undefined : 'max-md:hidden'}>
                    {paragraph}
                  </p>
                ))}
              </div>
              {storyParagraphs.length > 1 && (
                <details className="group/more md:hidden">
                  <summary className="flex min-h-11 cursor-pointer list-none items-center gap-1.5 text-[0.875rem] font-semibold text-sun group-open/more:hidden [&::-webkit-details-marker]:hidden">
                    {t('story.more')}
                    <ChevronDown aria-hidden className="size-4" />
                  </summary>
                  <div className={`${BODY} rise-in space-y-3.5 pt-3.5`}>
                    {storyParagraphs.slice(1).map((paragraph, i) => (
                      <p key={i}>{paragraph}</p>
                    ))}
                  </div>
                </details>
              )}
              {/* Under the words on phones and tablets, where the columns stack. */}
              <Link href={ROUTES.team} className={`${QUIET} group mt-2 lg:hidden`}>
                {t('story.teamLink')}
                <ArrowRight aria-hidden className="size-4 transition-transform group-hover:translate-x-0.5" />
              </Link>
            </div>
          </div>
        </section>

        {/* What we hold to: four small cards. */}
        <section aria-labelledby="beliefs-heading" className="column">
          <div className="grid gap-x-10 gap-y-1.5 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:items-end">
            <h2 id="beliefs-heading" className={H2}>
              <TwoTone text={t('beliefs.title')} />
            </h2>
            <p className="text-[0.9375rem] leading-relaxed text-paper/85 on-world md:justify-self-end md:text-right">{t('beliefs.intro')}</p>
          </div>
          <BeliefQuotes
            className="mt-4"
            label={t('beliefs.title')}
            beliefs={BELIEFS.map((belief) => ({
              key: belief.key,
              photo: belief.photo,
              title: t(`beliefs.items.${belief.key}.title`),
              body: t(`beliefs.items.${belief.key}.body`),
            }))}
          />
        </section>

        {/* How we plan a trip: the four steps in one glass panel. */}
        <section id="how-we-plan" aria-labelledby="journey-heading" className="column scroll-mt-20">
          <div className="flex items-end justify-between gap-4">
            <h2 id="journey-heading" className={H2}>
              <TwoTone text={t('journey.title')} />
            </h2>
            <Link href={ROUTES.plan} className={`${MORE} max-md:hidden`}>
              {t('journey.cta')}
              <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
            </Link>
          </div>
          <p className="mt-1.5 max-w-xl text-[0.9375rem] leading-relaxed text-paper/85 on-world">{t('journey.intro')}</p>
          <div className="glass mt-4 p-3 sm:p-4">
            <JourneySteps steps={steps} notice={t('journey.notice')} />
          </div>
          <div className="mt-3 md:hidden">
            <ButtonLink href={ROUTES.plan} fullOnPhone>
              {t('journey.cta')}
              <NudgeArrow />
            </ButtonLink>
          </div>
        </section>

        {/* What we arrange: six small photo cards. */}
        <section aria-labelledby="arrange-heading" className="column">
          <div className="grid gap-x-10 gap-y-1.5 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:items-end">
            <h2 id="arrange-heading" className={H2}>
              <TwoTone text={t('arrange.title')} />
            </h2>
            <p className="text-[0.9375rem] leading-relaxed text-paper/85 on-world md:justify-self-end md:text-right">{t('arrange.intro')}</p>
          </div>
          <ul aria-label={t('arrange.label')} className="mt-4 grid grid-cols-2 gap-2.5 sm:gap-3 md:grid-cols-3 2xl:grid-cols-6">
            {SERVICES.map((service, i) => (
              <Reveal as="li" key={service.key} delay={(i % 3) * 60}>
                <Link
                  href={service.href}
                  className="group relative isolate flex h-40 flex-col justify-end overflow-hidden rounded-[14px] p-3.5 ring-1 ring-white/10 sm:h-48 sm:p-4 2xl:h-56"
                >
                  <Photo
                    name={service.photo}
                    alt=""
                    fill
                    quality={60}
                    sizes="(min-width: 1536px) 15vw, (min-width: 768px) 30vw, 46vw"
                    className="-z-20 object-cover transition-transform duration-700 group-hover:scale-[1.05] motion-reduce:transition-none"
                  />
                  <span aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-t from-night/92 via-night/35 to-transparent" />
                  <h3 className="flex items-center justify-between gap-2 font-display text-[1.0625rem] leading-tight text-paper sm:text-[1.1875rem]">
                    {t(`arrange.items.${service.key}.title`)}
                    <ArrowUpRight aria-hidden className="size-4 shrink-0 text-sun transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 max-sm:hidden" />
                  </h3>
                  <p className="mt-1 line-clamp-2 text-[0.8125rem] leading-snug text-paper/80 max-sm:hidden">{t(`arrange.items.${service.key}.body`)}</p>
                </Link>
              </Reveal>
            ))}
          </ul>
        </section>

        {/* Where we are: details come from Settings; anything not saved there is simply not shown. */}
        <section aria-labelledby="where-heading" className="column">
          <div className="glass grid gap-x-7 gap-y-4 p-3 sm:p-4 md:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
            <div className="relative aspect-[16/10] overflow-hidden rounded-[10px] bg-night/45 md:aspect-auto md:min-h-[17rem]">
              <MoshiLocator label={t('where.mapLabel')} townLabel={t('where.moshi')} note={t('where.note')} className="absolute inset-0" />
            </div>
            <div className="flex min-w-0 flex-col justify-center px-1 pb-1 md:py-2 md:pr-3">
              <p className={LABEL}>{t('where.eyebrow')}</p>
              <h2 id="where-heading" className="mt-1.5 font-display text-[1.6rem] leading-[1.1] text-paper sm:text-[1.9rem]">
                <TwoTone text={t('where.title')} />
              </h2>
              <p className="mt-2 max-w-[60ch] text-[0.9063rem] leading-relaxed text-sand/90">{t('where.body')}</p>
              <ContactList
                company={company}
                className="mt-4"
                labels={{ address: t('where.address'), hours: t('where.hours'), phone: t('where.phone'), email: t('where.email') }}
              />
              <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-1 border-t border-white/10 pt-4">
                <ButtonLink href={ROUTES.contact}>{t('where.contactCta')}</ButtonLink>
                {whatsapp && (
                  <a href={whatsapp} target="_blank" rel="noopener noreferrer" className={QUIET}>
                    <MessageCircle className="size-4" aria-hidden />
                    {c('whatsapp.label')}
                  </a>
                )}
                <Link href={ROUTES.team} className={QUIET}>
                  {t('where.teamCta')}
                </Link>
              </div>
            </div>
          </div>
        </section>
      </div>

      <QuoteBand photo="zebras-plain" eyebrow={t('windows.karibu')} title={t('windows.welcome')} />
    </>
  );
}
