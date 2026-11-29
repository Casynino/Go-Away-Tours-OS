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
    listRequestablePackages(locale),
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

  // The three steps of a request: a fold above the form on phones and tablets, a small panel beside it on a laptop.
  const steps = (
    <ol className="space-y-3">
      {HOW.map((key, i) => (
        <li key={key} className="flex gap-3">
          <span aria-hidden className="mt-px grid size-5 shrink-0 place-items-center rounded-full bg-sun text-[0.6875rem] font-bold text-night">
            {i + 1}
          </span>
          <span className="min-w-0">
            <span className="block text-[0.875rem] font-semibold leading-snug text-paper">{t(`how.steps.${key}.title`)}</span>
            <span className="mt-0.5 block text-[0.8125rem] leading-snug text-mist">{t(`how.steps.${key}.body`)}</span>
          </span>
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

      {/* The picture is the chosen trip's when the visitor came from one. On phones the header is words only. */}
      <PageHero
        photo="safari-vehicle-grass"
        imageUrl={preselected?.heroImageUrl}
        imageAlt={preselected?.heroImageAlt}
        eyebrow={t('hero.eyebrow')}
        title={t('hero.title')}
        intro={t('hero.intro')}
        note={t('hero.note')}
        breadcrumb={<Breadcrumbs items={[{ label: m('breadcrumbHome'), href: '/' }, { label: t('hero.crumb') }]} />}
        className="max-md:pb-4 max-md:[&>div>div:nth-child(2)]:hidden"
      />

      <Section space="none" id="request" className="scroll-mt-20 pb-12 md:pb-16">
        {sent ? (
          <Confirmation kind="quote" reference={sent} className="mx-auto max-w-3xl" />
        ) : (
          <>
            {linkedTripUnavailable && (
              <p role="status" className="mb-3 rounded-[10px] border border-danger/35 bg-danger/10 px-3.5 py-2.5 text-[0.875rem] leading-relaxed text-sand">
                {t('unavailable.body')}{' '}
                <Link href="/contact" className="font-semibold text-paper underline decoration-paper/40 underline-offset-4 hover:decoration-sun">
                  {t('unavailable.link')}
                </Link>
              </p>
            )}
            <details className={`${styles.fold} glass mb-3 px-4 lg:hidden`}>
              <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-4 text-[0.875rem] font-semibold text-paper [&::-webkit-details-marker]:hidden">
                {t('how.title')}
                <ChevronDown aria-hidden className={`${styles.foldMark} size-4 text-mist`} />
              </summary>
              <div className="pb-4 pt-1">{steps}</div>
            </details>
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
              aside={
                <div className="glass p-4">
                  <h2 className="mb-3 font-sans text-[0.8125rem] font-semibold tracking-normal text-mist">{t('how.title')}</h2>
                  {steps}
                </div>
              }
            />
          </>
        )}
      </Section>
    </>
  );
}
