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
import { Reveal } from '@/components/motion/Reveal';
import { Breadcrumbs } from '@/components/site/Breadcrumbs';
import { ButtonLink } from '@/components/site/ButtonLink';
import { QuoteBand } from '@/components/site/QuoteBand';
import { Section } from '@/components/site/Section';
import { SectionHeading } from '@/components/site/SectionHeading';
import { ROUTES } from '@/components/site/nav';
import { EmptyJournal } from '@/components/editorial/EmptyJournal';
import { GuideLead } from '@/components/editorial/GuideLead';
import { GuideRow } from '@/components/editorial/GuideRow';
import { JournalNav } from '@/components/editorial/JournalNav';
import { Pagination, parsePage } from '@/components/editorial/Pagination';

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

  const [t, m, c, nav, guides] = await Promise.all([
    getTranslations('guides'),
    getTranslations('meta'),
    getTranslations('common'),
    getTranslations('nav'),
    listGuides({ page: parsePage(sp.page), perPage: PER_PAGE }),
  ]);

  const { items, page, pageCount } = guides;
  // A page number past the end is a dead link, not an empty journal.
  if (page > pageCount) notFound();
  const lead = page === 1 ? items[0] : undefined;
  const rest = lead ? items.slice(1) : items;
  const when = (value: string | null) => ({
    date: value ? formatDate(value, locale, 'long') : '',
    dateTime: value ? isoDate(value) : '',
  });

  return (
    <>
      <JsonLd
        data={breadcrumbLd([
          { name: m('breadcrumbHome'), url: absoluteUrl(locale, '/') },
          { name: nav('travelGuide'), url: absoluteUrl(locale, ROUTES.travelGuide) },
        ])}
      />

      <PageHero
        clips={['savannah-aerial', 'giraffe', 'zebras']}
        portraitClip="elephant-portrait"
        pauseLabel={c('video.pause')}
        playLabel={c('video.play')}
        eyebrow={t('eyebrow')}
        title={t('title')}
        intro={t('intro')}
        note={t('note')}
        breadcrumb={<Breadcrumbs items={[{ label: m('breadcrumbHome'), href: '/' }, { label: nav('travelGuide') }]} />}
      />
      <JournalNav current="travelGuide" />

      {items.length === 0 ? (
        <EmptyJournal
          headingId="guides-empty"
          photo="safari-vehicle-road"
          note={t('empty.note')}
          title={t('empty.title')}
          text={t('empty.text')}
        >
          <ButtonLink href={ROUTES.faq} tone="paper">
            {t('empty.faq')}
          </ButtonLink>
          <ButtonLink href={ROUTES.contact} tone="paper" variant="secondary">
            {t('empty.contact')}
          </ButtonLink>
        </EmptyJournal>
      ) : (
        <Section tone="paper" labelledBy={rest.length > 0 ? 'guides-list' : undefined}>
          {lead && (
            <GuideLead
              guide={lead}
              label={t('lead.label')}
              note={t('lead.note')}
              readLabel={t('lead.read')}
              {...when(lead.publishedAt)}
            />
          )}

          {rest.length > 0 && (
            <div className={lead ? 'mt-16 lg:mt-24' : undefined}>
              <SectionHeading
                id="guides-list"
                tone="paper"
                eyebrow={lead ? t('list.eyebrow') : t('eyebrow')}
                title={lead ? t('list.title') : t('list.earlier')}
              />
              <ol className="mt-8 border-b border-ink/15 lg:mt-10">
                {rest.map((guide, i) => (
                  <Reveal as="li" key={guide.slug} delay={Math.min(i, 4) * 70}>
                    <GuideRow guide={guide} index={(page - 1) * PER_PAGE + i + (lead ? 2 : 1)} {...when(guide.publishedAt)} />
                  </Reveal>
                ))}
              </ol>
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
        </Section>
      )}

      {/* A small Swahili phrasebook, set out like a page of vocabulary. */}
      <Section tone="deep" space="md" labelledBy="guides-words">
        <SectionHeading id="guides-words" align="split" eyebrow={t('words.eyebrow')} title={t('words.title')} intro={t('words.intro')} />
        <dl aria-label={t('words.label')} className="mt-9 grid grid-cols-2 border-t hairline md:grid-cols-4 lg:mt-12">
          {WORDS.map(([key, word], i) => (
            <Reveal key={key} delay={(i % 4) * 70} className="border-b py-5 pr-4 hairline md:py-7">
              <dt lang="sw" className="font-display text-[1.6rem] leading-none text-paper lg:text-[2.25rem]">
                {word}
              </dt>
              <dd className="mt-2 text-[0.95rem] leading-snug text-mist">{t(`words.items.${key}`)}</dd>
            </Reveal>
          ))}
        </dl>
      </Section>

      <QuoteBand />
    </>
  );
}
