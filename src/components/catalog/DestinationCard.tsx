// Tall editorial card for one destination. The whole card is a single link to /destinations/<slug>.
// Usage: <DestinationCard destination={d} index={i + 1} countLabel={t('trips', { count: d.packageCount })} />

import { ArrowRight } from 'lucide-react';
import { Link } from '@/i18n/navigation';
import { cn } from '@/lib/cn';
import { Photo } from '@/components/media/Photo';

/** The fields the card reads. `DestinationCardData` from src/lib/catalog.ts fits this shape. */
export type DestinationCardDestination = {
  slug: string;
  name: string;
  region: string | null;
  summary: string | null;
  heroImageUrl: string | null;
  heroImageAlt: string | null;
  latitude: number | null;
  longitude: number | null;
  packageCount: number;
};

export type DestinationCardProps = {
  destination: DestinationCardDestination;
  /** Position in the list, printed as a small "02" in the corner. Leave out to hide it. */
  index?: number;
  /** Already translated, e.g. "4 trips". Shown only when the destination has published packages. */
  countLabel?: string;
  heading?: 'h2' | 'h3' | 'h4';
  sizes?: string;
  priority?: boolean;
  className?: string;
};

export function DestinationCard({ destination: place, index, countLabel, heading: Heading = 'h3', sizes, priority, className }: DestinationCardProps) {
  const showCount = Boolean(countLabel) && place.packageCount > 0;

  return (
    <Link
      href={`/destinations/${place.slug}`}
      className={cn('group relative isolate flex aspect-[3/4] h-full flex-col justify-between overflow-hidden rounded-[14px] bg-deep text-paper', className)}
    >
      {place.heroImageUrl ? (
        <div className="absolute inset-0 -z-20 transition-transform duration-[1100ms] ease-out-soft group-hover:scale-[1.04] group-focus-visible:scale-[1.04]">
          <Photo
            src={place.heroImageUrl}
            alt={place.heroImageAlt ?? ''}
            fill
            priority={priority}
            quality={60}
            sizes={sizes ?? '(min-width: 1024px) 24vw, (min-width: 640px) 40vw, 72vw'}
          />
        </div>
      ) : (
        <div className="contour-lines-light absolute inset-0 -z-20 bg-forest" aria-hidden="true" />
      )}
      <div className="card-scrim absolute inset-0 -z-10" aria-hidden="true" />

      <div className="flex items-start justify-between gap-4 p-5 text-[0.8125rem]">
        <p className="text-sand/90">{place.region}</p>
        {typeof index === 'number' && (
          <p className="font-display text-xl leading-none text-paper/85" aria-hidden="true">
            {String(index).padStart(2, '0')}
          </p>
        )}
      </div>

      <div className="p-5 pt-0">
        <Heading className="text-[clamp(1.75rem,2.6vw,2.4rem)] leading-[1.02] text-paper">{place.name}</Heading>
        {place.summary && (
          <p className="mt-2 line-clamp-2 text-[0.9rem] leading-snug text-sand/90 transition-transform duration-500 ease-out-soft group-hover:-translate-y-1">
            {place.summary}
          </p>
        )}
        <div className="mt-4 flex items-center justify-between gap-4 border-t border-paper/20 pt-3.5 text-[0.8125rem]">
          <span className="text-mist">{showCount ? countLabel : ' '}</span>
          <ArrowRight className="size-5 shrink-0 text-sun transition-transform duration-500 ease-out-soft group-hover:translate-x-1" strokeWidth={1.5} aria-hidden="true" />
        </div>
      </div>
    </Link>
  );
}
