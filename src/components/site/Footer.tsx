import type { ReactNode } from 'react';
import NextLink from 'next/link';
import { getTranslations } from 'next-intl/server';
import { ArrowUpRight, Clock, Mail, MapPin, MessageCircle, Phone, type LucideIcon } from 'lucide-react';
import { Link } from '@/i18n/navigation';
import { Logo } from '@/components/brand/Logo';
import { getSettings, whatsappLink } from '@/lib/settings';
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

const FOOTER_LINK = 'inline-flex min-h-9 items-center text-[0.875rem] text-sand transition-colors hover:text-sun md:min-h-8';

type ContactLine = { label: string; value: string; href?: string; icon: LucideIcon; external?: boolean };

/**
 * Site footer: one compact night band with the company and its contact details, the page links and the
 * newsletter, then the small print. `children` is the newsletter slot (the layout passes the form).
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
  if (wa) lines.push({ label: t('whatsapp'), value: `+${company.whatsapp}`.replace(/^(\+255)(\d{3})(\d{3})(\d{3})$/, '$1 $2 $3 $4'), href: wa, icon: MessageCircle, external: true });
  if (company.email) lines.push({ label: t('email'), value: company.email, href: `mailto:${company.email}`, icon: Mail });
  if (company.openingHours) lines.push({ label: t('hours'), value: company.openingHours, icon: Clock });

  const socials = (Object.keys(SOCIAL_LABELS) as (keyof typeof SOCIAL_LABELS)[])
    .map((key) => ({ key, href: social[key], label: SOCIAL_LABELS[key] }))
    .filter((s) => s.href);

  return (
    <footer data-site-footer className="relative isolate text-sand">
      {/* The world fades into night before the footer starts. */}
      <div aria-hidden className="h-20 bg-linear-to-b from-transparent to-night" />

      <div className="bg-night">
        {/* One compact band: who we are and how to reach us, the page links, and the newsletter. */}
        <div className="column grid gap-x-10 gap-y-7 pb-7 pt-1 md:grid-cols-2 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1.5fr)_minmax(0,1.15fr)]">
          <div>
            <Link href="/" aria-label={nav('homeLink')} className="inline-block rounded-[8px]">
              <Logo className="h-14 w-auto" />
            </Link>
            {lines.length > 0 && (
              <dl className="mt-3 space-y-1.5 text-[0.875rem] pointer-coarse:space-y-0">
                {lines.map(({ label, value, href, icon: Icon, external }) => (
                  <div key={label} className="flex items-start gap-2.5 pointer-coarse:py-0.5">
                    <Icon aria-hidden className="mt-[0.2rem] size-3.5 shrink-0 text-sun pointer-coarse:mt-[0.7rem]" strokeWidth={1.75} />
                    <dt className="sr-only">{label}</dt>
                    <dd className="min-w-0 break-words leading-snug text-sand">
                      {href ? (
                        <a href={href} {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})} className="transition-colors hover:text-sun pointer-coarse:inline-block pointer-coarse:py-2 pointer-coarse:leading-5">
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
          </div>

          {/* Phones: each group in two even columns, one group under another. Wider: three columns side by side. */}
          <nav aria-label={t('linksLabel')} className="grid gap-y-3 md:grid-cols-3 md:gap-x-5">
            {FOOTER_GROUPS.map((group) => (
              <div key={group.id} className="border-t border-paper/10 pt-3 md:border-t-0 md:pt-0">
                <p className="text-[0.75rem] font-medium text-mist/60">{t(`groups.${group.id}`)}</p>
                <ul className="mt-1 grid grid-cols-2 gap-x-4 md:grid-cols-1">
                  {group.items.map((key) => (
                    <li key={key} className="min-w-0">
                      <Link href={ROUTES[key]} className={FOOTER_LINK}>
                        {nav(key)}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>

          <div className="md:col-span-2 lg:col-span-1">
            {children && (
              <>
                <p className="font-display text-[1.15rem] leading-tight text-paper">{t('newsletterTitle')}</p>
                <div className="footer-newsletter mt-2.5">{children}</div>
              </>
            )}
            {socials.length > 0 && (
              <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-[0.875rem]">
                {socials.map(({ key, href, label }) => (
                  <li key={key}>
                    <a href={href} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-9 items-center gap-1 text-sand transition-colors hover:text-sun">
                      {label}
                      <ArrowUpRight aria-hidden className="size-3.5 text-mist/60" />
                      <span className="sr-only">({t('newTab')})</span>
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {/* The small print: centred and short on phones, one line from tablets up. */}
        <div className="border-t border-paper/10">
          <div className="column flex flex-col items-center gap-x-6 gap-y-1 pt-3 text-center text-[0.8125rem] text-mist/70 md:flex-row md:flex-wrap md:text-left">
            <p className="order-3 md:order-none md:mr-auto">{t('rights', { year: new Date().getFullYear(), name: company.name })}</p>
            <LocaleSwitcher enabled={site.enabledLocales} variant="list" className="order-1 md:order-none" />
            <div className="order-2 flex gap-x-6 md:order-none">
              <Link href="/account" prefetch={false} className="inline-flex min-h-9 items-center text-mist/70 transition-colors hover:text-paper">
                {common('myTrips')}
              </Link>
              {/* The staff area is not localized, so this one link must not carry a language prefix. */}
              <NextLink href="/admin/login" prefetch={false} className="inline-flex min-h-9 items-center text-mist/70 transition-colors hover:text-paper">
                {common('staffSignIn')}
              </NextLink>
            </div>
          </div>
          {/* Room underneath on phones, so the floating WhatsApp button never covers a line. */}
          <p className="column pb-[calc(4.75rem+env(safe-area-inset-bottom,0px))] pt-2 text-center text-xs text-mist/60 md:pb-4">
            {t('developedBy')} <span className="font-semibold text-paper">Nino</span>
          </p>
        </div>
      </div>
    </footer>
  );
}
