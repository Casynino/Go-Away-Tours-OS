import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { ArrowRight, ArrowUpRight, ChevronDown } from 'lucide-react';
import { Link } from '@/i18n/navigation';
import type { PhotoName } from '@/lib/media';
import { absoluteUrl, breadcrumbLd, buildMetadata } from '@/lib/seo';
import { getSettings } from '@/lib/settings';
import { cn } from '@/lib/cn';
import { routing } from '@/i18n/routing';
import { buttonClass } from '@/components/ui/Button';
import { JsonLd } from '@/components/seo/JsonLd';
import { PageHero } from '@/components/media/PageHero';
import { Photo } from '@/components/media/Photo';
import { Parallax } from '@/components/motion/Parallax';
import { Reveal } from '@/components/motion/Reveal';
import { RevealImage } from '@/components/motion/RevealImage';
import { Breadcrumbs } from '@/components/site/Breadcrumbs';
import { ButtonLink } from '@/components/site/ButtonLink';
import { QuoteBand } from '@/components/site/QuoteBand';
import { Section } from '@/components/site/Section';
import { SectionHeading } from '@/components/site/SectionHeading';
import { WhatsAppButton } from '@/components/site/WhatsAppButton';
import { ROUTES } from '@/components/site/nav';
import { BeliefQuotes } from '@/components/about/BeliefQuotes';
import { ContactList } from '@/components/about/ContactList';
import { JourneySteps, type JourneyStep } from '@/components/about/JourneySteps';
import { MoshiLocator } from '@/components/about/MoshiLocator';
import { heroBlockSchema, readBlock, storyBlockSchema } from '@/components/about/blocks';

type Props = { params: Promise<{ locale: string }> };

// An outlined button on ivory, for the plain <a> beside the hero's ButtonLink.
const INK_BUTTON = '!rounded-full !border-ink/20 !text-ink hover:!border-ink/50 hover:!bg-ink/5';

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

// The first tile is the large one; the grid is 12 columns from md.
const SERVICES = [
  { key: 'safaris', href: ROUTES.safaris, photo: 'lion-pride', span: 'md:col-span-7 md:row-span-2' },
  { key: 'kilimanjaro', href: ROUTES.kilimanjaro, photo: 'kili-hikers', span: 'md:col-span-5' },
  { key: 'zanzibar', href: ROUTES.zanzibar, photo: 'zanzibar-aerial-boat', span: 'md:col-span-5' },
  { key: 'dayTrips', href: ROUTES.dayTrips, photo: 'manyara-lake', span: 'md:col-span-4' },
  { key: 'culture', href: ROUTES.tours, photo: 'serengeti-balloons', span: 'md:col-span-4' },
  { key: 'tailor', href: ROUTES.plan, photo: 'safari-vehicle-road', span: 'md:col-span-4' },
] as const satisfies readonly { key: string; href: string; photo: PhotoName; span: string }[];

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
        size="tall"
        panel="sheet"
        clips={['savannah-aerial', 'giraffe', 'zebras']}
        portraitClip="elephant-portrait"
        pauseLabel={c('video.pause')}
        playLabel={c('video.play')}
        eyebrow={t('hero.eyebrow')}
        title={heroBlock?.title ?? t('hero.title')}
        intro={heroBlock?.intro ?? t('hero.intro')}
        note={t('hero.note')}
        breadcrumb={<Breadcrumbs tone="night" items={[{ label: m('breadcrumbHome'), href: '/' }, { label: nav('about') }]} />}
        actions={
          <>
            <ButtonLink href={ROUTES.plan} fullOnPhone>
              {nav('plan')}
            </ButtonLink>
            <a href="#how-we-plan" className={buttonClass('secondary', 'md', cn(INK_BUTTON, 'max-md:hidden'))}>
              {t('journey.eyebrow')}
            </a>
          </>
        }
      />

      {/* Story: an overlapping pair of photographs beside the text. */}
      <Section labelledBy="story-heading">
        <div className="grid gap-x-12 gap-y-7 lg:grid-cols-12 lg:items-center">
          <div className="relative pb-14 pr-[14%] sm:pb-24 lg:col-span-6">
            <RevealImage from="left" className="aspect-[5/4] rounded-[20px] sm:aspect-[4/3] md:rounded-card lg:aspect-[4/5]">
              <Photo name="kili-forest" fill sizes="(min-width: 1024px) 42vw, 82vw" className="object-[58%_50%]" />
            </RevealImage>
            <div className="absolute bottom-0 right-0 w-[46%] sm:w-[42%] lg:w-[52%]">
              <Parallax speed={0.05}>
                <RevealImage from="bottom" delay={260} className="aspect-[4/3] rounded-[16px] border-4 border-paper shadow-card md:rounded-[20px] md:border-[6px]">
                  <Photo name="lionesses-grass" fill sizes="(min-width: 1024px) 24vw, 44vw" />
                </RevealImage>
              </Parallax>
            </div>
            {company.tagline && (
              <p className="absolute bottom-0 left-1 max-w-[46%] -rotate-3 font-script text-[1.3rem] leading-[1.05] text-teal sm:bottom-4 sm:text-[1.8rem]">
                {company.tagline}
              </p>
            )}
          </div>

          <div className="lg:col-span-5 lg:col-start-8">
            <SectionHeading id="story-heading" eyebrow={t('story.eyebrow')} title={storyBlock?.title ?? t('story.title')} />
            <div className="mt-4 space-y-4 leading-relaxed text-ink/75 md:mt-6 md:space-y-5 md:text-[1.0625rem]">
              {storyParagraphs.map((paragraph, i) => (
                // On phones only the opening paragraph is set out; the rest waits behind "Read the rest" below.
                <Reveal as="p" key={i} delay={i * 80} className={i === 0 ? 'text-[1.125rem] leading-[1.6] text-ink md:text-[1.2rem]' : 'max-md:hidden'}>
                  {paragraph}
                </Reveal>
              ))}
            </div>
            {storyParagraphs.length > 1 && (
              <details className="group/more md:hidden">
                <summary className="flex min-h-11 cursor-pointer list-none items-center gap-1.5 font-semibold text-teal group-open/more:hidden [&::-webkit-details-marker]:hidden">
                  {t('story.more')}
                  <ChevronDown aria-hidden className="size-4" />
                </summary>
                <div className="rise-in space-y-4 pt-4 leading-relaxed text-ink/75">
                  {storyParagraphs.slice(1).map((paragraph, i) => (
                    <p key={i}>{paragraph}</p>
                  ))}
                </div>
              </details>
            )}
            <Link
              href={ROUTES.team}
              className="group/link mt-1 inline-flex min-h-11 items-center gap-2 font-semibold text-teal transition-colors hover:text-forest md:mt-7"
            >
              {t('story.teamLink')}
              <ArrowRight aria-hidden className="size-4 transition-transform duration-300 group-hover/link:translate-x-1" />
            </Link>
          </div>
        </div>
      </Section>

      <Section tone="window">{t('windows.welcome')}</Section>

      {/* Beliefs: a rail of photo cards that runs off the edge of the sheet. */}
      <BeliefQuotes
        headingId="beliefs-heading"
        heading={
          <SectionHeading
            id="beliefs-heading"
            eyebrow={t('beliefs.eyebrow')}
            title={t('beliefs.title')}
            intro={t('beliefs.intro')}
            note={t('beliefs.note')}
          />
        }
        beliefs={BELIEFS.map((belief) => ({
          key: belief.key,
          photo: belief.photo,
          title: t(`beliefs.items.${belief.key}.title`),
          body: t(`beliefs.items.${belief.key}.body`),
        }))}
        labels={{ list: t('beliefs.title'), previous: c('carousel.previous'), next: c('carousel.next') }}
      />

      {/* How we plan a trip */}
      <Section id="how-we-plan" labelledBy="journey-heading" className="scroll-mt-16">
        <SectionHeading id="journey-heading" align="split" eyebrow={t('journey.eyebrow')} title={t('journey.title')} intro={t('journey.intro')} />
        <JourneySteps steps={steps} notice={t('journey.notice')} className="mt-6 md:mt-10 lg:mt-14" />
        <div className="mt-6 md:mt-9 lg:pl-[calc(41.666%+3.25rem)]">
          <ButtonLink href={ROUTES.plan} tone="paper" fullOnPhone>
            {t('journey.cta')}
            <ArrowRight aria-hidden className="size-4" />
          </ButtonLink>
        </div>
      </Section>

      {/* What we arrange: a swipe row on phones, an uneven photo grid from tablets up. */}
      <Section tone="sheet-sand" labelledBy="arrange-heading">
        <SectionHeading id="arrange-heading" align="split" eyebrow={t('arrange.eyebrow')} title={t('arrange.title')} intro={t('arrange.intro')} />
        <Reveal className="mt-5 md:mt-10 lg:mt-12">
          <ul
            aria-label={t('arrange.label')}
            className="rail-track -mx-4 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-1 md:mx-0 md:grid md:auto-rows-[13.5rem] md:grid-cols-12 md:gap-4 md:overflow-visible md:px-0 md:pb-0 lg:auto-rows-[15.5rem] lg:gap-5"
          >
            {SERVICES.map((service, i) => (
              <li
                key={service.key}
                className={cn(
                  'group/tile relative isolate aspect-[4/5] w-[58%] shrink-0 snap-start overflow-hidden rounded-[20px] bg-deep shadow-card sm:w-[38%] md:aspect-auto md:w-auto md:rounded-card',
                  service.span,
                )}
              >
                <Photo
                  name={service.photo}
                  alt=""
                  fill
                  quality={60}
                  sizes={i === 0 ? '(min-width: 768px) 56vw, 58vw' : '(min-width: 768px) 40vw, 58vw'}
                  className="-z-20 transition-transform duration-700 ease-out-soft group-hover/tile:scale-[1.04] motion-reduce:transition-none"
                />
                <div aria-hidden className="absolute inset-x-0 bottom-0 -z-10 h-[72%] bg-linear-to-t from-night/90 via-night/45 via-[48%] to-transparent" />
                <Link href={service.href} className="absolute inset-0 flex flex-col justify-end p-4 -outline-offset-4 md:p-5 lg:p-6">
                  <h3
                    className={cn(
                      'flex items-center gap-2 leading-tight text-paper',
                      i === 0 ? 'text-[1.3rem] md:text-[clamp(1.7rem,3vw,2.5rem)]' : 'text-[1.3rem] md:text-[1.45rem]',
                    )}
                  >
                    {t(`arrange.items.${service.key}.title`)}
                    <ArrowUpRight
                      aria-hidden
                      strokeWidth={1.75}
                      className="size-[1.125rem] shrink-0 text-sun transition-transform duration-300 group-hover/tile:-translate-y-0.5 group-hover/tile:translate-x-0.5 max-md:hidden"
                    />
                  </h3>
                  <p className="mt-1.5 max-w-[36ch] text-[0.875rem] leading-snug text-paper/85 max-md:line-clamp-2 md:text-[0.95rem]">
                    {t(`arrange.items.${service.key}.body`)}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        </Reveal>
      </Section>

      <Section tone="window">{t('windows.karibu')}</Section>

      {/* Where we are: details come from Settings; anything not saved there is simply not shown. */}
      <Section labelledBy="where-heading">
        <div className="grid gap-x-12 gap-y-5 lg:grid-cols-12 lg:gap-y-0">
          <div className="lg:col-span-5 lg:col-start-8 lg:row-start-1 lg:self-end">
            <SectionHeading id="where-heading" eyebrow={t('where.eyebrow')} title={t('where.title')} intro={t('where.body')} />
          </div>

          <Reveal className="lg:col-span-6 lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:self-center">
            <div className="relative isolate aspect-[4/3] overflow-hidden rounded-[20px] border border-ink/8 bg-[color-mix(in_oklab,var(--color-sand)_55%,var(--color-paper))] md:aspect-[16/10] md:rounded-card lg:aspect-[5/4]">
              <div aria-hidden className="contour-lines absolute inset-0 -z-10" />
              <MoshiLocator label={t('where.mapLabel')} townLabel={t('where.moshi')} note={t('where.note')} />
            </div>
          </Reveal>

          <div className="lg:col-span-5 lg:col-start-8 lg:row-start-2 lg:self-start lg:pt-8">
            <ContactList
              company={company}
              labels={{ address: t('where.address'), hours: t('where.hours'), phone: t('where.phone'), email: t('where.email') }}
            />
            <div className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-2 md:mt-8">
              <ButtonLink href={ROUTES.contact} tone="paper">
                {t('where.contactCta')}
              </ButtonLink>
              <WhatsAppButton variant="inline" tone="paper" />
              <ButtonLink href={ROUTES.team} variant="ghost" tone="paper">
                {t('where.teamCta')}
              </ButtonLink>
            </div>
          </div>
        </div>
      </Section>

      <QuoteBand photo="zebras-plain" />
    </>
  );
}
