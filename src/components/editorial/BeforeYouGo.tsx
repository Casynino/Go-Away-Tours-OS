// "Before you go": the two latest travel guides, shown near the end of a tour or destination page so the
// catalogue links into the journal. Renders nothing while no guide is published.
// Usage: <BeforeYouGo locale={locale} />

import { getTranslations } from 'next-intl/server';
import { listGuides } from '@/lib/catalog';
import { formatDate, isoDate } from '@/lib/format';
import { Reveal } from '@/components/motion/Reveal';
import { Section } from '@/components/site/Section';
import { SectionHeading } from '@/components/site/SectionHeading';
import { ROUTES } from '@/components/site/nav';
import { GuideRow } from './GuideRow';

/** `tone` is kept so older calls compile; every band is the dark world now. */
export async function BeforeYouGo({ locale }: { locale: string; tone?: 'paper' | 'sand' }) {
  const [guides, t] = await Promise.all([listGuides({ perPage: 2 }), getTranslations('guides')]);
  if (guides.items.length === 0) return null;

  return (
    <Section space="md" labelledBy="before-you-go">
      <SectionHeading id="before-you-go" title={t('title')} action={{ href: ROUTES.travelGuide, label: t('article.back') }} />
      <ul className="mt-3 grid gap-2.5 sm:grid-cols-2 sm:gap-3 md:mt-4">
        {guides.items.map((guide, i) => (
          <Reveal as="li" key={guide.slug} delay={i * 90}>
            <GuideRow
              guide={guide}
              date={guide.publishedAt ? formatDate(guide.publishedAt, locale, 'medium') : ''}
              dateTime={guide.publishedAt ? isoDate(guide.publishedAt) : ''}
            />
          </Reveal>
        ))}
      </ul>
    </Section>
  );
}
