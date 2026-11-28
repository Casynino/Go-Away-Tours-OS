import type { ReactNode } from 'react';
import Image from 'next/image';
import NextLink from 'next/link';
import { getTranslations } from 'next-intl/server';
import { ArrowUpRight, ChevronDown, Clock, Mail, MapPin, MessageCircle, Phone, type LucideIcon } from 'lucide-react';
import { Link } from '@/i18n/navigation';
import { Logo } from '@/components/brand/Logo';
import { PHOTOS } from '@/lib/media';
import { getSettings, whatsappLink } from '@/lib/settings';
import { ButtonLink } from './ButtonLink';
import { LocaleSwitcher } from './LocaleSwitcher';
import { FOOTER_GROUPS, ROUTES } from './nav';

const SOCIAL_LABELS = {
  instagram: 'Instagram',
  facebook: 'Facebook',
  tiktok: 'TikTok',
  youtube: 'YouTube',
  x: 'X',
  tripadvisor: 'Tripadvisor',
} as const;

const FOOTER_LINK =
  'inline-flex min-h-11 items-center text-mist underline decoration-transparent underline-offset-4 transition-colors hover:text-paper hover:decoration-sun';

type ContactLine = { label: string; value: string; href?: string; icon: LucideIcon; external?: boolean };

/**
 * Site footer. The idea: the last page of the journal. A dusk horizon carries the tagline, and the contact
 * details arrive as a postcard laid over it. `children` is the newsletter slot (the home owner passes the form).
 */
export async function Footer({ children }: { children?: ReactNode }) {
  const [t, nav, common, settings] = await Promise.all([
    getTranslations('footer'),
    getTranslations('nav'),
    getTranslations('common'),
    getSettings(),
  ]);
  const { company, social, site } = settings;
  const photo = PHOTOS['elephants-sunset'];
  const wa = whatsappLink(settings, common('whatsapp.greeting', { name: company.name }));

  const lines: ContactLine[] = [];
  if (company.address) lines.push({ label: t('address'), value: company.address, icon: MapPin });
  if (company.phone)
    lines.push({ label: t('phone'), value: company.phone, href: `tel:${company.phone.replace(/[^\d+]/g, '')}`, icon: Phone });
  if (wa) lines.push({ label: t('whatsapp'), value: `+${company.whatsapp}`, href: wa, icon: MessageCircle, external: true });
  if (company.email) lines.push({ label: t('email'), value: company.email, href: `mailto:${company.email}`, icon: Mail });
  if (company.openingHours) lines.push({ label: t('hours'), value: company.openingHours, icon: Clock });

  const socials = (Object.keys(SOCIAL_LABELS) as (keyof typeof SOCIAL_LABELS)[])
    .map((key) => ({ key, href: social[key], label: SOCIAL_LABELS[key] }))
    .filter((s) => s.href);

  return (
    <footer className="relative isolate overflow-clip bg-night text-sand">
      {/* Horizon */}
      <div className="relative isolate h-[52vw] max-h-[31rem] min-h-[12rem] overflow-clip md:h-[66vw] md:min-h-[17rem]">
        <Image
          src={photo.src}
          alt={photo.alt}
          fill
          sizes="100vw"
          quality={60}
          className="-z-20 object-cover object-[50%_62%] motion-safe:animate-[site-slow-zoom_36s_ease-in-out_infinite_alternate]"
        />
        <div aria-hidden className="absolute inset-0 -z-10 bg-linear-to-b from-night/35 via-night/10 to-night" />
        <div className="absolute inset-x-0 bottom-0">
          <div className="mx-auto max-w-7xl px-safe pb-7 lg:px-10 lg:pb-16">
            <p className="max-w-[13ch] font-display text-[clamp(2.3rem,6.6vw,5.25rem)] leading-[0.98] text-paper">
              {company.tagline}
            </p>
          </div>
        </div>
      </div>

      <div className="mx-auto grid max-w-7xl gap-x-8 gap-y-7 px-safe pb-8 pt-6 md:gap-y-12 md:pb-12 md:pt-8 lg:grid-cols-12 lg:px-10 lg:pb-16 lg:pt-12">
        {/* Postcard: laid over the horizon on wide screens */}
        <div className="lg:col-span-5 lg:col-start-8 lg:row-start-1 lg:-mt-52">
          <div className="relative rounded-[6px] bg-sand p-5 text-ink shadow-[0_22px_44px_-22px_rgb(0_0_0/0.85)] sm:p-8 lg:-rotate-[1.4deg]">
            <div className="flex items-start justify-between gap-6">
              <p className="-rotate-2 pt-2 font-script text-[2.1rem] leading-none text-teal">{t('postcardNote')}</p>
              {/* The stamp */}
              <div aria-hidden className="shrink-0 rotate-3 border border-dashed border-ink/35 p-2">
                <div className="bg-teal px-2.5 py-2">
                  <Logo className="h-11 w-auto" />
                </div>
              </div>
            </div>
            <p className="mt-4 hidden max-w-sm leading-relaxed text-ink/80 md:block">{t('postcardText')}</p>

            {lines.length > 0 && (
              <dl className="mt-5 border-t border-ink/15">
                {lines.map(({ label, value, href, icon: Icon, external }) => (
                  <div key={label} className="flex items-start gap-3 border-b border-ink/15 py-2.5 md:py-3">
                    <Icon aria-hidden className="mt-1 size-4 shrink-0 text-teal" strokeWidth={1.75} />
                    <dt className="sr-only">{label}</dt>
                    <dd className="min-w-0 break-words leading-snug">
                      {href ? (
                        <a
                          href={href}
                          {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                          className="underline decoration-ink/25 underline-offset-4 transition-colors hover:text-teal hover:decoration-teal"
                        >
                          {value}
                        </a>
                      ) : (
                        value
                      )}
                    </dd>
                  </div>
                ))}
              </dl>
            )}

            <ButtonLink href={ROUTES.contact} tone="paper" className="mt-6">
              {t('postcardAction')}
            </ButtonLink>
          </div>

          {children && <div className="mt-10">{children}</div>}
        </div>

        <div className="lg:col-span-6 lg:row-start-1">
          {/* Phones already have the logo in the header and every page in the tab bar's Menu, so the large
              logo and the blurb wait for wider screens and the link groups fold away until asked for. */}
          <Link href="/" aria-label={nav('homeLink')} className="hidden rounded-[6px] md:inline-block">
            <Logo className="h-32 w-auto" />
          </Link>
          <p className="mt-6 hidden max-w-md leading-relaxed text-mist md:block">{t('blurb')}</p>

          <nav aria-label={t('linksLabel')} className="md:mt-10">
            <div className="border-t border-mist/15 md:hidden">
              {FOOTER_GROUPS.map((group) => (
                <details key={group.id} className="group/fold border-b border-mist/15">
                  <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-4 font-display text-[1.2rem] text-paper [&::-webkit-details-marker]:hidden">
                    {t(`groups.${group.id}`)}
                    <ChevronDown aria-hidden className="size-4 text-mist transition-transform duration-300 group-open/fold:rotate-180" />
                  </summary>
                  <ul className="grid grid-cols-2 gap-x-6 pb-3">
                    {group.items.map((key) => (
                      <li key={key}>
                        <Link href={ROUTES[key]} className={FOOTER_LINK}>
                          {nav(key)}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </details>
              ))}
            </div>

            <div className="hidden grid-cols-3 gap-x-6 gap-y-8 md:grid">
              {FOOTER_GROUPS.map((group) => (
                <div key={group.id}>
                  <p className="border-b border-mist/15 pb-2.5 font-display text-xl text-paper">{t(`groups.${group.id}`)}</p>
                  <ul className="mt-2">
                    {group.items.map((key) => (
                      <li key={key}>
                        <Link href={ROUTES[key]} className={FOOTER_LINK}>
                          {nav(key)}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </nav>

          {socials.length > 0 && (
            <div className="mt-5 md:mt-9">
              <p className="text-sm text-mist/65">{t('follow')}</p>
              <ul className="mt-1 flex flex-wrap gap-x-6">
                {socials.map(({ key, href, label }) => (
                  <li key={key}>
                    <a
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group/social inline-flex min-h-11 items-center gap-1 text-paper transition-colors hover:text-sun"
                    >
                      {label}
                      <ArrowUpRight
                        aria-hidden
                        className="size-4 text-mist/60 transition-transform duration-300 group-hover/social:-translate-y-0.5 group-hover/social:translate-x-0.5"
                      />
                      <span className="sr-only">({t('newTab')})</span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>

      <div className="border-t border-mist/15">
        <div className="mx-auto flex max-w-7xl flex-col gap-x-8 gap-y-1 px-safe py-5 text-sm text-mist/70 md:flex-row md:flex-wrap md:items-center lg:px-10">
          <p>{t('rights', { year: new Date().getFullYear(), name: company.name })}</p>
          <LocaleSwitcher enabled={site.enabledLocales} variant="list" />
          {/* The staff area is not localized, so this one link must not carry a language prefix. */}
          <NextLink
            href="/admin/login"
            prefetch={false}
            className="inline-flex min-h-11 items-center text-mist/70 underline decoration-transparent underline-offset-4 transition-colors hover:text-paper hover:decoration-mist/60"
          >
            {common('staffSignIn')}
          </NextLink>
        </div>
      </div>
    </footer>
  );
}
