import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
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
const ROLES = ['planner', 'guide', 'crew', 'office'] as const;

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
        panel="sheet"
        photo="jeep-buffalo-herd"
        eyebrow={t('hero.eyebrow')}
        title={t('hero.title')}
        intro={t('hero.intro')}
        note={t('hero.note')}
        breadcrumb={
          <Breadcrumbs
            tone="night"
            items={[{ label: m('breadcrumbHome'), href: '/' }, { label: nav('about'), href: ROUTES.about }, { label: nav('team') }]}
          />
        }
      />

      {members.length > 0 ? (
        <Section labelledBy="team-heading">
          <SectionHeading id="team-heading" eyebrow={t('grid.eyebrow')} title={t('grid.title')} />
          <ul aria-label={t('grid.label')} className="mt-5 grid gap-x-5 gap-y-5 sm:grid-cols-2 sm:gap-y-10 md:mt-10 lg:mt-12 lg:grid-cols-3 lg:gap-x-8">
            {members.map((member, i) => (
              // The middle column sits lower on wide screens, so the grid reads as a wall of portraits, not a table.
              <Reveal as="li" key={member.id} delay={(i % 3) * 90} className={cn(i % 3 === 1 && 'lg:mt-14')}>
                <TeamMemberCard member={member} photoAlt={t('grid.photoAlt', { name: member.name })} />
              </Reveal>
            ))}
          </ul>
        </Section>
      ) : (
        <Section labelledBy="team-heading">
          <div className="grid gap-x-12 gap-y-6 lg:grid-cols-12 lg:items-center">
            <div className="relative lg:order-last lg:col-span-5 lg:col-start-8">
              <RevealImage from="right" className="aspect-[16/10] rounded-[20px] md:rounded-card lg:aspect-[4/5]">
                <Photo name="kili-zebras" fill sizes="(min-width: 1024px) 38vw, 92vw" />
              </RevealImage>
              <p className="absolute -bottom-3 left-4 -rotate-3 rounded-full bg-paper px-4 py-1.5 font-script text-[1.35rem] leading-none text-teal shadow-card md:text-[1.6rem] lg:-left-8 lg:bottom-8">
                {t('empty.note')}
              </p>
            </div>
            <div className="lg:col-span-6">
              <SectionHeading id="team-heading" eyebrow={t('empty.eyebrow')} title={t('empty.title')} intro={t('empty.body')} />
              <div className="mt-6 flex flex-wrap items-center gap-3 md:mt-8">
                <ButtonLink href={ROUTES.contact} tone="paper">
                  {t('reach.contactCta')}
                </ButtonLink>
                <ButtonLink href={ROUTES.about} variant="secondary" tone="paper">
                  {t('reach.aboutCta')}
                </ButtonLink>
              </div>
            </div>
          </div>
        </Section>
      )}

      <Section tone="window">{t('window')}</Section>

      {/* Who you will deal with: true whether or not portraits are published. */}
      <Section tone="sheet-sand" labelledBy="roles-heading">
        <div className="grid gap-x-12 gap-y-5 lg:grid-cols-12">
          <div className="lg:sticky lg:top-24 lg:col-span-4 lg:self-start">
            <SectionHeading id="roles-heading" eyebrow={t('roles.eyebrow')} title={t('roles.title')} intro={t('roles.intro')} />
          </div>
          <ol className="grid min-w-0 gap-x-10 border-t border-ink/10 sm:grid-cols-2 lg:col-span-7 lg:col-start-6">
            {ROLES.map((role, i) => (
              <Reveal as="li" key={role} delay={(i % 2) * 90} className="flex gap-4 border-b border-ink/10 py-5 md:py-7">
                <span aria-hidden className="w-6 shrink-0 pt-1 font-display text-[1.05rem] tabular-nums leading-none text-teal/60">
                  {String(i + 1).padStart(2, '0')}
                </span>
                <div className="min-w-0">
                  <h3 className="text-[1.3rem] leading-tight text-ink md:text-[1.5rem]">{t(`roles.items.${role}.title`)}</h3>
                  <p className="mt-1.5 leading-relaxed text-ink/75 md:mt-2">{t(`roles.items.${role}.body`)}</p>
                </div>
              </Reveal>
            ))}
          </ol>
        </div>
      </Section>

      <Section labelledBy="reach-heading" space="md">
        <div className="grid gap-x-12 gap-y-6 lg:grid-cols-12 lg:items-start">
          <div className="lg:col-span-5">
            <SectionHeading id="reach-heading" eyebrow={t('reach.eyebrow')} title={t('reach.title')} intro={t('reach.body')} />
            <div className="mt-5 flex flex-wrap items-center gap-3 md:mt-7">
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
