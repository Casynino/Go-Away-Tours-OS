import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { ArrowUpRight } from 'lucide-react';
import { asFailureCode, issueFormToken, verifySent } from '@/lib/enquiries';
import { absoluteUrl, breadcrumbLd, buildMetadata } from '@/lib/seo';
import { getSettings } from '@/lib/settings';
import { routing } from '@/i18n/routing';
import { JsonLd } from '@/components/seo/JsonLd';
import { PageHero } from '@/components/media/PageHero';
import { Breadcrumbs } from '@/components/site/Breadcrumbs';
import { QuoteBand } from '@/components/site/QuoteBand';
import { Section } from '@/components/site/Section';
import { AreaSketch } from '@/components/enquiries/AreaSketch';
import { Confirmation } from '@/components/enquiries/Confirmation';
import { ContactForm } from '@/components/enquiries/ContactForm';
import { ContactPanel } from '@/components/enquiries/ContactPanel';
import { sendContact, sendContactPlain } from './actions';

type Props = { params: Promise<{ locale: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

const NEARBY = ['airport', 'arusha', 'gates'] as const;
const PANEL_TITLE = 'font-display text-[1.25rem] leading-[1.15] text-paper sm:text-[1.375rem]';

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: 'contact' });
  return buildMetadata({ locale, path: '/contact', title: t('meta.title'), description: t('meta.description') });
}

export default async function ContactPage({ params, searchParams }: Props) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  const [query, t, f, m, c, settings] = await Promise.all([
    searchParams,
    getTranslations('contact'),
    getTranslations('forms'),
    getTranslations('meta'),
    getTranslations('common'),
    getSettings(),
  ]);

  // A plain form post comes back here with the outcome in the address.
  const sent = verifySent('contact', query.sent, query.sig) ? query.sent : null;
  const failed = asFailureCode(typeof query.failed === 'string' ? query.failed : undefined);
  const { company } = settings;
  const mapsHref = company.address ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(company.address)}` : null;

  return (
    <>
      <JsonLd
        data={breadcrumbLd([
          { name: m('breadcrumbHome'), url: absoluteUrl(locale, '/') },
          { name: t('hero.crumb'), url: absoluteUrl(locale, '/contact') },
        ])}
      />

      {/* On phones the header is words only, so the form is on the first screen. */}
      <PageHero
        photo="kili-peak"
        imageClassName="object-[50%_42%]"
        eyebrow={t('hero.eyebrow')}
        title={t('hero.title')}
        intro={t('hero.intro')}
        note={t('hero.note')}
        breadcrumb={<Breadcrumbs items={[{ label: m('breadcrumbHome'), href: '/' }, { label: t('hero.crumb') }]} />}
        className="max-md:pb-4 max-md:[&>div>div:nth-child(2)]:hidden"
      />

      {/* Form, office details and the area sketch: stacked on a phone, side by side as the screen widens. */}
      <Section space="none" className="pb-6 md:pb-8">
        <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)] lg:gap-4">
          <div id="form" className="min-w-0 scroll-mt-24">
            {sent ? (
              <Confirmation kind="contact" reference={sent} />
            ) : (
              <ContactForm
                locale={locale}
                token={issueFormToken('contact')}
                send={sendContact}
                sendPlain={sendContactPlain}
                failure={failed ? f(`status.${failed}`) : undefined}
                quoteLabel={m('requestQuote')}
                className="h-full"
              />
            )}
          </div>

          <div className="flex min-w-0 flex-col gap-3 lg:gap-4">
            <aside aria-labelledby="contact-office-heading" className="glass min-w-0 p-4 sm:p-6">
              <h2 id="contact-office-heading" className={PANEL_TITLE}>
                {t('panel.title')}
              </h2>
              <ContactPanel
                className="mt-3.5"
                settings={settings}
                mapsHref={mapsHref}
                whatsappMessage={c('whatsapp.greeting', { name: company.name })}
                labels={{
                  address: t('panel.address'),
                  phone: t('panel.phone'),
                  whatsapp: t('panel.whatsapp'),
                  whatsappAction: t('panel.whatsappAction'),
                  email: t('panel.email'),
                  bookingEmail: t('panel.bookingEmail'),
                  hours: t('panel.hours'),
                  empty: t('panel.empty'),
                }}
              />
              <p className="mt-3 text-[0.8125rem] leading-relaxed text-mist">{t('panel.timeNote')}</p>
            </aside>

            <section aria-labelledby="contact-where-heading" className="glass @container flex min-w-0 grow flex-col justify-center p-4 sm:p-6">
              <div className="grid items-center gap-x-6 gap-y-4 @xl:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
                <div className="min-w-0 @xl:order-2">
                  <h2 id="contact-where-heading" className={PANEL_TITLE}>
                    {t('where.title')}
                  </h2>
                  <p className="mt-2 text-[0.875rem] leading-relaxed text-sand/90">{t('where.body')}</p>
                  <ul className="mt-3.5 divide-y divide-white/10 border-y border-white/10">
                    {NEARBY.map((key) => (
                      <li key={key} className="flex items-baseline justify-between gap-4 py-2">
                        <span className="text-[0.875rem] font-medium leading-snug text-paper">{t(`where.nearby.${key}.name`)}</span>
                        <span className="shrink-0 text-right text-[0.8125rem] text-mist">{t(`where.nearby.${key}.distance`)}</span>
                      </li>
                    ))}
                  </ul>
                  {mapsHref && (
                    <a
                      href={mapsHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group/map mt-1.5 inline-flex min-h-10 items-center gap-1.5 text-[0.8125rem] font-semibold text-paper underline decoration-paper/35 underline-offset-[5px] transition-colors hover:decoration-sun"
                    >
                      {t('where.openMaps')}
                      <ArrowUpRight aria-hidden className="size-4 transition-transform duration-300 group-hover/map:-translate-y-0.5 group-hover/map:translate-x-0.5" />
                    </a>
                  )}
                </div>
                <div className="min-w-0 rounded-[10px] border border-white/10 bg-night/35 p-2 @xl:order-1">
                  <AreaSketch
                    labels={{
                      label: t('where.sketchLabel'),
                      mountain: t('where.mountain'),
                      town: t('where.town'),
                      airport: t('where.airport'),
                      arusha: t('where.arushaName'),
                      meru: t('where.meru'),
                      note: t('where.note'),
                    }}
                  />
                </div>
              </div>
            </section>
          </div>
        </div>
      </Section>

      <QuoteBand photo="elephants-river" />
    </>
  );
}
