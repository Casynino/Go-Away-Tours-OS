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
import { Reveal } from '@/components/motion/Reveal';
import { Breadcrumbs } from '@/components/site/Breadcrumbs';
import { ButtonLink } from '@/components/site/ButtonLink';
import { QuoteBand } from '@/components/site/QuoteBand';
import { Section } from '@/components/site/Section';
import { ROUTES } from '@/components/site/nav';
import { EmptyJournal } from '@/components/editorial/EmptyJournal';
import { JournalNav } from '@/components/editorial/JournalNav';
import { Pagination, parsePage } from '@/components/editorial/Pagination';
import { TestimonialCard, type TestimonialLabels } from '@/components/editorial/TestimonialCard';

type Props = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

const PER_PAGE = 9;
// A quote longer than this is not set in the large opening type.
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

  const [t, m, c, nav, result] = await Promise.all([
    getTranslations('testimonials'),
    getTranslations('meta'),
    getTranslations('common'),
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

  return (
    <>
      <JsonLd
        data={breadcrumbLd([
          { name: m('breadcrumbHome'), url: absoluteUrl(locale, '/') },
          { name: nav('reviews'), url: absoluteUrl(locale, ROUTES.reviews) },
        ])}
      />

      <PageHero
        panel="sheet"
        photo="dhow-silhouette"
        eyebrow={t('eyebrow')}
        title={t('title')}
        intro={empty ? undefined : t('intro')}
        note={t('note')}
        breadcrumb={<Breadcrumbs tone="night" items={[{ label: m('breadcrumbHome'), href: '/' }, { label: nav('reviews') }]} />}
      >
        <JournalNav current="reviews" />
      </PageHero>

      {empty ? (
        <EmptyJournal
          headingId="reviews-empty"
          photo="giraffe-golden"
          clips={['zanzibar-coast', 'lioness-walk']}
          pauseLabel={c('video.pause')}
          playLabel={c('video.play')}
          note={t('empty.note')}
          title={t('empty.title')}
          text={t('empty.text')}
          footer={
            <>
              <h3 className="font-sans text-base font-semibold tracking-normal text-ink">{t('empty.shareTitle')}</h3>
              <p className="mt-1 leading-relaxed text-ink/75">{t('empty.shareText')}</p>
              <ButtonLink href={ROUTES.contact} tone="paper" variant="ghost" className="-ml-5 mt-2">
                {t('empty.shareCta')}
              </ButtonLink>
            </>
          }
        >
          <ButtonLink href={ROUTES.plan} tone="paper">
            {nav('plan')}
          </ButtonLink>
          <ButtonLink href={ROUTES.contact} tone="paper" variant="secondary">
            {t('empty.contact')}
          </ButtonLink>
        </EmptyJournal>
      ) : (
        <Section space="md" labelledBy="reviews-list">
          <h2 id="reviews-list" className="sr-only">
            {t('listLabel')}
          </h2>

          {lead && (
            <Reveal>
              <TestimonialCard testimonial={lead} labels={labelsFor(lead)} variant="lead" />
            </Reveal>
          )}

          {rest.length > 0 && (
            // A swipe row on phones, staggered columns from tablets up.
            <ul
              className={cn(
                'rail-track -mx-4 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-3 md:mx-0 md:block md:columns-2 md:gap-5 md:overflow-visible md:px-0 md:pb-0 lg:columns-3 lg:gap-6',
                lead && 'mt-4 md:mt-6',
              )}
            >
              {rest.map((item, i) => (
                <Reveal
                  as="li"
                  key={item.id}
                  delay={Math.min(i, 5) * 70}
                  className={cn('shrink-0 snap-start md:mb-5 md:w-auto md:break-inside-avoid lg:mb-6', rest.length > 1 ? 'w-[84%] sm:w-[58%]' : 'w-full')}
                >
                  <TestimonialCard testimonial={item} labels={labelsFor(item)} />
                </Reveal>
              ))}
            </ul>
          )}

          <p className="mt-5 max-w-[68ch] text-[0.8125rem] leading-relaxed text-ink/60 md:mt-8 md:text-sm">{t('disclosure')}</p>

          <Pagination
            basePath={ROUTES.reviews}
            page={page}
            pageCount={pageCount}
            label={t('pagination.label')}
            previousLabel={t('pagination.previous')}
            nextLabel={t('pagination.next')}
            status={m('pageOf', { page, pageCount })}
          />
        </Section>
      )}

      <Section tone="window">{t('window')}</Section>

      {!empty && <QuoteBand photo="elephants-river" />}
    </>
  );
}
