// The three slim chips that tie the travel guide, the questions and the reviews into one journal. They sit
// under the introduction in each of those pages' header.
// Usage: <PageHero …><JournalNav current="faq" /></PageHero>

import { getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { ROUTES } from '@/components/site/nav';
import { cn } from '@/lib/cn';
import { CHIP, CHIP_HIT, CHIP_ON } from './ui';

type JournalKey = 'travelGuide' | 'faq' | 'reviews';

const ORDER: readonly JournalKey[] = ['travelGuide', 'faq', 'reviews'];

export async function JournalNav({ current, className }: { current: JournalKey; className?: string }) {
  const [t, nav] = await Promise.all([getTranslations('guides.journal'), getTranslations('nav')]);

  return (
    <nav aria-label={t('label')} className={className}>
      {/* One row that swipes if a language needs more room than the screen has. */}
      <ul className="rail-track -mx-5 -my-1.5 flex gap-2 overflow-x-auto px-5 md:mx-0 md:px-0">
        {ORDER.map((key) => {
          const active = key === current;
          return (
            <li key={key} className="shrink-0">
              <Link href={ROUTES[key]} aria-current={active ? 'page' : undefined} className={CHIP_HIT}>
                <span className={cn(CHIP, active && CHIP_ON)}>{nav(key)}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
