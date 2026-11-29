import { getTranslations } from 'next-intl/server';
import type { TestimonialData } from '@/lib/catalog';
import { Rail } from '@/components/motion/Rail';
import { Section } from '@/components/site/Section';
import { SectionHeading } from '@/components/site/SectionHeading';
import { ROUTES } from '@/components/site/nav';

/** Travellers' own words, from the database only. The page leaves this out when there are none. */
export async function Testimonials({ items }: { items: TestimonialData[] }) {
  const t = await getTranslations('home.testimonials');
  const c = await getTranslations('common');

  return (
    <Section tone="sheet-sand" labelledBy="home-testimonials">
      <SectionHeading
        id="home-testimonials"
        align="split"
        title={t('title')}
        // Phones get the title and the link only; the supporting line joins from tablets up.
        intro={<span className="max-md:hidden">{t('intro')}</span>}
        action={{ href: ROUTES.reviews, label: t('viewAll') }}
      />
      <Rail
        label={t('title')}
        prevLabel={c('carousel.previous')}
        nextLabel={c('carousel.next')}
        tone="paper"
        bleed
        itemClassName="w-[84%] sm:w-[58%] lg:w-[38%]"
        gapClassName="gap-3.5 md:gap-5"
        className="mt-2 md:mt-8 lg:mt-12"
      >
        {items.map((item) => {
          const from = [item.country, item.tripLabel ?? item.package?.title].filter(Boolean).join(' · ');
          return (
            <figure key={item.id} className="flex h-full flex-col rounded-[20px] border border-ink/8 bg-paper p-5 shadow-card sm:rounded-card md:p-7">
              <span className="font-display text-[3rem] leading-[0.6] text-teal" aria-hidden="true">
                “
              </span>
              <blockquote className="mt-2 flex-1 text-[1.0625rem] leading-relaxed text-ink/85">
                <p className="line-clamp-[8]">{item.quote}</p>
              </blockquote>
              <figcaption className="mt-6 border-t border-ink/10 pt-4">
                <p className="font-display text-[1.3rem] leading-tight text-ink">{item.travelerName}</p>
                {from && <p className="mt-1 text-sm text-ink/65">{from}</p>}
                {item.rating !== null && <p className="mt-1 text-sm font-semibold text-teal">{t('rating', { rating: item.rating })}</p>}
              </figcaption>
            </figure>
          );
        })}
      </Rail>
    </Section>
  );
}
