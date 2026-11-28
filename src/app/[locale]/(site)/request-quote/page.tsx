import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { ArrowRight } from 'lucide-react';
import { Link } from '@/i18n/navigation';
import { asFailureCode, issueFormToken, listRequestablePackages, looksLikeReference } from '@/lib/enquiries';
import { SERVICE_LINE_KEYS, formatDateRange, formatDuration } from '@/lib/format';
import { absoluteUrl, breadcrumbLd, buildMetadata } from '@/lib/seo';
import { routing } from '@/i18n/routing';
import { JsonLd } from '@/components/seo/JsonLd';
import { PageHero } from '@/components/media/PageHero';
import { Photo } from '@/components/media/Photo';
import { Reveal } from '@/components/motion/Reveal';
import { RevealImage } from '@/components/motion/RevealImage';
import { Breadcrumbs } from '@/components/site/Breadcrumbs';
import { Section } from '@/components/site/Section';
import { Confirmation } from '@/components/enquiries/Confirmation';
import { QuoteForm, type QuoteOption } from '@/components/enquiries/QuoteForm';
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
  const sent = typeof query.sent === 'string' && looksLikeReference(query.sent) ? query.sent : null;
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

  return (
    <>
      <JsonLd
        data={breadcrumbLd([
          { name: m('breadcrumbHome'), url: absoluteUrl(locale, '/') },
          { name: t('hero.crumb'), url: absoluteUrl(locale, '/request-quote') },
        ])}
      />

      <PageHero
        photo="safari-vehicle-grass"
        imageUrl={preselected?.heroImageUrl}
        imageAlt={preselected?.heroImageAlt}
        eyebrow={t('hero.eyebrow')}
        title={t('hero.title')}
        intro={t('hero.intro')}
        note={t('hero.note')}
        breadcrumb={<Breadcrumbs items={[{ label: m('breadcrumbHome'), href: '/' }, { label: t('hero.crumb') }]} />}
      />

      <Section tone="paper" space="md" id="request">
        {sent ? (
          <Confirmation kind="quote" reference={sent} className="mx-auto max-w-4xl" />
        ) : (
          <div className="grid gap-x-14 gap-y-12 lg:grid-cols-12">
            <div className="min-w-0 lg:col-span-7">
              {linkedTripUnavailable && (
                <p role="status" className="mb-9 rounded-[10px] border-l-4 border-ember bg-sand px-4 py-3 text-[0.9375rem] leading-relaxed text-ink/85">
                  {t('unavailable.body')}{' '}
                  <Link href="/contact" className="font-semibold text-teal underline decoration-teal/40 underline-offset-4 hover:decoration-teal">
                    {t('unavailable.link')}
                  </Link>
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
            </div>

            <aside aria-labelledby="request-how-heading" className="lg:col-span-5">
              <div className="lg:sticky lg:top-28">
                <div className="relative">
                  <RevealImage from="right" className="aspect-[4/3] rounded-[14px] lg:aspect-[5/4]">
                    <Photo name="lionesses-grass" fill sizes="(min-width: 1024px) 38vw, 92vw" />
                  </RevealImage>
                  {/* The steps card overlaps the foot of the photograph. */}
                  <div className="relative isolate -mt-16 ml-4 overflow-hidden rounded-[14px] bg-deep p-6 text-sand sm:ml-10 sm:p-7 lg:-mt-24 lg:ml-8">
                    <div aria-hidden className="contour-lines-light pointer-events-none absolute inset-0 -z-10" />
                    <h2 id="request-how-heading" className="text-[1.6rem] leading-tight text-paper">
                      {t('how.title')}
                    </h2>
                    <ol className="mt-5">
                      {HOW.map((key, i) => (
                        <Reveal as="li" key={key} delay={i * 110} className="flex gap-4 border-t py-4 hairline first:border-t-0 first:pt-0 last:pb-0">
                          <span aria-hidden className="font-display text-[1.6rem] leading-none text-sun">
                            {i + 1}
                          </span>
                          <div>
                            <p className="font-semibold text-paper">{t(`how.steps.${key}.title`)}</p>
                            <p className="mt-1 text-[0.9375rem] leading-relaxed text-mist">{t(`how.steps.${key}.body`)}</p>
                          </div>
                        </Reveal>
                      ))}
                    </ol>
                  </div>
                </div>

                <div className="mt-8 border-t border-ink/15 pt-6">
                  <p className="font-display text-[1.35rem] leading-tight text-ink">{t('help.title')}</p>
                  <p className="mt-1.5 text-ink/70">{t('help.body')}</p>
                  <Link
                    href="/plan-your-trip"
                    className="group/plan mt-2 inline-flex min-h-11 items-center gap-2 border-b border-teal/40 font-semibold text-teal transition-colors hover:border-teal"
                  >
                    {t('help.link')}
                    <ArrowRight aria-hidden className="size-4 transition-transform duration-300 group-hover/plan:translate-x-1" />
                  </Link>
                </div>
              </div>
            </aside>
          </div>
        )}
      </Section>
    </>
  );
}
