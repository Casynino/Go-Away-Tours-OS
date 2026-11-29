import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { routing } from '@/i18n/routing';
import { listFaqs } from '@/lib/catalog';
import { absoluteUrl, breadcrumbLd, buildMetadata, faqPageLd } from '@/lib/seo';
import { JsonLd } from '@/components/seo/JsonLd';
import { PageHero } from '@/components/media/PageHero';
import { Breadcrumbs } from '@/components/site/Breadcrumbs';
import { ButtonLink } from '@/components/site/ButtonLink';
import { Link } from '@/i18n/navigation';
import { ROUTES } from '@/components/site/nav';
import { EmptyJournal } from '@/components/editorial/EmptyJournal';
import { FaqExplorer, type FaqExplorerGroup } from '@/components/editorial/FaqExplorer';
import { JournalNav } from '@/components/editorial/JournalNav';
import { WhatsAppLink } from '@/components/editorial/WhatsAppLink';
import { splitParagraphs } from '@/components/editorial/reading';
import { QUIET } from '@/components/editorial/ui';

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
        breadcrumb={<Breadcrumbs items={[{ label: m('breadcrumbHome'), href: '/' }, { label: nav('faq') }]} />}
      >
        <JournalNav current="faq" />
      </PageHero>

      {total === 0 ? (
        <EmptyJournal headingId="faq-empty" photo="kili-trail" note={t('empty.note')} title={t('empty.title')} text={t('empty.text')}>
          <ButtonLink href={ROUTES.contact}>{t('empty.contact')}</ButtonLink>
          <Link href={ROUTES.travelGuide} className={QUIET}>
            {t('empty.guide')}
          </Link>
        </EmptyJournal>
      ) : (
        <div className="column pb-10 pt-1 md:pb-14 md:pt-2">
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
            askLink={<ButtonLink href={ROUTES.contact}>{t('search.ask')}</ButtonLink>}
            // Not on the list: the way to ask, kept small beside the answers.
            aside={
              <section aria-labelledby="faq-still" className="glass p-4 sm:p-5">
                <p className="text-[0.8125rem] font-medium text-sun">{t('still.eyebrow')}</p>
                <h2 id="faq-still" className="mt-1 font-display text-[1.25rem] leading-tight text-paper">
                  {t('still.title')}
                </h2>
                <p className="mt-1.5 text-[0.875rem] leading-relaxed text-mist">{t('still.text')}</p>
                <div className="mt-3.5 flex flex-wrap items-center gap-x-5 gap-y-1">
                  <ButtonLink href={ROUTES.contact}>{t('still.contact')}</ButtonLink>
                  <WhatsAppLink />
                </div>
              </section>
            }
          />
        </div>
      )}
    </>
  );
}
