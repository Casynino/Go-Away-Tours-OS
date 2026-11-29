// The lead article on the travel guide index: one glass card, cover on top and the words under it
// (side by side on tablets, where the card would otherwise be very tall).
// The whole card opens the article.

import { ArrowRight } from 'lucide-react';
import { Link } from '@/i18n/navigation';
import type { GuideCardData } from '@/lib/catalog';
import { ROUTES } from '@/components/site/nav';
import { GuideCover } from './GuideCover';

type Props = {
  guide: GuideCardData;
  label: string;
  readLabel: string;
  /** Formatted publication date and its machine value; both empty when the guide has no date. */
  date: string;
  dateTime: string;
};

export function GuideLead({ guide, label, readLabel, date, dateTime }: Props) {
  return (
    <article className="glass group/lead relative overflow-hidden sm:max-lg:grid sm:max-lg:grid-cols-2">
      <span className="relative block aspect-[16/9] overflow-hidden sm:max-lg:aspect-auto sm:max-lg:min-h-60 lg:aspect-[16/8]">
        <GuideCover
          url={guide.coverImageUrl}
          alt={guide.coverImageAlt}
          priority
          sizes="(min-width: 1024px) 44vw, 100vw"
          className="transition-transform duration-700 ease-out-soft group-hover/lead:scale-[1.04]"
        />
        <span className="absolute left-3 top-3 rounded-full bg-night/60 px-2.5 py-1 text-[0.6875rem] font-semibold text-paper backdrop-blur-sm">{label}</span>
      </span>
      <div className="flex flex-col justify-center px-4 pb-4 pt-3.5 sm:px-5 sm:pb-5 sm:pt-4">
        <p className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[0.8125rem] text-mist">
          {guide.category && <span className="font-semibold text-sun">{guide.category}</span>}
          {date && <time dateTime={dateTime}>{date}</time>}
        </p>
        <h2 className="mt-1.5 font-display text-[1.45rem] leading-[1.1] text-paper sm:text-[1.75rem]">
          {/* The link is stretched over the card, so the picture and the words are one target. */}
          <Link href={`${ROUTES.travelGuide}/${guide.slug}`} className="outline-offset-4 after:absolute after:inset-0 after:content-['']">
            {guide.title}
          </Link>
        </h2>
        {guide.excerpt && <p className="mt-2 line-clamp-3 max-w-[60ch] text-[0.9375rem] leading-relaxed text-sand/85">{guide.excerpt}</p>}
        <p aria-hidden className="mt-3 inline-flex items-center self-start gap-1.5 text-[0.9rem] font-semibold text-paper transition-colors group-hover/lead:text-sun">
          {readLabel}
          <ArrowRight className="size-4 transition-transform duration-300 group-hover/lead:translate-x-1" />
        </p>
      </div>
    </article>
  );
}
