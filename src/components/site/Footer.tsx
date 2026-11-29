import type { ReactNode } from 'react';
import NextLink from 'next/link';
import { getTranslations } from 'next-intl/server';
import { ArrowUpRight, ChevronDown, Clock, Mail, MapPin, MessageCircle, Phone, type LucideIcon } from 'lucide-react';
import { Link } from '@/i18n/navigation';
import { Logo } from '@/components/brand/Logo';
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
  'inline-flex min-h-11 items-center text-mist underline decoration-transparent underline-offset-4 transition-colors hover:text-paper hover:decoration-sun md:min-h-10';

type ContactLine = { label: string; value: string; href?: string; icon: LucideIcon; external?: boolean };

/**
 * Site footer: where the backdrop's day ends. It opens with a last look at the landscape, by now at dusk,
 * which darkens into the night panel that carries the tagline, the contact postcard, the page links and the
 * small print. `children` is the newsletter slot (the layout passes the form).
 *
 * `data-site-footer` is how BackdropScroll knows where the footer starts: do not remove it.
 */
export async function Footer({ children }: { children?: ReactNode }) {
  const [t, nav, common, settings] = await Promise.all([
    getTranslations('footer'),
    getTranslations('nav'),
    getTranslations('common'),
    getSettings(),
  ]);
  const { company, social, site } = settings;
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
    <footer data-site-footer className="relative isolate text-sand">
      {/* Horizon: the landscape shows through at the top and sinks into night where the tagline stands. */}
      <div className="relative">
        <div aria-hidden className="absolute inset-0 -z-10 bg-linear-to-b from-transparent from-[18%] via-night/80 via-[68%] to-night" />
        <div className="gutter-x">
          <div className="mx-auto max-w-7xl px-4 pb-7 pt-[clamp(8.5rem,26dvh,15rem)] md:pb-10 lg:px-10 lg:pb-14 lg:pt-[clamp(11rem,34dvh,19rem)]">
            <p className="max-w-[13ch] font-display text-[clamp(2.2rem,6.2vw,5rem)] leading-[0.99] text-paper">{company.tagline}</p>
          </div>
        </div>
      </div>

      <div className="bg-night">
        <div className="gutter-x">
          <div className="mx-auto grid max-w-7xl gap-x-10 gap-y-8 px-4 pb-8 pt-2 md:gap-y-12 md:pb-12 md:pt-6 lg:grid-cols-12 lg:px-10 lg:pb-16">
            {/* Postcard and newsletter: laid over the horizon on wide screens */}
            <div className="lg:col-span-5 lg:col-start-8 lg:row-start-1 lg:-mt-48">
              <div className="rounded-card bg-sand p-5 text-ink shadow-card-lg sm:p-7 lg:-rotate-[1.2deg]">
                <div className="flex items-start justify-between gap-6">
                  <p className="-rotate-2 pt-1 font-script text-[2rem] leading-none text-teal">{t('postcardNote')}</p>
                  {/* The stamp */}
                  <div aria-hidden className="hidden shrink-0 rotate-3 border border-dashed border-ink/30 p-1.5 sm:block">
                    <div className="bg-teal px-2.5 py-2">
                      <Logo className="h-9 w-auto" />
                    </div>
                  </div>
                </div>
                <p className="mt-3 hidden max-w-sm leading-relaxed text-ink/75 md:block">{t('postcardText')}</p>

                {lines.length > 0 && (
                  <dl className="mt-4 border-t border-ink/12">
                    {lines.map(({ label, value, href, icon: Icon, external }) => (
                      <div key={label} className="flex items-start gap-3 border-b border-ink/12 py-2.5">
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

                <ButtonLink href={ROUTES.contact} tone="paper" className="mt-5 max-sm:w-full">
                  {t('postcardAction')}
                </ButtonLink>
              </div>

              {children && (
                <div className="mt-8 lg:mt-10">
                  <p className="font-display text-[1.45rem] leading-tight text-paper">{t('newsletterTitle')}</p>
                  <p className="mt-1.5 max-w-md text-[0.95rem] leading-relaxed text-mist">{t('newsletterIntro')}</p>
                  <div className="mt-4">{children}</div>
                </div>
              )}
            </div>

            <div className="lg:col-span-6 lg:row-start-1">
              {/* Phones already have the logo in the header, so the large logo and the blurb wait for wider
                  screens, and the link groups fold away until asked for. */}
              <Link href="/" aria-label={nav('homeLink')} className="hidden rounded-[8px] md:inline-block">
                <Logo className="h-24 w-auto" />
              </Link>
              <p className="mt-5 hidden max-w-md leading-relaxed text-mist md:block">{t('blurb')}</p>

              <nav aria-label={t('linksLabel')} className="md:mt-9">
                <div className="border-t border-paper/10 md:hidden">
                  {FOOTER_GROUPS.map((group) => (
                    <details key={group.id} className="group/fold border-b border-paper/10">
                      <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-4 text-[1.02rem] font-semibold text-paper [&::-webkit-details-marker]:hidden">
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
                      <p className="text-[0.8rem] font-semibold tracking-[0.02em] text-mist/70">{t(`groups.${group.id}`)}</p>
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
                <div className="mt-5 md:mt-8">
                  <p className="text-[0.8rem] font-semibold tracking-[0.02em] text-mist/70">{t('follow')}</p>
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
        </div>

        <div className="border-t border-paper/10">
          <div className="gutter-x">
            <div className="mx-auto flex max-w-7xl flex-col gap-x-8 gap-y-1 px-4 pb-[calc(1rem+env(safe-area-inset-bottom,0px))] pt-4 text-sm text-mist/70 md:flex-row md:flex-wrap md:items-center lg:px-10">
              <p className="md:mr-auto">{t('rights', { year: new Date().getFullYear(), name: company.name })}</p>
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
        </div>
      </div>
    </footer>
  );
}
