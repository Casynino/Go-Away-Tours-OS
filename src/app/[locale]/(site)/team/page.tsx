// Team: the people from the database as small glass cards, or an honest empty state while none are published;
// then who a traveller deals with (roles, never invented names) and how to reach the office.
// Everything sits straight on the live world. Contact details come from Settings; missing ones are not shown.

import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { ArrowRight, MessageCircle } from 'lucide-react';
import { Link } from '@/i18n/navigation';
import { listTeam } from '@/lib/catalog';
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
import { ContactList } from '@/components/about/ContactList';
import { TeamMemberCard } from '@/components/about/TeamMemberCard';
import { H2, LABEL, QUIET, TwoTone } from '@/components/destinations/world';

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

  const [t, w, m, nav, c, settings, members] = await Promise.all([
    getTranslations('about.team'),
    getTranslations('about.where'),
    getTranslations('meta'),
    getTranslations('nav'),
    getTranslations('common'),
    getSettings(),
    listTeam(),
  ]);
  const whatsapp = whatsappLink(settings, c('whatsapp.greeting', { name: settings.company.name }));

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
        breadcrumb={<Breadcrumbs items={[{ label: m('breadcrumbHome'), href: '/' }, { label: nav('about'), href: ROUTES.about }, { label: nav('team') }]} />}
      />

      <div className="space-y-11 pb-2 pt-3 sm:space-y-14 md:pt-5">
        {members.length > 0 ? (
          <section aria-labelledby="team-heading" className="column">
            <h2 id="team-heading" className={H2}>
              <TwoTone text={t('grid.title')} />
            </h2>
            <ul aria-label={t('grid.label')} className="mt-4 grid gap-2.5 sm:grid-cols-2 sm:gap-3 lg:grid-cols-3 xl:grid-cols-4">
              {members.map((member, i) => (
                <Reveal as="li" key={member.id} delay={(i % 4) * 60}>
                  <TeamMemberCard member={member} photoAlt={t('grid.photoAlt', { name: member.name })} />
                </Reveal>
              ))}
            </ul>
          </section>
        ) : (
          // No portraits published yet: say so plainly, in one small panel.
          <section aria-labelledby="team-heading" className="column">
            <div className="glass grid gap-x-7 gap-y-4 p-3 sm:p-4 md:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
              <div className="flex min-w-0 flex-col justify-center px-1 pt-1 md:py-3 md:pl-3">
                <p className={LABEL}>{t('empty.eyebrow')}</p>
                <h2 id="team-heading" className="mt-1.5 font-display text-[1.6rem] leading-[1.1] text-paper sm:text-[1.9rem]">
                  <TwoTone text={t('empty.title')} />
                </h2>
                <p className="mt-2 max-w-[62ch] text-[0.9063rem] leading-relaxed text-sand/90">{t('empty.body')}</p>
                <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-1">
                  <ButtonLink href={ROUTES.contact}>
                    {t('reach.contactCta')}
                    <ArrowRight className="size-4" aria-hidden />
                  </ButtonLink>
                  <Link href={ROUTES.about} className={QUIET}>
                    {t('reach.aboutCta')}
                  </Link>
                </div>
              </div>
              <div className="relative aspect-[16/9] overflow-hidden rounded-[10px] md:aspect-auto md:min-h-[15rem]">
                <Photo name="kili-zebras" fill sizes="(min-width: 768px) 36vw, 92vw" className="object-cover" />
                <span aria-hidden className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-night/80 to-transparent" />
                <p className="absolute bottom-3 left-3.5 font-script text-[1.35rem] leading-none text-sun">{t('empty.note')}</p>
              </div>
            </div>
          </section>
        )}

        {/* Who you will deal with: true whether or not portraits are published. */}
        <section aria-labelledby="roles-heading" className="column">
          <div className="grid gap-x-10 gap-y-1.5 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:items-end">
            <h2 id="roles-heading" className={H2}>
              <TwoTone text={t('roles.title')} />
            </h2>
            <p className="text-[0.9375rem] leading-relaxed text-paper/85 on-world md:justify-self-end md:text-right">{t('roles.intro')}</p>
          </div>
          <ol className="mt-4 grid gap-2.5 sm:grid-cols-2 sm:gap-3 xl:grid-cols-4">
            {ROLES.map((role, i) => (
              <Reveal as="li" key={role} delay={(i % 4) * 60}>
                <div className="glass h-full px-4 pb-4 pt-3.5">
                  <p aria-hidden className="text-[0.6875rem] font-semibold tabular-nums text-sun">
                    {String(i + 1).padStart(2, '0')}
                  </p>
                  <h3 className="mt-0.5 font-display text-[1.1875rem] leading-tight text-paper">{t(`roles.items.${role}.title`)}</h3>
                  <p className="mt-2 text-[0.875rem] leading-relaxed text-sand/90">{t(`roles.items.${role}.body`)}</p>
                </div>
              </Reveal>
            ))}
          </ol>
        </section>

        {/* How to reach the office today. */}
        <section aria-labelledby="reach-heading" className="column">
          <div className="glass grid gap-x-10 gap-y-4 p-4 sm:p-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)] lg:items-center">
            <div className="min-w-0">
              <p className={LABEL}>{t('reach.eyebrow')}</p>
              <h2 id="reach-heading" className="mt-1.5 font-display text-[1.6rem] leading-[1.1] text-paper sm:text-[1.9rem]">
                <TwoTone text={t('reach.title')} />
              </h2>
              <p className="mt-2 max-w-[52ch] text-[0.9063rem] leading-relaxed text-sand/90">{t('reach.body')}</p>
              <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-1">
                <ButtonLink href={ROUTES.contact}>{t('reach.contactCta')}</ButtonLink>
                {whatsapp && (
                  <a href={whatsapp} target="_blank" rel="noopener noreferrer" className={QUIET}>
                    <MessageCircle className="size-4" aria-hidden />
                    {c('whatsapp.label')}
                  </a>
                )}
              </div>
            </div>
            <ContactList company={settings.company} labels={{ address: w('address'), hours: w('hours'), phone: w('phone'), email: w('email') }} />
          </div>
        </section>
      </div>

      <QuoteBand photo="giraffes-balloon" title={t('window')} />
    </>
  );
}
