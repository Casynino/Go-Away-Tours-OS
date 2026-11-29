import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { ChevronDown } from 'lucide-react';
import { Link } from '@/i18n/navigation';
import { asFailureCode, issueFormToken, listRequestablePackages, verifySent } from '@/lib/enquiries';
import { SERVICE_LINE_KEYS, formatDateRange, formatDuration } from '@/lib/format';
import { absoluteUrl, breadcrumbLd, buildMetadata } from '@/lib/seo';
import { routing } from '@/i18n/routing';
import { JsonLd } from '@/components/seo/JsonLd';
import { PageHero } from '@/components/media/PageHero';
import { Breadcrumbs } from '@/components/site/Breadcrumbs';
import { Section } from '@/components/site/Section';
import { Confirmation } from '@/components/enquiries/Confirmation';
import { QuoteForm, type QuoteOption } from '@/components/enquiries/QuoteForm';
import styles from '@/components/enquiries/enquiries.module.css';
import { sendRequest, sendRequestPlain } from './actions';

type Props = { params: Promise<{ locale: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

const DAY_MS = 24 * 60 * 60 * 1000;
const HOW = ['send', 'check', 'decide'] as const;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: 'booking' });
  return buildMetadata({ locale, path: '/request-quote', title: t('meta.title'), description: t('meta.description') });
}

export default async function RequestQuotePage({ params, searchParams }: Props) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  const [query, t, f, m, packages] = await Promise.all([
    searchParams,
    getTranslations('booking'),
    getTranslations('forms'),
    getTranslations('meta'),
    listRequestablePackages(),
  ]);

  // A plain form post comes back here with the outcome in the address.
  const sent = verifySent('quote', query.sent, query.sig) ? query.sent : null;
  const failed = asFailureCode(typeof query.failed === 'string' ? query.failed : undefined);

  // ?tour=<slug> preselects a trip, but only one that is published and open for requests.
  const asked = typeof query.tour === 'string' ? query.tour.slice(0, 120) : '';
  const preselected = asked ? (packages.find((pkg) => pkg.slug === asked) ?? null) : null;
  const linkedTripUnavailable = asked !== '' && !preselected;

  const options: QuoteOption[] = packages.map((pkg) => ({
    slug: pkg.slug,
    title: pkg.title,
    line: m(SERVICE_LINE_KEYS[pkg.serviceLine]),
    duration: formatDuration(pkg.durationDays, pkg.durationNights, locale),
    places: pkg.destinationNames.join(', '),
    imageUrl: pkg.heroImageUrl,
    imageAlt: pkg.heroImageAlt,
    styles: pkg.travelStyles,
    tiers: pkg.accommodationTiers,
    departures: pkg.departures.map((slot) => ({
      id: slot.id,
      label: formatDateRange(slot.startDate, slot.endDate, locale),
      spotsLeft: slot.spotsLeft,
      note: slot.note,
    })),
  }));

  const now = new Date();
  const minDate = new Date(now.getTime() - DAY_MS).toISOString().slice(0, 10);
  const maxDate = new Date(Date.UTC(now.getUTCFullYear() + 3, now.getUTCMonth(), now.getUTCDate())).toISOString().slice(0, 10);

  // The three steps of a request: a fold on phones, an open list from tablets up.
  const steps = (
    <ol className="md:grid md:grid-cols-3 md:gap-x-6 lg:block">
      {HOW.map((key, i) => (
        <li key={key} className="relative pb-4 pl-10 last:pb-0 md:pb-0 lg:pb-4">
          {i < HOW.length - 1 && <span aria-hidden className="absolute bottom-0 left-[0.8125rem] top-8 w-px bg-ink/15 md:hidden lg:block" />}
          <span aria-hidden className="absolute left-0 top-0 grid size-[1.6875rem] place-items-center rounded-full border border-teal/50 bg-paper text-[0.8125rem] font-semibold text-teal">
            {i + 1}
          </span>
          <p className="pt-0.5 font-semibold leading-snug text-ink">{t(`how.steps.${key}.title`)}</p>
          <p className="mt-1 text-[0.9375rem] leading-relaxed text-ink/70">{t(`how.steps.${key}.body`)}</p>
        </li>
      ))}
    </ol>
  );

  return (
    <>
      <JsonLd
        data={breadcrumbLd([
          { name: m('breadcrumbHome'), url: absoluteUrl(locale, '/') },
          { name: t('hero.crumb'), url: absoluteUrl(locale, '/request-quote') },
        ])}
      />

      {/* The picture is the chosen trip's when the visitor came from one. How a request works rides on the sheet. */}
      <PageHero
        photo="safari-vehicle-grass"
        imageUrl={preselected?.heroImageUrl}
        imageAlt={preselected?.heroImageAlt}
        panel="sheet"
        eyebrow={t('hero.eyebrow')}
        title={t('hero.title')}
        intro={t('hero.intro')}
        note={t('hero.note')}
        breadcrumb={<Breadcrumbs items={[{ label: m('breadcrumbHome'), href: '/' }, { label: t('hero.crumb') }]} />}
      >
        <details className={`${styles.fold} -my-2 border-t border-ink/10 md:hidden`}>
          <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-4 font-semibold text-ink [&::-webkit-details-marker]:hidden">
            {t('how.title')}
            <ChevronDown aria-hidden className={`${styles.foldMark} size-[1.125rem] text-ink/55`} />
          </summary>
          <div className="pb-3 pt-2">{steps}</div>
        </details>
        <div className="hidden border-t border-ink/10 pt-5 md:block">
          <h2 className="mb-4 font-sans text-[0.8125rem] font-semibold tracking-normal text-teal">{t('how.title')}</h2>
          {steps}
        </div>
      </PageHero>

      <Section space="md" id="request" className="scroll-mt-20">
        {sent ? (
          <Confirmation kind="quote" reference={sent} className="mx-auto max-w-3xl" />
        ) : (
          <>
            {linkedTripUnavailable && (
              <p role="status" className="mb-8 flex max-w-3xl gap-2.5 rounded-[16px] bg-ember/[0.08] px-4 py-3.5 text-[0.9375rem] leading-relaxed text-ink/85">
                <span>
                  {t('unavailable.body')}{' '}
                  <Link href="/contact" className="font-semibold text-teal underline decoration-teal/40 underline-offset-4 hover:decoration-teal">
                    {t('unavailable.link')}
                  </Link>
                </span>
              </p>
            )}
            <QuoteForm
              locale={locale}
              token={issueFormToken('quote')}
              send={sendRequest}
              sendPlain={sendRequestPlain}
              failure={failed ? f(`status.${failed}`) : undefined}
              options={options}
              initialSlug={preselected?.slug ?? null}
              minDate={minDate}
              maxDate={maxDate}
            />
          </>
        )}
      </Section>

      <Section tone="window">{t('window')}</Section>
    </>
  );
}
