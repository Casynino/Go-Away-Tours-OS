// The three chips that tie the travel guide, the questions and the reviews into one journal. They sit on the
// ivory sheet that overlaps each of those pages' hero.
// Usage: <PageHero panel="sheet" …><JournalNav current="faq" /></PageHero>

import { getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { ROUTES } from '@/components/site/nav';
import { cn } from '@/lib/cn';

type JournalKey = 'travelGuide' | 'faq' | 'reviews';

const ORDER: readonly JournalKey[] = ['travelGuide', 'faq', 'reviews'];

export async function JournalNav({ current, className }: { current: JournalKey; className?: string }) {
  const [t, nav] = await Promise.all([getTranslations('guides.journal'), getTranslations('nav')]);

  return (
    <nav aria-label={t('label')} className={className}>
      {/* One row that swipes if a language needs more room than the sheet has. */}
      <ul className="rail-track -mx-5 flex gap-2 overflow-x-auto px-5 py-1 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
        {ORDER.map((key) => {
          const active = key === current;
          return (
            <li key={key} className="shrink-0">
              <Link href={ROUTES[key]} aria-current={active ? 'page' : undefined} className={cn('chip', active && 'chip-active')}>
                {nav(key)}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
