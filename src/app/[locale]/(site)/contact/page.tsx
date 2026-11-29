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

      {/* The office details ride on an ivory sheet over the foot of the photograph. */}
      <PageHero
        photo="kili-peak"
        imageClassName="object-[50%_42%]"
        panel="sheet"
        eyebrow={t('hero.eyebrow')}
        title={t('hero.title')}
        intro={t('hero.intro')}
        note={t('hero.note')}
        breadcrumb={<Breadcrumbs items={[{ label: m('breadcrumbHome'), href: '/' }, { label: t('hero.crumb') }]} />}
      >
        <h2 className="font-sans text-[0.8125rem] font-semibold tracking-normal text-teal">{t('panel.title')}</h2>
        <ContactPanel
          className="mt-2.5"
          settings={settings}
          mapsHref={mapsHref}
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
        <p className="mt-3.5 text-sm leading-relaxed text-ink/60">{t('panel.timeNote')}</p>
      </PageHero>

      <Section space="md" labelledBy="contact-form-heading">
        <div className="grid gap-x-10 gap-y-10 md:grid-cols-12 lg:gap-x-16">
          <div className="min-w-0 md:col-span-7">
            <SectionHeading
              id="contact-form-heading"
              eyebrow={t('form.eyebrow')}
              title={t('form.title')}
              intro={t('form.intro')}
              action={{ href: '/request-quote', label: m('requestQuote') }}
            />
            <div className="mt-6 scroll-mt-24 md:mt-9" id="form">
              {sent ? (
                <Confirmation kind="contact" reference={sent} />
              ) : (
                <ContactForm
                  locale={locale}
                  token={issueFormToken('contact')}
                  send={sendContact}
                  sendPlain={sendContactPlain}
                  failure={failed ? f(`status.${failed}`) : undefined}
                />
              )}
            </div>
          </div>

          {/* A tall photograph keeps the form company from tablets up; its caption card overlaps the corner. */}
          <aside className="hidden md:col-span-5 md:block">
            <figure className="sticky top-24">
              <RevealImage from="right" className="aspect-[4/5] rounded-card shadow-card lg:aspect-[5/6]">
                <Photo name="safari-vehicle-road" fill sizes="(min-width: 1280px) 30rem, 40vw" />
              </RevealImage>
              <figcaption className="relative z-10 -mt-14 ml-4 mr-8 rounded-[18px] border border-ink/8 bg-paper px-4 py-3.5 shadow-card lg:-ml-8 lg:mr-16 lg:px-5 lg:py-4">
                <span className="block -rotate-1 font-script text-[1.5rem] leading-none text-teal">{t('panel.photoNote')}</span>
                <span className="mt-1.5 block text-[0.9375rem] leading-snug text-ink/70">{t('panel.photoCaption')}</span>
              </figcaption>
            </figure>
          </aside>
        </div>
      </Section>

      <Section tone="window">{t('window')}</Section>

      <Section tone="sheet-sand" space="md" labelledBy="contact-where-heading">
        <div className="grid items-center gap-x-10 gap-y-7 md:grid-cols-12 lg:gap-x-16">
          <div className="md:col-span-5 md:col-start-8 md:row-start-1">
            <SectionHeading id="contact-where-heading" eyebrow={t('where.eyebrow')} title={t('where.title')} intro={t('where.body')} />
          </div>
          <Reveal className="md:col-span-7 md:col-start-1 md:row-span-2 md:row-start-1">
            <div className="rounded-card border border-ink/8 bg-paper p-2.5 shadow-card sm:p-5 lg:p-7">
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
          <div className="md:col-span-5 md:col-start-8 md:row-start-2 md:self-start">
            <ul className="border-t border-ink/12">
              {NEARBY.map((key, i) => (
                <Reveal as="li" key={key} delay={i * 90} className="flex items-baseline justify-between gap-5 border-b border-ink/12 py-3">
                  <span className="font-medium leading-snug text-ink">{t(`where.nearby.${key}.name`)}</span>
                  <span className="shrink-0 text-right text-[0.9375rem] text-ink/65">{t(`where.nearby.${key}.distance`)}</span>
                </Reveal>
              ))}
            </ul>
            {company.address && <p className="mt-5 leading-relaxed text-ink/75">{company.address}</p>}
            {mapsHref && (
              <a
                href={mapsHref}
                target="_blank"
                rel="noopener noreferrer"
                className="group/map mt-1 inline-flex min-h-11 items-center gap-1.5 font-semibold text-teal transition-colors hover:text-forest"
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
