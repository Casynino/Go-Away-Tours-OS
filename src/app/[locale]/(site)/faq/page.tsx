import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { routing } from '@/i18n/routing';
import { listFaqs } from '@/lib/catalog';
import { absoluteUrl, breadcrumbLd, buildMetadata, faqPageLd } from '@/lib/seo';
import { JsonLd } from '@/components/seo/JsonLd';
import { PageHero } from '@/components/media/PageHero';
import { Photo } from '@/components/media/Photo';
import { RevealImage } from '@/components/motion/RevealImage';
import { Breadcrumbs } from '@/components/site/Breadcrumbs';
import { ButtonLink } from '@/components/site/ButtonLink';
import { Section } from '@/components/site/Section';
import { SectionHeading } from '@/components/site/SectionHeading';
import { WhatsAppButton } from '@/components/site/WhatsAppButton';
import { ROUTES } from '@/components/site/nav';
import { EmptyJournal } from '@/components/editorial/EmptyJournal';
import { FaqExplorer, type FaqExplorerGroup } from '@/components/editorial/FaqExplorer';
import { JournalNav } from '@/components/editorial/JournalNav';
import { splitParagraphs } from '@/components/editorial/reading';

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: 'faq' });
  return buildMetadata({ locale, path: ROUTES.faq, title: t('metaTitle'), description: t('metaDescription') });
}

export default async function FaqPage({ params }: Props) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  const [t, m, nav, faqGroups] = await Promise.all([
    getTranslations('faq'),
    getTranslations('meta'),
    getTranslations('nav'),
    listFaqs(),
  ]);

  const groups: FaqExplorerGroup[] = faqGroups
    .filter((group) => group.items.length > 0)
    .map((group, i) => ({
      id: `topic-${i + 1}`,
      label: group.category || t('general'),
      items: group.items.map((item) => ({ id: item.id, question: item.question, paragraphs: splitParagraphs(item.answer) })),
    }));
  // Structured data lists exactly the questions printed on this page.
  const shown = faqGroups.flatMap((group) => group.items);
  const total = shown.length;

  return (
    <>
      <JsonLd
        data={[
          faqPageLd(shown.map(({ question, answer }) => ({ question, answer }))),
          breadcrumbLd([
            { name: m('breadcrumbHome'), url: absoluteUrl(locale, '/') },
            { name: nav('faq'), url: absoluteUrl(locale, ROUTES.faq) },
          ]),
        ]}
      />

      <PageHero
        panel="sheet"
        photo="safari-vehicle-road"
        eyebrow={t('eyebrow')}
        title={t('title')}
        intro={t('intro')}
        note={t('note')}
        breadcrumb={<Breadcrumbs tone="night" items={[{ label: m('breadcrumbHome'), href: '/' }, { label: nav('faq') }]} />}
      >
        <JournalNav current="faq" />
      </PageHero>

      {total === 0 ? (
        <EmptyJournal headingId="faq-empty" photo="kili-trail" note={t('empty.note')} title={t('empty.title')} text={t('empty.text')}>
          <ButtonLink href={ROUTES.contact} tone="paper">
            {t('empty.contact')}
          </ButtonLink>
          <ButtonLink href={ROUTES.travelGuide} tone="paper" variant="secondary">
            {t('empty.guide')}
          </ButtonLink>
        </EmptyJournal>
      ) : (
        <Section tone="sheet-sand" space="md">
          <FaqExplorer
            groups={groups}
            footnote={t('disclaimer')}
            labels={{
              topics: t('topics'),
              all: t('all'),
              searchLabel: t('search.label'),
              searchPlaceholder: t('search.placeholder'),
              clear: t('search.clear'),
              counts: Array.from({ length: total + 1 }, (_, count) => t('search.count', { count })),
              // The placeholder is filled in the browser with what the visitor typed.
              none: t('search.none', { query: '{query}' }),
              noneHint: t('search.noneHint'),
            }}
            askLink={
              <ButtonLink href={ROUTES.contact} tone="paper">
                {t('search.ask')}
              </ButtonLink>
            }
          />
        </Section>
      )}

      <Section tone="window">{t('window')}</Section>

      {/* Not on the list: a picture of the trail beside the way to ask. */}
      {total > 0 && (
        <Section labelledBy="faq-still" space="md">
          <div className="grid gap-x-12 gap-y-5 md:grid-cols-12 md:items-center">
            <RevealImage from="left" className="aspect-[16/9] rounded-[20px] md:col-span-6 md:aspect-[4/3] md:rounded-card lg:col-span-7 lg:aspect-[16/9]">
              <Photo name="kili-forest" fill sizes="(min-width: 1024px) 56vw, (min-width: 768px) 48vw, 92vw" />
            </RevealImage>
            <div className="md:col-span-6 lg:col-span-4 lg:col-start-9">
              <SectionHeading id="faq-still" eyebrow={t('still.eyebrow')} title={t('still.title')} intro={t('still.text')} />
              <div className="mt-5 flex flex-wrap items-center gap-3 md:mt-7">
                <ButtonLink href={ROUTES.contact} tone="paper" fullOnPhone>
                  {t('still.contact')}
                </ButtonLink>
                <WhatsAppButton variant="inline" tone="paper" className="max-md:w-full" />
              </div>
            </div>
          </div>
        </Section>
      )}
    </>
  );
}
