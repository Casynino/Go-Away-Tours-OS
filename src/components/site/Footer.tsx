import type { ReactNode } from 'react';
import NextLink from 'next/link';
import { getTranslations } from 'next-intl/server';
import { ArrowUpRight, ChevronDown, ChevronRight, Clock, LogIn, Luggage, Mail, MapPin, MessageCircle, Phone, type LucideIcon } from 'lucide-react';
import { Link } from '@/i18n/navigation';
import { Logo } from '@/components/brand/Logo';
import { cn } from '@/lib/cn';
import { getSettings, whatsappLink } from '@/lib/settings';
import { Credit } from './Credit';
import { FOOTER_GROUPS, ROUTES } from './nav';

const SOCIAL_LABELS = {
  instagram: 'Instagram',
  facebook: 'Facebook',
  tiktok: 'TikTok',
  youtube: 'YouTube',
  x: 'X',
  tripadvisor: 'Tripadvisor',
} as const;

const FOOTER_LINK = 'inline-flex min-h-9 items-center text-[0.84rem] text-sand transition-colors hover:text-sun md:min-h-8 md:text-[0.875rem]';
const SMALL = 'inline-flex min-h-9 items-center text-mist/70 transition-colors hover:text-paper';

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
  const { company, social } = settings;
  const wa = whatsappLink(settings, common('whatsapp.greeting', { name: company.name }));

  const lines: ContactLine[] = [];
  if (company.phone)
    lines.push({ label: t('phone'), value: company.phone, href: `tel:${company.phone.replace(/[^\d+]/g, '')}`, icon: Phone });
  if (wa) lines.push({ label: t('whatsapp'), value: `+${company.whatsapp}`.replace(/^(\+255)(\d{3})(\d{3})(\d{3})$/, '$1 $2 $3 $4'), href: wa, icon: MessageCircle, external: true });
  if (company.email) lines.push({ label: t('email'), value: company.email, href: `mailto:${company.email}`, icon: Mail });
  if (company.address) lines.push({ label: t('address'), value: company.address, icon: MapPin });
  if (company.openingHours) lines.push({ label: t('hours'), value: company.openingHours, icon: Clock });

  const socials = (Object.keys(SOCIAL_LABELS) as (keyof typeof SOCIAL_LABELS)[])
    .map((key) => ({ key, href: social[key], label: SOCIAL_LABELS[key] }))
    .filter((s) => s.href);

  return (
    <footer data-site-footer className="relative isolate text-sand">
      {/* The world fades into night before the footer starts. */}
      <div aria-hidden className="h-10 bg-linear-to-b from-transparent to-night md:h-16" />

      <div className="bg-night">
        {/* One compact band: who we are and how to reach us, the page links, and the newsletter. */}
        <div className="column grid gap-x-10 gap-y-5 pb-5 pt-1 md:grid-cols-2 md:gap-y-7 md:pb-7 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1.5fr)_minmax(0,1.15fr)]">
          <div>
            <Link href="/" aria-label={nav('homeLink')} className="mx-auto block w-max rounded-[8px] md:mx-0">
              <Logo className="h-14 w-auto" />
            </Link>
            {lines.length > 0 && (
              // Phones: one aligned list, each line with its sign, its name and its value. Wider: a short plain list.
              <dl className="mt-4 divide-y divide-paper/10 border-y border-paper/10 md:mt-3 md:space-y-1.5 md:divide-y-0 md:border-y-0 md:text-[0.875rem] md:pointer-coarse:space-y-0">
                {lines.map(({ label, value, href, icon: Icon, external }) => {
                  const body = (
                    <>
                      <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-full bg-paper/[0.06] text-sun md:size-auto md:bg-transparent md:pt-[0.2rem] md:pointer-coarse:pt-[0.7rem]">
                        <Icon className="size-4 md:size-3.5" strokeWidth={1.75} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[0.7rem] leading-tight text-mist/60 md:hidden">{label}</span>
                        <span className="block break-words text-[0.9rem] leading-snug text-sand md:text-[0.875rem] md:pointer-coarse:py-2 md:pointer-coarse:leading-5">{value}</span>
                      </span>
                      {href && <ChevronRight aria-hidden className="size-4 shrink-0 text-mist/50 md:hidden" />}
                    </>
                  );
                  const row = 'flex items-center gap-3 py-2.5 md:items-start md:gap-2.5 md:py-0 md:pointer-coarse:py-0.5';
                  return (
                    <div key={label}>
                      <dt className="sr-only">{label}</dt>
                      <dd>
                        {href ? (
                          <a href={href} {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})} className={cn(row, 'group transition-colors hover:text-sun')}>
                            {body}
                          </a>
                        ) : (
                          <div className={row}>{body}</div>
                        )}
                      </dd>
                    </div>
                  );
                })}
              </dl>
            )}
          </div>

          {/* Phones: each group is one line that opens when tapped. */}
          <nav aria-label={t('linksLabel')} className="divide-y divide-paper/10 border-y border-paper/10 md:hidden">
            {FOOTER_GROUPS.map((group) => (
              <details key={group.id} className="group/links">
                <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between text-[0.875rem] font-medium text-paper [&::-webkit-details-marker]:hidden">
                  {t(`groups.${group.id}`)}
                  <ChevronDown aria-hidden className="size-4 text-mist transition-transform group-open/links:rotate-180" />
                </summary>
                <ul className="grid grid-cols-2 gap-x-4 pb-2">
                  {group.items.map((key) => (
                    <li key={key} className="min-w-0">
                      <Link href={ROUTES[key]} className={FOOTER_LINK}>
                        {nav(key)}
                      </Link>
                    </li>
                  ))}
                </ul>
              </details>
            ))}
          </nav>

          <nav aria-label={t('linksLabel')} className="hidden grid-cols-3 gap-x-5 md:grid">
            {FOOTER_GROUPS.map((group) => (
              <div key={group.id}>
                <p className="text-[0.75rem] font-medium text-mist/60">{t(`groups.${group.id}`)}</p>
                <ul className="mt-1.5">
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
          </nav>

          {/* On phones the sign-up comes first, between the page above and the logo. */}
          <div className="order-first border-b border-paper/10 pb-4 md:order-none md:col-span-2 md:border-b-0 md:pb-0 lg:col-span-1">
            {children && (
              <>
                <p className="font-display text-[1.05rem] leading-tight text-paper md:text-[1.15rem]">{t('newsletterTitle')}</p>
                <div className="footer-newsletter mt-2">{children}</div>
              </>
            )}
            {socials.length > 0 && (
              <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[0.875rem]">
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

        {/* The small print. Phones: the two account links share a row in even halves, then the rights and the credit,
            centred, with room underneath for the floating WhatsApp button. Wider: one line. */}
        <div className="border-t border-paper/10">
          <div className="column flex flex-col items-center gap-x-6 pb-[calc(4.75rem+env(safe-area-inset-bottom,0px))] text-[0.78rem] text-mist/70 md:flex-row md:flex-wrap md:pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))] md:pt-2 md:text-[0.8125rem] md:max-[88rem]:pr-20">
            <ul className="grid w-full grid-cols-2 divide-x divide-paper/10 border-b border-paper/10 md:flex md:w-auto md:gap-x-6 md:divide-x-0 md:border-b-0">
              <li>
                <Link href="/account" prefetch={false} className={cn(SMALL, 'min-h-12 w-full justify-center gap-2 text-[0.875rem] text-paper md:min-h-9 md:text-[0.8125rem] md:text-mist/70')}>
                  <Luggage aria-hidden className="size-4 text-sun md:hidden" strokeWidth={1.75} />
                  {common('myTrips')}
                </Link>
              </li>
              {/* The staff area is not localized, so this one link must not carry a language prefix. */}
              <li>
                <NextLink href="/admin/login" prefetch={false} className={cn(SMALL, 'min-h-12 w-full justify-center gap-2 text-[0.875rem] text-paper md:min-h-9 md:text-[0.8125rem] md:text-mist/70')}>
                  <LogIn aria-hidden className="size-4 text-sun md:hidden" strokeWidth={1.75} />
                  {common('staffSignIn')}
                </NextLink>
              </li>
            </ul>
            {/* The rights and who built the site belong together. */}
            <div className="flex flex-col items-center pt-4 text-center md:order-first md:mr-auto md:flex-row md:gap-x-3 md:pt-0 md:text-left">
              <p>{t('rights', { year: new Date().getFullYear(), name: company.name })}</p>
              <span aria-hidden className="hidden h-3.5 w-px bg-paper/20 md:block" />
              <Credit label={t('developedBy')} />
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
