import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { routing } from '@/i18n/routing';
import { listTestimonials, type TestimonialData } from '@/lib/catalog';
import { formatDate, isoDate } from '@/lib/format';
import { absoluteUrl, breadcrumbLd, buildMetadata } from '@/lib/seo';
import { cn } from '@/lib/cn';
import { JsonLd } from '@/components/seo/JsonLd';
import { PageHero } from '@/components/media/PageHero';
import { Breadcrumbs } from '@/components/site/Breadcrumbs';
import { ButtonLink } from '@/components/site/ButtonLink';
import { Link } from '@/i18n/navigation';
import { QuoteBand } from '@/components/site/QuoteBand';
import { ROUTES } from '@/components/site/nav';
import { EmptyJournal } from '@/components/editorial/EmptyJournal';
import { JournalNav } from '@/components/editorial/JournalNav';
import { Pagination, parsePage } from '@/components/editorial/Pagination';
import { TestimonialCard, type TestimonialLabels } from '@/components/editorial/TestimonialCard';
import { QUIET } from '@/components/editorial/ui';
import { NudgeArrow } from '@/components/site/NudgeArrow';

type Props = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

const PER_PAGE = 9;
// A quote longer than this is not set in the larger opening type.
const LEAD_MAX_LENGTH = 240;

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const [{ locale }, sp] = await Promise.all([params, searchParams]);
  if (!hasLocale(routing.locales, locale)) return {};
  const [t, m] = await Promise.all([
    getTranslations({ locale, namespace: 'testimonials' }),
    getTranslations({ locale, namespace: 'meta' }),
  ]);
  const page = parsePage(sp.page);
  if (page === 1) return buildMetadata({ locale, path: ROUTES.reviews, title: t('metaTitle'), description: t('metaDescription') });
  const { pageCount } = await listTestimonials({ page, perPage: PER_PAGE });
  return buildMetadata({
    locale,
    path: ROUTES.reviews,
    title: `${t('metaTitle')} (${m('pageOf', { page, pageCount })})`,
    description: t('metaDescription'),
    noindex: true,
  });
}

// No Review or AggregateRating structured data on this page: the reviews are not independently verified.
export default async function TestimonialsPage({ params, searchParams }: Props) {
  const [{ locale }, sp] = await Promise.all([params, searchParams]);
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  const [t, m, nav, result] = await Promise.all([
    getTranslations('testimonials'),
    getTranslations('meta'),
    getTranslations('nav'),
    listTestimonials({ page: parsePage(sp.page), perPage: PER_PAGE }),
  ]);

  const { items, page, pageCount } = result;
  if (page > pageCount) notFound();
  const empty = items.length === 0;

  const labelsFor = (item: TestimonialData): TestimonialLabels => ({
    rating: item.rating !== null ? t('rating', { rating: item.rating }) : undefined,
    travelled: item.travelDate ? t('travelled', { date: formatDate(item.travelDate, locale, 'monthYear') }) : '',
    travelledDateTime: item.travelDate ? isoDate(item.travelDate) : '',
    viewTrip: t('viewTrip'),
  });

  const lead = page === 1 ? items.find((item) => item.quote.length <= LEAD_MAX_LENGTH) : undefined;
  const rest = lead ? items.filter((item) => item.id !== lead.id) : items;

  // "Travelled with us?": the way for a traveller to send their own words. Shown with or without reviews.
  const share = (
    <>
      <h3 className="font-display text-[1.25rem] leading-tight text-paper">{t('empty.shareTitle')}</h3>
      <p className="mt-1.5 text-[0.875rem] leading-relaxed text-mist">{t('empty.shareText')}</p>
      <Link href={ROUTES.contact} className={cn(QUIET, 'mt-2 self-start')}>
        {t('empty.shareCta')}
      </Link>
    </>
  );

  return (
    <>
      <JsonLd
        data={breadcrumbLd([
          { name: m('breadcrumbHome'), url: absoluteUrl(locale, '/') },
          { name: nav('reviews'), url: absoluteUrl(locale, ROUTES.reviews) },
        ])}
      />

      <PageHero
        photo="dhow-silhouette"
        eyebrow={t('eyebrow')}
        title={t('title')}
        intro={empty ? undefined : t('intro')}
        breadcrumb={<Breadcrumbs items={[{ label: m('breadcrumbHome'), href: '/' }, { label: nav('reviews') }]} />}
      >
        <JournalNav current="reviews" />
      </PageHero>

      {empty ? (
        <EmptyJournal headingId="reviews-empty" photo="giraffe-golden" note={t('empty.note')} title={t('empty.title')} text={t('empty.text')} footer={share}>
          <ButtonLink href={ROUTES.plan}>
            {nav('plan')}
            <NudgeArrow />
          </ButtonLink>
          <Link href={ROUTES.contact} className={QUIET}>
            {t('empty.contact')}
          </Link>
        </EmptyJournal>
      ) : (
        <section aria-labelledby="reviews-list" className="column pb-2 pt-1 md:pt-2">
          <h2 id="reviews-list" className="sr-only">
            {t('listLabel')}
          </h2>

          <div className={cn('grid gap-3 lg:gap-4', lead && rest.length > 0 && 'lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:items-start')}>
            {/* The opening review and the way to send one stay in view beside the rest on wide screens. */}
            {lead && (
              <div className={cn('grid gap-3 lg:gap-4', rest.length > 0 ? 'lg:sticky lg:top-24' : 'lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]')}>
                <TestimonialCard testimonial={lead} labels={labelsFor(lead)} variant="lead" />
                <div className="glass flex flex-col justify-center p-4 max-lg:hidden sm:p-5">{share}</div>
              </div>
            )}

            {rest.length > 0 && (
              // A swipe row on phones, staggered columns from tablets up.
              <ul
                className={cn(
                  'rail-track -mx-5 flex snap-x snap-mandatory scroll-px-5 gap-2.5 overflow-x-auto px-5 md:mx-0 md:block md:gap-4 md:overflow-visible md:px-0',
                  lead ? 'md:columns-2 2xl:columns-3' : 'md:columns-2 lg:columns-3 2xl:columns-4',
                )}
              >
                {rest.map((item) => (
                  <li key={item.id} className={cn('shrink-0 snap-start md:mb-4 md:w-auto md:break-inside-avoid', rest.length > 1 ? 'w-[84%] sm:w-[58%]' : 'w-full')}>
                    <TestimonialCard testimonial={item} labels={labelsFor(item)} />
                  </li>
                ))}
              </ul>
            )}
          </div>

          <p className="mt-3 max-w-[68ch] text-xs leading-relaxed text-mist on-world">{t('disclosure')}</p>

          <Pagination
            basePath={ROUTES.reviews}
            page={page}
            pageCount={pageCount}
            label={t('pagination.label')}
            previousLabel={t('pagination.previous')}
            nextLabel={t('pagination.next')}
            status={m('pageOf', { page, pageCount })}
          />

          {/* On phones, and on later pages, the way to send a review comes after the list. */}
          <div className={cn('glass mt-4 flex max-w-[34rem] flex-col p-4 sm:p-5', lead && 'lg:hidden')}>{share}</div>
        </section>
      )}

      {!empty && <QuoteBand photo="elephants-river" />}
    </>
  );
}
