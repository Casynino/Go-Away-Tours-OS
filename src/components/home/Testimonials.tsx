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
    <Section tone="paper" labelledBy="home-testimonials">
      <SectionHeading
        id="home-testimonials"
        tone="paper"
        align="split"
        title={t('title')}
        intro={t('intro')}
        action={{ href: ROUTES.reviews, label: t('viewAll') }}
      />
      <Rail
        label={t('title')}
        prevLabel={c('carousel.previous')}
        nextLabel={c('carousel.next')}
        tone="paper"
        bleed
        itemClassName="w-[86%] sm:w-[58%] lg:w-[38%]"
        className="mt-10 lg:mt-14"
      >
        {items.map((item) => {
          const from = [item.country, item.tripLabel ?? item.package?.title].filter(Boolean).join(' · ');
          return (
            <figure key={item.id} className="flex h-full flex-col rounded-[14px] border border-ink/12 bg-sand/60 p-6 lg:p-8">
              <span className="font-display text-[3.5rem] leading-[0.6] text-teal" aria-hidden="true">
                “
              </span>
              <blockquote className="mt-2 flex-1 text-[1.0625rem] leading-relaxed text-ink/85">
                <p className="line-clamp-[8]">{item.quote}</p>
              </blockquote>
              <figcaption className="mt-6 border-t border-ink/12 pt-4">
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
