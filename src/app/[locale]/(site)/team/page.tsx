import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { notFound } from 'next/navigation';
import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Binoculars, Headset, Mountain, PenLine } from 'lucide-react';
import { listTeam } from '@/lib/catalog';
import { absoluteUrl, breadcrumbLd, buildMetadata } from '@/lib/seo';
import { getSettings } from '@/lib/settings';
import { cn } from '@/lib/cn';
import { routing } from '@/i18n/routing';
import { JsonLd } from '@/components/seo/JsonLd';
import { PageHero } from '@/components/media/PageHero';
import { Photo } from '@/components/media/Photo';
import { Reveal } from '@/components/motion/Reveal';
import { RevealImage } from '@/components/motion/RevealImage';
import { Breadcrumbs } from '@/components/site/Breadcrumbs';
import { ButtonLink } from '@/components/site/ButtonLink';
import { QuoteBand } from '@/components/site/QuoteBand';
import { Section } from '@/components/site/Section';
import { SectionHeading } from '@/components/site/SectionHeading';
import { WhatsAppButton } from '@/components/site/WhatsAppButton';
import { ROUTES } from '@/components/site/nav';
import { ContactList } from '@/components/about/ContactList';
import { TeamMemberCard } from '@/components/about/TeamMemberCard';

type Props = { params: Promise<{ locale: string }> };

// Roles, not people: this describes who a traveller deals with and holds no names.
const ROLES: readonly { key: 'planner' | 'guide' | 'crew' | 'office'; icon: ReactNode }[] = [
  { key: 'planner', icon: <PenLine /> },
  { key: 'guide', icon: <Binoculars /> },
  { key: 'crew', icon: <Mountain /> },
  { key: 'office', icon: <Headset /> },
];

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: 'about' });
  return buildMetadata({ locale, path: '/team', title: t('team.meta.title'), description: t('team.meta.description') });
}

export default async function TeamPage({ params }: Props) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  const [t, w, m, nav, settings, members] = await Promise.all([
    getTranslations('about.team'),
    getTranslations('about.where'),
    getTranslations('meta'),
    getTranslations('nav'),
    getSettings(),
    listTeam(),
  ]);

  return (
    <>
      <JsonLd
        data={breadcrumbLd([
          { name: m('breadcrumbHome'), url: absoluteUrl(locale, '/') },
          { name: nav('about'), url: absoluteUrl(locale, '/about') },
          { name: nav('team'), url: absoluteUrl(locale, '/team') },
        ])}
      />

      <PageHero
        photo="jeep-buffalo-herd"
        eyebrow={t('hero.eyebrow')}
        title={t('hero.title')}
        intro={t('hero.intro')}
        note={t('hero.note')}
        breadcrumb={
          <Breadcrumbs
            items={[{ label: m('breadcrumbHome'), href: '/' }, { label: nav('about'), href: ROUTES.about }, { label: nav('team') }]}
          />
        }
      />

      {members.length > 0 ? (
        <Section tone="paper" labelledBy="team-heading">
          <SectionHeading id="team-heading" tone="paper" eyebrow={t('grid.eyebrow')} title={t('grid.title')} />
          <ul aria-label={t('grid.label')} className="mt-10 grid gap-x-6 gap-y-8 sm:grid-cols-2 sm:gap-y-12 lg:mt-14 lg:grid-cols-3 lg:gap-x-8">
            {members.map((member, i) => (
              // The middle column sits lower on wide screens, so the grid reads as a wall of portraits, not a table.
              <Reveal as="li" key={member.id} delay={(i % 3) * 90} className={cn(i % 3 === 1 && 'lg:mt-14')}>
                <TeamMemberCard member={member} photoAlt={t('grid.photoAlt', { name: member.name })} />
              </Reveal>
            ))}
          </ul>
        </Section>
      ) : (
        <Section tone="paper" labelledBy="team-heading">
          <div className="grid gap-x-12 gap-y-10 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-6">
              <SectionHeading
                id="team-heading"
                tone="paper"
                eyebrow={t('empty.eyebrow')}
                title={t('empty.title')}
                intro={t('empty.body')}
              />
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <ButtonLink href={ROUTES.contact} tone="paper">
                  {t('reach.contactCta')}
                </ButtonLink>
                <ButtonLink href={ROUTES.about} variant="secondary" tone="paper">
                  {t('reach.aboutCta')}
                </ButtonLink>
              </div>
            </div>
            <div className="relative lg:col-span-5 lg:col-start-8">
              <RevealImage from="right" className="aspect-[5/4] rounded-[14px] lg:aspect-[4/5]">
                <Photo name="kili-zebras" fill sizes="(min-width: 1024px) 38vw, 92vw" />
              </RevealImage>
              <p className="absolute -bottom-4 left-4 -rotate-3 rounded-[10px] bg-paper px-4 py-2 font-script text-[1.6rem] leading-none text-teal lg:-left-8">
                {t('empty.note')}
              </p>
            </div>
          </div>
        </Section>
      )}

      {/* Who you will deal with: true whether or not portraits are published. */}
      <Section tone="deep" labelledBy="roles-heading">
        <div className="grid gap-x-12 gap-y-10 lg:grid-cols-12">
          <div className="lg:sticky lg:top-28 lg:col-span-4 lg:self-start">
            <SectionHeading id="roles-heading" eyebrow={t('roles.eyebrow')} title={t('roles.title')} intro={t('roles.intro')} />
          </div>
          {/* A swipe row on phones keeps the page short; a ruled two-column list from sm up. */}
          <Reveal className="min-w-0 lg:col-span-7 lg:col-start-6">
            <ul className="rail-track -mx-4 flex snap-x snap-mandatory scroll-px-4 gap-8 overflow-x-auto px-4 sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-x-10 sm:gap-y-0 sm:overflow-visible sm:px-0">
              {ROLES.map((role) => (
                <li key={role.key} className="hairline w-[78%] shrink-0 snap-start border-t py-6 sm:w-auto md:py-8">
                  <span aria-hidden className="text-sun [&>svg]:size-6 [&>svg]:stroke-[1.5]">
                    {role.icon}
                  </span>
                  <h3 className="mt-4 text-[1.5rem] leading-tight text-paper">{t(`roles.items.${role.key}.title`)}</h3>
                  <p className="mt-2 leading-relaxed text-mist">{t(`roles.items.${role.key}.body`)}</p>
                </li>
              ))}
            </ul>
          </Reveal>
        </div>
      </Section>

      <Section tone="sand" labelledBy="reach-heading" space="md">
        <div className="grid gap-x-12 gap-y-8 lg:grid-cols-12 lg:items-start">
          <div className="lg:col-span-5">
            <SectionHeading id="reach-heading" tone="paper" eyebrow={t('reach.eyebrow')} title={t('reach.title')} intro={t('reach.body')} />
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <ButtonLink href={ROUTES.contact} tone="paper">
                {t('reach.contactCta')}
              </ButtonLink>
              <WhatsAppButton variant="inline" tone="paper" />
            </div>
          </div>
          <ContactList
            company={settings.company}
            className="lg:col-span-6 lg:col-start-7"
            labels={{ address: w('address'), hours: w('hours'), phone: w('phone'), email: w('email') }}
          />
        </div>
      </Section>

      <QuoteBand photo="giraffes-balloon" />
    </>
  );
}
