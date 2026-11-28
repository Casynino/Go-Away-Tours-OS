// One line of the travel guide's editorial list: a number, the title and standfirst, and a small cover.

import { ArrowUpRight } from 'lucide-react';
import { Link } from '@/i18n/navigation';
import type { GuideCardData } from '@/lib/catalog';
import { ROUTES } from '@/components/site/nav';
import { GuideCover } from './GuideCover';

type Props = {
  guide: GuideCardData;
  /** Position in the list, printed as "02". */
  index: number;
  date: string;
  dateTime: string;
};

export function GuideRow({ guide, index, date, dateTime }: Props) {
  return (
    <Link
      href={`${ROUTES.travelGuide}/${guide.slug}`}
      className="group/row grid grid-cols-[1fr_auto] items-center gap-x-4 border-t border-ink/15 py-5 md:grid-cols-[4.5rem_1fr_auto] md:gap-x-8 md:py-8"
    >
      <span aria-hidden className="hidden self-start pt-1 font-display text-2xl tabular-nums text-teal/55 md:block">
        {String(index).padStart(2, '0')}
      </span>

      <div className="min-w-0">
        <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-ink/60">
          {guide.category && <span className="font-semibold text-teal">{guide.category}</span>}
          {date && <time dateTime={dateTime}>{date}</time>}
        </span>
        <div className="mt-1.5 flex items-start gap-2">
          <h3 className="text-[1.35rem] leading-[1.15] text-ink transition-transform duration-500 ease-out-soft group-hover/row:translate-x-1 md:text-[2rem]">
            {guide.title}
          </h3>
          <ArrowUpRight
            aria-hidden
            className="mt-2 hidden size-5 shrink-0 text-teal opacity-0 transition-opacity duration-300 group-hover/row:opacity-100 md:block"
          />
        </div>
        {guide.excerpt && <p className="mt-2 hidden max-w-[62ch] leading-relaxed text-ink/70 sm:block">{guide.excerpt}</p>}
      </div>

      <span className="relative block size-[5.5rem] shrink-0 overflow-hidden rounded-[10px] md:h-32 md:w-52">
        <GuideCover
          url={guide.coverImageUrl}
          alt={guide.coverImageAlt}
          sizes="(min-width: 768px) 208px, 88px"
          className="transition-transform duration-700 ease-out-soft group-hover/row:scale-[1.04]"
        />
      </span>
    </Link>
  );
}
