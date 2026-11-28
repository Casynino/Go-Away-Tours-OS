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
import { Parallax } from '@/components/motion/Parallax';
import { Reveal } from '@/components/motion/Reveal';
import { Breadcrumbs } from '@/components/site/Breadcrumbs';
import { ButtonLink } from '@/components/site/ButtonLink';
import { Section } from '@/components/site/Section';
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
        photo="safari-vehicle-road"
        eyebrow={t('eyebrow')}
        title={t('title')}
        intro={t('intro')}
        note={t('note')}
        breadcrumb={<Breadcrumbs items={[{ label: m('breadcrumbHome'), href: '/' }, { label: nav('faq') }]} />}
      />
      <JournalNav current="faq" />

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
        <Section tone="paper">
          <FaqExplorer
            groups={groups}
            note={t('note')}
            labels={{
              topics: t('topics'),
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
          <p className="mt-12 max-w-[68ch] border-t border-ink/15 pt-5 text-sm leading-relaxed text-ink/65 lg:ml-[calc(33.333%+1rem)]">
            {t('disclaimer')}
          </p>
        </Section>
      )}

      {total > 0 && (
        <section aria-labelledby="faq-still" className="relative isolate overflow-clip bg-night">
          <Parallax speed={0.1} className="absolute inset-x-0 -inset-y-[12%] -z-10">
            <Photo name="kili-forest" fill sizes="100vw" alt="" quality={60} />
          </Parallax>
          <div aria-hidden className="absolute inset-0 -z-10 bg-linear-to-t from-night/85 via-night/35 to-night/45" />
          <div className="mx-auto max-w-7xl px-safe pb-10 pt-40 md:pb-14 md:pt-56 lg:px-10 lg:pb-16 lg:pt-72">
            <Reveal className="max-w-xl rounded-[14px] bg-paper p-6 text-ink sm:p-9">
              <p className="eyebrow !text-teal">{t('still.eyebrow')}</p>
              <h2 id="faq-still" className="mt-3 text-[clamp(1.8rem,3.6vw,2.75rem)] leading-[1.05]">
                {t('still.title')}
              </h2>
              <p className="mt-3 text-[1.0625rem] leading-relaxed text-ink/75">{t('still.text')}</p>
              <div className="mt-6 flex flex-wrap gap-3">
                <ButtonLink href={ROUTES.contact} tone="paper">
                  {t('still.contact')}
                </ButtonLink>
                <WhatsAppButton variant="inline" tone="paper" />
              </div>
            </Reveal>
          </div>
        </section>
      )}
    </>
  );
}
