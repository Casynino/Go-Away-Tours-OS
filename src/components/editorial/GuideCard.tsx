// A guide as a small glass photo card: cover on top, topic, title and two lines of standfirst.

import { Link } from '@/i18n/navigation';
import type { GuideCardData } from '@/lib/catalog';
import { ROUTES } from '@/components/site/nav';
import { GuideCover } from './GuideCover';

type Props = { guide: GuideCardData; date: string; dateTime: string };

export function GuideCard({ guide, date, dateTime }: Props) {
  return (
    <Link href={`${ROUTES.travelGuide}/${guide.slug}`} className="glass group/card flex h-full flex-col overflow-hidden transition-colors hover:border-white/25">
      <span className="relative block aspect-[16/10] overflow-hidden">
        <GuideCover
          url={guide.coverImageUrl}
          alt={guide.coverImageAlt}
          sizes="(min-width: 1024px) 22rem, (min-width: 640px) 46vw, 82vw"
          className="transition-transform duration-700 ease-out-soft group-hover/card:scale-[1.05]"
        />
      </span>
      <span className="flex grow flex-col px-3.5 pb-4 pt-3">
        {(guide.category || date) && (
          <span className="flex flex-wrap items-center gap-x-2 text-xs text-mist">
            {guide.category && <span className="font-semibold text-sun">{guide.category}</span>}
            {date && <time dateTime={dateTime}>{date}</time>}
          </span>
        )}
        <h3 className="mt-1 font-display text-[1.1875rem] leading-[1.15] text-paper">{guide.title}</h3>
        {guide.excerpt && <span className="mt-1.5 line-clamp-2 block text-[0.8125rem] leading-snug text-mist">{guide.excerpt}</span>}
      </span>
    </Link>
  );
}
