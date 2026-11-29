import type { ReactNode } from 'react';
import NextLink from 'next/link';
import { getTranslations } from 'next-intl/server';
import { ArrowUpRight, ChevronDown, Clock, Mail, MapPin, MessageCircle, Phone, type LucideIcon } from 'lucide-react';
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
// On phones the small links under the line sit side by side with a thin stroke between them.
const INLINE_ITEM = "flex items-center after:mx-2 after:text-paper/20 after:content-['|'] last:after:hidden md:after:hidden";
const SMALL = 'inline-flex min-h-9 items-center text-mist/70 transition-colors hover:text-paper';

type ContactLine = { label: string; value: string; href?: string; icon: LucideIcon; external?: boolean; /** Takes the whole width on phones, after the two numbers. */ wide?: boolean };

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
  if (company.address) lines.push({ label: t('address'), value: company.address, icon: MapPin, wide: true });
  if (company.phone)
    lines.push({ label: t('phone'), value: company.phone, href: `tel:${company.phone.replace(/[^\d+]/g, '')}`, icon: Phone });
  if (wa) lines.push({ label: t('whatsapp'), value: `+${company.whatsapp}`.replace(/^(\+255)(\d{3})(\d{3})(\d{3})$/, '$1 $2 $3 $4'), href: wa, icon: MessageCircle, external: true });
  if (company.email) lines.push({ label: t('email'), value: company.email, href: `mailto:${company.email}`, icon: Mail, wide: true });
  if (company.openingHours) lines.push({ label: t('hours'), value: company.openingHours, icon: Clock, wide: true });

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
            <Link href="/" aria-label={nav('homeLink')} className="inline-block rounded-[8px]">
              <Logo className="h-11 w-auto md:h-14" />
            </Link>
            {lines.length > 0 && (
              // Phones: the two numbers side by side, then email and address across. The icon says which is which.
              <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-0.5 text-[0.84rem] md:flex md:flex-col md:gap-y-1.5 md:text-[0.875rem] md:pointer-coarse:gap-y-0">
                {lines.map(({ label, value, href, icon: Icon, external, wide }) => (
                  <div key={label} className={cn('flex min-w-0 items-start gap-2 md:order-none md:gap-2.5 md:pointer-coarse:py-0.5', wide ? 'order-2 col-span-2' : 'order-1')}>
                    <Icon aria-hidden className="mt-[0.55rem] size-3.5 shrink-0 text-sun md:mt-[0.2rem] md:pointer-coarse:mt-[0.7rem]" strokeWidth={1.75} />
                    <dt className="sr-only">{label}</dt>
                    <dd className="min-w-0 break-words py-1.5 leading-snug text-sand md:py-0">
                      {href ? (
                        <a href={href} {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})} className="transition-colors hover:text-sun md:pointer-coarse:inline-block md:pointer-coarse:py-2 md:pointer-coarse:leading-5">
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

        {/* The small print: short lines from the left on phones, one line from tablets up. The last lines are short,
            so the floating WhatsApp button never covers words. The language is chosen at the top of the page. */}
        <div className="border-t border-paper/10">
          <div className="column flex flex-col items-start gap-x-6 pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))] pt-2 text-[0.78rem] text-mist/70 md:flex-row md:flex-wrap md:items-center md:text-[0.8125rem] md:max-[88rem]:pr-20">
            <ul className="flex md:gap-x-6">
              <li className={INLINE_ITEM}>
                <Link href="/account" prefetch={false} className={SMALL}>
                  {common('myTrips')}
                </Link>
              </li>
              {/* The staff area is not localized, so this one link must not carry a language prefix. */}
              <li className={INLINE_ITEM}>
                <NextLink href="/admin/login" prefetch={false} className={SMALL}>
                  {common('staffSignIn')}
                </NextLink>
              </li>
            </ul>
            {/* The rights and who built the site belong together: one line from tablets up, two close lines on phones. */}
            <div className="flex flex-col items-start pt-1 md:order-first md:mr-auto md:flex-row md:items-center md:gap-x-3 md:pt-0">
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
