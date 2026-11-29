// A guide as one compact glass row: a small cover, the topic and date, the title and a line of standfirst.
// Used in the travel guide list, beside an article and in "before you go".

import { ArrowRight } from 'lucide-react';
import { Link } from '@/i18n/navigation';
import type { GuideCardData } from '@/lib/catalog';
import { ROUTES } from '@/components/site/nav';
import { cn } from '@/lib/cn';
import { GuideCover } from './GuideCover';

type Props = {
  guide: GuideCardData;
  date: string;
  dateTime: string;
  heading?: 'h2' | 'h3' | 'h4';
  /** Hide the standfirst, for a narrow column. */
  compact?: boolean;
  className?: string;
};

export function GuideRow({ guide, date, dateTime, heading: Heading = 'h3', compact = false, className }: Props) {
  return (
    <Link
      href={`${ROUTES.travelGuide}/${guide.slug}`}
      className={cn('glass group/row flex h-full items-center gap-3.5 p-2.5 pr-3.5 transition-colors hover:border-white/25 sm:pr-4', className)}
    >
      <span className={cn('relative block shrink-0 overflow-hidden rounded-[10px]', compact ? 'size-[4.5rem]' : 'size-[4.75rem] sm:h-[5.5rem] sm:w-[7.5rem]')}>
        <GuideCover
          url={guide.coverImageUrl}
          alt={guide.coverImageAlt}
          sizes="120px"
          className="transition-transform duration-700 ease-out-soft group-hover/row:scale-[1.05]"
        />
      </span>
      <span className="min-w-0 grow">
        {(guide.category || date) && (
          <span className="flex flex-wrap items-center gap-x-2 text-xs text-mist">
            {guide.category && <span className="font-semibold text-sun">{guide.category}</span>}
            {date && <time dateTime={dateTime}>{date}</time>}
          </span>
        )}
        <Heading className={cn('mt-0.5 line-clamp-2 font-display leading-[1.18] text-paper', compact ? 'text-[1.0313rem]' : 'text-[1.0625rem] sm:text-[1.1875rem]')}>
          {guide.title}
        </Heading>
        {!compact && guide.excerpt && <span className="mt-1 hidden text-[0.8125rem] leading-snug text-mist sm:line-clamp-1">{guide.excerpt}</span>}
      </span>
      <ArrowRight aria-hidden className="size-4 shrink-0 text-mist transition-[transform,color] duration-300 group-hover/row:translate-x-0.5 group-hover/row:text-sun max-sm:hidden" />
    </Link>
  );
}
