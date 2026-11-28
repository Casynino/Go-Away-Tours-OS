import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { ArrowUpRight } from 'lucide-react';
import { asFailureCode, issueFormToken, looksLikeReference } from '@/lib/enquiries';
import { absoluteUrl, breadcrumbLd, buildMetadata } from '@/lib/seo';
import { getSettings } from '@/lib/settings';
import { routing } from '@/i18n/routing';
import { JsonLd } from '@/components/seo/JsonLd';
import { PageHero } from '@/components/media/PageHero';
import { Photo } from '@/components/media/Photo';
import { Reveal } from '@/components/motion/Reveal';
import { RevealImage } from '@/components/motion/RevealImage';
import { Breadcrumbs } from '@/components/site/Breadcrumbs';
import { QuoteBand } from '@/components/site/QuoteBand';
import { Section } from '@/components/site/Section';
import { SectionHeading } from '@/components/site/SectionHeading';
import { AreaSketch } from '@/components/enquiries/AreaSketch';
import { Confirmation } from '@/components/enquiries/Confirmation';
import { ContactForm } from '@/components/enquiries/ContactForm';
import { ContactPanel } from '@/components/enquiries/ContactPanel';
import { sendContact, sendContactPlain } from './actions';

type Props = { params: Promise<{ locale: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

const NEARBY = ['airport', 'arusha', 'gates'] as const;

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
  const sent = typeof query.sent === 'string' && looksLikeReference(query.sent) ? query.sent : null;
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

      <PageHero
        photo="kili-peak"
        imageClassName="object-[50%_42%]"
        eyebrow={t('hero.eyebrow')}
        title={t('hero.title')}
        intro={t('hero.intro')}
        note={t('hero.note')}
        breadcrumb={<Breadcrumbs items={[{ label: m('breadcrumbHome'), href: '/' }, { label: t('hero.crumb') }]} />}
      />

      <Section tone="sand" space="md" texture={false} labelledBy="contact-form-heading" className="paper-grain !overflow-visible">
        <div className="grid gap-x-12 gap-y-12 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <SectionHeading id="contact-form-heading" tone="paper" eyebrow={t('form.eyebrow')} title={t('form.title')}
              intro={t('form.intro')}
              action={{ href: '/request-quote', label: m('requestQuote') }}
            />
            <div className="mt-8" id="form">
              {sent ? (
                <Confirmation kind="contact" reference={sent} />
              ) : (
                <div className="rounded-[14px] border border-ink/10 bg-paper p-5 sm:p-8">
                  <ContactForm
                    locale={locale}
                    token={issueFormToken('contact')}
                    send={sendContact}
                    sendPlain={sendContactPlain}
                    failure={failed ? f(`status.${failed}`) : undefined}
                  />
                </div>
              )}
            </div>
          </div>

          {/* The details card rides up over the foot of the hero on wide screens. */}
          <aside aria-labelledby="contact-details-heading" className="lg:col-span-5 lg:-mt-40">
            <Reveal className="relative isolate overflow-hidden rounded-[14px] bg-deep p-6 text-sand sm:p-8">
              <div aria-hidden className="contour-lines-light pointer-events-none absolute inset-0 -z-10" />
              <p className="eyebrow">{t('panel.eyebrow')}</p>
              <h2 id="contact-details-heading" className="mt-3 text-[clamp(1.6rem,3vw,2.1rem)] leading-tight text-paper">
                {t('panel.title')}
              </h2>
              <div className="mt-6">
                <ContactPanel
                  settings={settings}
                  whatsappMessage={c('whatsapp.greeting', { name: company.name })}
                  labels={{
                    address: t('panel.address'),
                    phone: t('panel.phone'),
                    whatsapp: t('panel.whatsapp'),
                    whatsappAction: t('panel.whatsappAction'),
                    email: t('panel.email'),
                    hours: t('panel.hours'),
                    empty: t('panel.empty'),
                  }}
                />
              </div>
              <p className="mt-6 text-[0.9375rem] leading-relaxed text-mist">{t('panel.timeNote')}</p>
            </Reveal>

            <figure className="relative mt-6 hidden lg:block">
              <RevealImage from="right" className="aspect-[5/4] rounded-[14px]">
                <Photo name="safari-vehicle-road" fill sizes="(min-width: 1024px) 36vw, 92vw" />
              </RevealImage>
              <figcaption className="absolute -left-6 bottom-6 max-w-[15rem] rounded-[10px] bg-paper px-4 py-3 text-[0.9375rem] leading-snug text-ink shadow-[0_18px_40px_-24px_rgb(3_26_26/0.6)]">
                <span className="block -rotate-1 font-script text-[1.45rem] leading-none text-teal">{t('panel.photoNote')}</span>
                <span className="mt-1.5 block text-ink/70">{t('panel.photoCaption')}</span>
              </figcaption>
            </figure>
          </aside>
        </div>
      </Section>

      <Section tone="deep" labelledBy="contact-where-heading">
        <div className="grid items-center gap-x-12 gap-y-10 lg:grid-cols-12">
          <Reveal className="order-2 lg:order-1 lg:col-span-7">
            <div className="rounded-[14px] border hairline bg-night/40 p-3 sm:p-6">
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
          </Reveal>
          <div className="order-1 lg:order-2 lg:col-span-5">
            <SectionHeading id="contact-where-heading" eyebrow={t('where.eyebrow')} title={t('where.title')} intro={t('where.body')} />
            <ul className="mt-7 border-t hairline">
              {NEARBY.map((key, i) => (
                <Reveal as="li" key={key} delay={i * 90} className="flex items-baseline justify-between gap-6 border-b py-3.5 hairline">
                  <span className="text-paper">{t(`where.nearby.${key}.name`)}</span>
                  <span className="shrink-0 text-right text-[0.9375rem] text-mist">{t(`where.nearby.${key}.distance`)}</span>
                </Reveal>
              ))}
            </ul>
            {company.address && <p className="mt-6 text-[1.0625rem] leading-relaxed text-sand">{company.address}</p>}
            {mapsHref && (
              <a
                href={mapsHref}
                target="_blank"
                rel="noopener noreferrer"
                className="group/map mt-3 inline-flex min-h-11 items-center gap-2 border-b border-sun/50 font-semibold text-paper transition-colors hover:border-sun"
              >
                {t('where.openMaps')}
                <ArrowUpRight aria-hidden className="size-4 transition-transform duration-300 group-hover/map:-translate-y-0.5 group-hover/map:translate-x-0.5" />
              </a>
            )}
          </div>
        </div>
      </Section>

      <QuoteBand photo="elephants-river" />
    </>
  );
}
