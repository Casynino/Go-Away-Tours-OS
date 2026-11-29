// A guide as an ivory photo card, for the "keep reading" rail under an article and the "before you go" block.

import { Link } from '@/i18n/navigation';
import type { GuideCardData } from '@/lib/catalog';
import { ROUTES } from '@/components/site/nav';
import { GuideCover } from './GuideCover';

type Props = { guide: GuideCardData; date: string; dateTime: string };

export function GuideCard({ guide, date, dateTime }: Props) {
  return (
    <Link
      href={`${ROUTES.travelGuide}/${guide.slug}`}
      className="group/card flex h-full flex-col overflow-hidden rounded-[20px] border border-ink/8 bg-paper shadow-card transition-shadow duration-500 hover:shadow-card-lg md:rounded-card"
    >
      <span className="relative block aspect-[16/10] overflow-hidden">
        <GuideCover
          url={guide.coverImageUrl}
          alt={guide.coverImageAlt}
          sizes="(min-width: 1024px) 30vw, (min-width: 640px) 46vw, 82vw"
          className="transition-transform duration-700 ease-out-soft group-hover/card:scale-[1.04]"
        />
        {guide.category && (
          <span className="absolute left-3 top-3 rounded-full bg-paper/92 px-2.5 py-1 text-[0.75rem] font-semibold leading-none text-ink">
            {guide.category}
          </span>
        )}
      </span>
      <span className="flex grow flex-col p-4 md:p-5">
        {date && (
          <time dateTime={dateTime} className="text-[0.8125rem] text-ink/60">
            {date}
          </time>
        )}
        <h3 className="mt-1 text-[1.3rem] leading-[1.15] text-ink md:text-[1.45rem]">{guide.title}</h3>
        {guide.excerpt && <span className="mt-2 line-clamp-2 block text-[0.95rem] leading-relaxed text-ink/70">{guide.excerpt}</span>}
      </span>
    </Link>
  );
}
