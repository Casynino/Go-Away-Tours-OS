// The strip under the hero that ties the travel guide, the questions and the reviews into one journal.
// Usage: <JournalNav current="faq" />

import { getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { ROUTES } from '@/components/site/nav';
import { cn } from '@/lib/cn';

type JournalKey = 'travelGuide' | 'faq' | 'reviews';

const HINTS: Record<JournalKey, 'guideHint' | 'faqHint' | 'reviewsHint'> = {
  travelGuide: 'guideHint',
  faq: 'faqHint',
  reviews: 'reviewsHint',
};
const ORDER: readonly JournalKey[] = ['travelGuide', 'faq', 'reviews'];

export async function JournalNav({ current }: { current: JournalKey }) {
  const [t, nav] = await Promise.all([getTranslations('guides.journal'), getTranslations('nav')]);

  return (
    <nav aria-label={t('label')} className="relative isolate border-b hairline bg-deep text-sand">
      <div aria-hidden className="contour-lines-light pointer-events-none absolute inset-0 -z-10 opacity-70" />
      <ul className="mx-auto grid max-w-7xl grid-cols-3 px-safe lg:px-10">
        {ORDER.map((key, index) => {
          const active = key === current;
          return (
            <li key={key} className={cn('min-w-0', index > 0 && 'border-l hairline')}>
              <Link
                href={ROUTES[key]}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'group/journal relative flex h-full min-h-14 flex-col justify-center gap-1 py-3 md:py-5',
                  index === 0 ? 'pr-3 md:pr-6' : 'px-3 md:px-6',
                )}
              >
                <span
                  aria-hidden
                  className={cn(
                    'absolute inset-x-0 top-0 h-0.5 origin-left bg-sun transition-transform duration-500 ease-out-soft',
                    active ? 'scale-x-100' : 'scale-x-0 group-hover/journal:scale-x-100',
                  )}
                />
                <span
                  className={cn(
                    'font-display text-[0.98rem] leading-tight transition-colors md:text-[1.35rem]',
                    active ? 'text-paper' : 'text-sand/80 group-hover/journal:text-paper',
                  )}
                >
                  {nav(key)}
                </span>
                <span className="hidden text-sm leading-snug text-mist md:block">{t(HINTS[key])}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
