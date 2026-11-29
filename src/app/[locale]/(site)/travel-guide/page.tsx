import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { routing } from '@/i18n/routing';
import { listGuides } from '@/lib/catalog';
import { formatDate, isoDate } from '@/lib/format';
import { absoluteUrl, breadcrumbLd, buildMetadata } from '@/lib/seo';
import { JsonLd } from '@/components/seo/JsonLd';
import { PageHero } from '@/components/media/PageHero';
import { Breadcrumbs } from '@/components/site/Breadcrumbs';
import { ButtonLink } from '@/components/site/ButtonLink';
import { Link } from '@/i18n/navigation';
import { QuoteBand } from '@/components/site/QuoteBand';
import { ROUTES } from '@/components/site/nav';
import { EmptyJournal } from '@/components/editorial/EmptyJournal';
import { GuideLead } from '@/components/editorial/GuideLead';
import { GuideRow } from '@/components/editorial/GuideRow';
import { JournalNav } from '@/components/editorial/JournalNav';
import { Pagination, parsePage } from '@/components/editorial/Pagination';
import { H3, QUIET } from '@/components/editorial/ui';

type Props = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

// One lead article and six in the list.
const PER_PAGE = 7;

// Swahili stays as it is in every language; only the meaning is translated.
const WORDS = [
  ['karibu', 'Karibu'],
  ['asante', 'Asante'],
  ['polePole', 'Pole pole'],
  ['safariNjema', 'Safari njema'],
  ['habari', 'Habari?'],
  ['hakunaShida', 'Hakuna shida'],
  ['twende', 'Twende'],
  ['lalaSalama', 'Lala salama'],
] as const;

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const [{ locale }, sp] = await Promise.all([params, searchParams]);
  if (!hasLocale(routing.locales, locale)) return {};
  const [t, m] = await Promise.all([
    getTranslations({ locale, namespace: 'guides' }),
    getTranslations({ locale, namespace: 'meta' }),
  ]);
  const page = parsePage(sp.page);
  const title = t('metaTitle');
  if (page === 1) return buildMetadata({ locale, path: ROUTES.travelGuide, title, description: t('metaDescription') });
  const { pageCount } = await listGuides({ page, perPage: PER_PAGE });
  return buildMetadata({
    locale,
    path: ROUTES.travelGuide,
    title: `${title} (${m('pageOf', { page, pageCount })})`,
    description: t('metaDescription'),
    // Later pages only repeat the list; the first page is the one to index.
    noindex: true,
  });
}

export default async function TravelGuidePage({ params, searchParams }: Props) {
  const [{ locale }, sp] = await Promise.all([params, searchParams]);
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  const [t, m, nav, guides] = await Promise.all([
    getTranslations('guides'),
    getTranslations('meta'),
    getTranslations('nav'),
    listGuides({ page: parsePage(sp.page), perPage: PER_PAGE }),
  ]);

  const { items, page, pageCount } = guides;
  // A page number past the end is a dead link, not an empty journal.
  if (page > pageCount) notFound();
  const lead = page === 1 ? items[0] : undefined;
  const rest = lead ? items.slice(1) : items;
  const when = (value: string | null) => ({
    date: value ? formatDate(value, locale, 'medium') : '',
    dateTime: value ? isoDate(value) : '',
  });

  // A small Swahili phrasebook in one glass card. It sits in whichever column is shorter.
  const words = (
    <section aria-labelledby="guides-words" className="glass @container order-3 p-4 sm:p-5">
      <h2 id="guides-words" className="font-display text-[1.3rem] leading-tight text-paper sm:text-[1.45rem]">
        {t('words.title')}
      </h2>
      <p className="mt-1 max-w-[52ch] text-[0.875rem] leading-snug text-mist">{t('words.intro')}</p>
      <dl aria-label={t('words.label')} className="mt-3.5 grid grid-cols-2 gap-x-5 gap-y-3 border-t border-white/10 pt-3.5 @lg:grid-cols-4 @5xl:grid-cols-8">
        {WORDS.map(([key, word]) => (
          <div key={key} className="min-w-0">
            <dt lang="sw" className="font-display text-[1.0625rem] leading-tight text-sun">
              {word}
            </dt>
            <dd className="mt-0.5 text-[0.8125rem] leading-snug text-sand/85">{t(`words.items.${key}`)}</dd>
          </div>
        ))}
      </dl>
    </section>
  );

  const list = rest.length > 0 && (
    <section aria-labelledby="guides-list" className="order-2 min-w-0">
      <h2 id="guides-list" className={H3}>
        {lead ? t('list.title') : t('list.earlier')}
      </h2>
      <ol className={lead ? 'mt-2.5 grid gap-2.5' : 'mt-2.5 grid gap-2.5 sm:grid-cols-2 sm:gap-3 2xl:grid-cols-3'}>
        {rest.map((guide) => (
          <li key={guide.slug}>
            <GuideRow guide={guide} {...when(guide.publishedAt)} />
          </li>
        ))}
      </ol>
    </section>
  );

  // With few guides the phrasebook fills the space under the list; with many it goes under the lead article.
  const wordsBesideLead = rest.length <= 3;

  return (
    <>
      <JsonLd
        data={breadcrumbLd([
          { name: m('breadcrumbHome'), url: absoluteUrl(locale, '/') },
          { name: nav('travelGuide'), url: absoluteUrl(locale, ROUTES.travelGuide) },
        ])}
      />

      <PageHero
        photo="serengeti-balloons"
        eyebrow={t('eyebrow')}
        title={t('title')}
        intro={t('intro')}
        breadcrumb={<Breadcrumbs items={[{ label: m('breadcrumbHome'), href: '/' }, { label: nav('travelGuide') }]} />}
      >
        <JournalNav current="travelGuide" />
      </PageHero>

      {items.length === 0 ? (
        <EmptyJournal headingId="guides-empty" photo="safari-vehicle-road" note={t('empty.note')} title={t('empty.title')} text={t('empty.text')}>
          <ButtonLink href={ROUTES.faq}>{t('empty.faq')}</ButtonLink>
          <Link href={ROUTES.contact} className={QUIET}>
            {t('empty.contact')}
          </Link>
        </EmptyJournal>
      ) : (
        <div className="column pb-2 pt-1 md:pt-2">
          {lead ? (
            // Two columns on wide screens: the lead article, and the rest as a compact list beside it.
            <div className="flex flex-col gap-4 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.06fr)] lg:items-start lg:gap-x-6 xl:gap-x-8">
              <div className="max-lg:contents lg:flex lg:flex-col lg:gap-4">
                <div className="order-1">
                  <GuideLead guide={lead} label={t('lead.label')} readLabel={t('lead.read')} {...when(lead.publishedAt)} />
                </div>
                {!wordsBesideLead && words}
              </div>
              <div className="max-lg:contents lg:flex lg:flex-col lg:gap-4">
                {list}
                {wordsBesideLead && words}
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              {list}
              {words}
            </div>
          )}

          <Pagination
            basePath={ROUTES.travelGuide}
            page={page}
            pageCount={pageCount}
            label={t('pagination.label')}
            previousLabel={t('pagination.previous')}
            nextLabel={t('pagination.next')}
            status={m('pageOf', { page, pageCount })}
          />
        </div>
      )}

      <QuoteBand />
    </>
  );
}
