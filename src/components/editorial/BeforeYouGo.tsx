// "Before you go": the two latest travel guides, shown near the end of a tour or destination page so the
// catalogue links into the journal. Renders nothing while no guide is published.
// Usage: <BeforeYouGo locale={locale} />

import { getTranslations } from 'next-intl/server';
import { listGuides } from '@/lib/catalog';
import { formatDate, isoDate } from '@/lib/format';
import { Reveal } from '@/components/motion/Reveal';
import { Section, type SectionTone } from '@/components/site/Section';
import { SectionHeading } from '@/components/site/SectionHeading';
import { ROUTES } from '@/components/site/nav';
import { GuideCard } from './GuideCard';

export async function BeforeYouGo({ locale, tone = 'paper' }: { locale: string; tone?: Extract<SectionTone, 'paper' | 'sand'> }) {
  const [guides, t, nav] = await Promise.all([listGuides({ perPage: 2 }), getTranslations('guides'), getTranslations('nav')]);
  if (guides.items.length === 0) return null;

  return (
    <Section tone={tone} space="md" labelledBy="before-you-go">
      <div className="grid gap-x-12 gap-y-8 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <SectionHeading
            id="before-you-go"
            tone="paper"
            eyebrow={nav('groups.know')}
            title={t('title')}
            note={t('note')}
            action={{ href: ROUTES.travelGuide, label: t('article.back') }}
          />
        </div>
        {/* Side by side from tablets up; a short swipe row on phones so the block stays one screen high. */}
        <ul className="rail-track -mx-4 flex snap-x snap-mandatory scroll-px-4 gap-4 overflow-x-auto px-4 sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-6 sm:overflow-visible sm:px-0 lg:col-span-8">
          {guides.items.map((guide, i) => (
            <Reveal as="li" key={guide.slug} delay={i * 110} className={guides.items.length > 1 ? 'w-[82%] shrink-0 snap-start sm:w-auto' : 'w-full sm:w-auto'}>
              <GuideCard
                guide={guide}
                date={guide.publishedAt ? formatDate(guide.publishedAt, locale, 'medium') : ''}
                dateTime={guide.publishedAt ? isoDate(guide.publishedAt) : ''}
              />
            </Reveal>
          ))}
        </ul>
      </div>
    </Section>
  );
}
