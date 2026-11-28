import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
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
        clips={['savannah-aerial', 'giraffe', 'zebras']}
        portraitClip="elephant-portrait"
        pauseLabel={c('video.pause')}
        playLabel={c('video.play')}
        eyebrow={t('hero.eyebrow')}
        title={heroBlock?.title ?? t('hero.title')}
        intro={heroBlock?.intro ?? t('hero.intro')}
        note={t('hero.note')}
        breadcrumb={<Breadcrumbs items={[{ label: m('breadcrumbHome'), href: '/' }, { label: nav('about') }]} />}
        actions={
          <>
            <ButtonLink href={ROUTES.plan}>{nav('plan')}</ButtonLink>
            <a href="#how-we-plan" className={buttonClass('secondary')}>
              {t('journey.eyebrow')}
            </a>
          </>
        }
      />

      {/* Story: an overlapping pair of photographs beside the text. */}
      <Section tone="paper" labelledBy="story-heading">
        <div className="grid gap-x-12 gap-y-12 lg:grid-cols-12 lg:items-center">
          <div className="relative pb-14 pr-[12%] sm:pb-20 lg:col-span-6">
            <RevealImage from="left" className="aspect-[4/5] rounded-[14px]">
              <Photo name="kili-forest" fill sizes="(min-width: 1024px) 42vw, 82vw" className="object-[58%_50%]" />
            </RevealImage>
            <div className="absolute bottom-0 right-0 w-[54%]">
              <Parallax speed={0.05}>
                <RevealImage from="bottom" delay={260} className="aspect-[4/3] rounded-[14px] border-[6px] border-paper">
                  <Photo name="lionesses-grass" fill sizes="(min-width: 1024px) 24vw, 48vw" />
                </RevealImage>
              </Parallax>
            </div>
            {company.tagline && (
              <p className="absolute bottom-2 left-1 max-w-[42%] -rotate-3 font-script text-[1.45rem] leading-[1.05] text-teal sm:bottom-5 sm:text-[1.8rem]">
                {company.tagline}
              </p>
            )}
          </div>

          <div className="lg:col-span-5 lg:col-start-8">
            <SectionHeading
              id="story-heading"
              tone="paper"
              eyebrow={t('story.eyebrow')}
              title={storyBlock?.title ?? t('story.title')}
            />
            <div className="mt-6 space-y-5 text-[1.0625rem] leading-relaxed text-ink/80">
              {storyParagraphs.map((paragraph, i) => (
                <Reveal as="p" key={i} delay={i * 80} className={cn(i === 0 && 'text-[1.2rem] text-ink')}>
                  {paragraph}
                </Reveal>
              ))}
            </div>
            <Link
              href={ROUTES.team}
              className="group/link mt-7 inline-flex min-h-11 items-center gap-2 border-b border-teal/40 pb-0.5 font-semibold text-teal transition-colors hover:border-teal"
            >
              {t('story.teamLink')}
              <ArrowRight aria-hidden className="size-4 transition-transform duration-300 group-hover/link:translate-x-1" />
            </Link>
          </div>
        </div>
      </Section>

      {/* Beliefs: one large statement at a time over a pinned photograph that changes with it. */}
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
      <Section tone="sand" id="how-we-plan" labelledBy="journey-heading" className="scroll-mt-16">
        <SectionHeading
          id="journey-heading"
          tone="paper"
          align="split"
          eyebrow={t('journey.eyebrow')}
          title={t('journey.title')}
          intro={t('journey.intro')}
        />
        <JourneySteps steps={steps} notice={t('journey.notice')} className="mt-10 lg:mt-14" />
        <div className="mt-10 lg:mt-12 lg:pl-[calc(41.666%+1.5rem)]">
          <ButtonLink href={ROUTES.plan} tone="paper">
            {t('journey.cta')}
            <ArrowRight aria-hidden className="size-4" />
          </ButtonLink>
        </div>
      </Section>

      {/* What we arrange: a swipe row on phones, an uneven photo grid from tablets up. */}
      <Section tone="night" labelledBy="arrange-heading">
        <SectionHeading
          id="arrange-heading"
          align="split"
          eyebrow={t('arrange.eyebrow')}
          title={t('arrange.title')}
          intro={t('arrange.intro')}
        />
        <Reveal className="mt-10 lg:mt-14">
          <ul
            aria-label={t('arrange.label')}
            className="rail-track -mx-4 flex snap-x snap-mandatory scroll-px-4 gap-4 overflow-x-auto px-4 md:mx-0 md:grid md:auto-rows-[14.5rem] md:grid-cols-12 md:gap-5 md:overflow-visible md:px-0 lg:auto-rows-[16.5rem]"
          >
            {SERVICES.map((service, i) => (
              <li
                key={service.key}
                className={cn(
                  'group/tile relative isolate aspect-[4/5] w-[78%] shrink-0 snap-start overflow-hidden rounded-[14px] bg-deep sm:w-[46%] md:aspect-auto md:w-auto',
                  service.span,
                )}
              >
                <Photo
                  name={service.photo}
                  alt=""
                  fill
                  quality={60}
                  sizes={i === 0 ? '(min-width: 768px) 56vw, 78vw' : '(min-width: 768px) 40vw, 78vw'}
                  className="-z-20 transition-transform duration-700 ease-out-soft group-hover/tile:scale-[1.04] motion-reduce:transition-none"
                />
                <div aria-hidden className="card-scrim absolute inset-0 -z-10" />
                <Link href={service.href} className="absolute inset-0 flex flex-col justify-end p-5 -outline-offset-4 lg:p-7">
                  <span
                    aria-hidden
                    className="absolute right-4 top-4 grid size-10 place-items-center rounded-[10px] border border-paper/35 text-paper transition-colors group-hover/tile:border-sun group-hover/tile:bg-sun group-hover/tile:text-night lg:right-5 lg:top-5"
                  >
                    <ArrowUpRight className="size-5" strokeWidth={1.5} />
                  </span>
                  <h3 className={cn('leading-tight text-paper', i === 0 ? 'text-[clamp(1.7rem,3.4vw,2.75rem)]' : 'text-[1.6rem]')}>
                    {t(`arrange.items.${service.key}.title`)}
                  </h3>
                  <p className="mt-2 max-w-[36ch] text-[0.95rem] leading-snug text-sand/90 transition-transform duration-500 ease-out-soft group-hover/tile:-translate-y-1 motion-reduce:transition-none">
                    {t(`arrange.items.${service.key}.body`)}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        </Reveal>
      </Section>

      {/* Where we are: details come from Settings; anything not saved there is simply not shown. */}
      <Section tone="paper" labelledBy="where-heading">
        <div className="grid gap-x-12 gap-y-12 lg:grid-cols-12 lg:items-center">
          <Reveal className="lg:col-span-6">
            <div className="relative isolate overflow-hidden rounded-[14px] bg-deep">
              <div aria-hidden className="contour-lines-light absolute inset-0 -z-10" />
              <MoshiLocator label={t('where.mapLabel')} townLabel={t('where.moshi')} note={t('where.note')} />
            </div>
          </Reveal>

          <div className="lg:col-span-5 lg:col-start-8">
            <SectionHeading id="where-heading" tone="paper" eyebrow={t('where.eyebrow')} title={t('where.title')} intro={t('where.body')} />
            <ContactList
              company={company}
              className="mt-8"
              labels={{ address: t('where.address'), hours: t('where.hours'), phone: t('where.phone'), email: t('where.email') }}
            />
            <div className="mt-8 flex flex-wrap items-center gap-3">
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
