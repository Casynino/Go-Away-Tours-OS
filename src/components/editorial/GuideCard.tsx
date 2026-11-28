// A guide as a picture card, for the "keep reading" rail under an article.

import { Link } from '@/i18n/navigation';
import type { GuideCardData } from '@/lib/catalog';
import { ROUTES } from '@/components/site/nav';
import { GuideCover } from './GuideCover';

type Props = { guide: GuideCardData; date: string; dateTime: string };

export function GuideCard({ guide, date, dateTime }: Props) {
  return (
    <Link href={`${ROUTES.travelGuide}/${guide.slug}`} className="group/card block">
      <span className="relative block aspect-[4/3] overflow-hidden rounded-[14px]">
        <GuideCover
          url={guide.coverImageUrl}
          alt={guide.coverImageAlt}
          sizes="(min-width: 1024px) 30vw, (min-width: 640px) 46vw, 82vw"
          className="transition-transform duration-700 ease-out-soft group-hover/card:scale-[1.04]"
        />
      </span>
      <span className="mt-4 flex flex-wrap items-center gap-x-3 text-sm text-ink/60">
        {guide.category && <span className="font-semibold text-teal">{guide.category}</span>}
        {date && <time dateTime={dateTime}>{date}</time>}
      </span>
      <h3 className="mt-1.5 text-[1.5rem] leading-[1.15] text-ink transition-transform duration-500 ease-out-soft group-hover/card:translate-x-1">
        {guide.title}
      </h3>
      {guide.excerpt && <span className="mt-2 line-clamp-2 block leading-relaxed text-ink/70">{guide.excerpt}</span>}
    </Link>
  );
}
