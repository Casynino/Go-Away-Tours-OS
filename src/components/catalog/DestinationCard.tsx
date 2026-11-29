// Card for one destination. The whole card is a single link to /destinations/<slug>.
// Usage: <DestinationCard destination={d} index={i + 1} countLabel={t('trips', { count: d.packageCount })} />
// variant="sheet" (default) is an ivory card for light surfaces; variant="overlay" puts the text on the photo.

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
  /** Position in the list, printed as a small "02" on the photo. Leave out to hide it. */
  index?: number;
  /** Already translated, e.g. "4 trips". Shown only when the destination has published packages. */
  countLabel?: string;
  /**
   * sheet (default): ivory card, photo on top, dark text. For paper and sand surfaces.
   * overlay: a 3/4 photo card with the text on its lower gradient. For night bands, photo rails and cells with a set height.
   */
  variant?: 'sheet' | 'overlay';
  /** Sheet variant only: classes for the photo box, e.g. "aspect-square" or "grow" to fill a cell with a set height. */
  photoClassName?: string;
  heading?: 'h2' | 'h3' | 'h4';
  sizes?: string;
  priority?: boolean;
  className?: string;
};

export function DestinationCard({
  destination: place,
  index,
  countLabel,
  photoClassName,
  heading: Heading = 'h3',
  sizes,
  priority,
  className,
}: DestinationCardProps) {
  const showCount = Boolean(countLabel) && place.packageCount > 0;
  const number = typeof index === 'number' ? String(index).padStart(2, '0') : null;

  return (
    <Link href={`/destinations/${place.slug}`} className={cn('glass group flex h-full flex-col overflow-hidden text-paper', className)}>
      <span className={cn('relative block aspect-[4/3] shrink-0 overflow-hidden', photoClassName)}>
        {place.heroImageUrl ? (
          <Photo
            src={place.heroImageUrl}
            alt={place.heroImageAlt ?? ''}
            fill
            priority={priority}
            quality={60}
            sizes={sizes ?? '(min-width: 640px) 15rem, 60vw'}
            className="object-cover transition-transform duration-700 group-hover:scale-[1.05]"
          />
        ) : (
          <span aria-hidden className="absolute inset-0 bg-forest" />
        )}
      </span>
      {/* Two lines are kept for the name and two for the region, so every card in a row is the same size. */}
      <span className="flex flex-1 flex-col px-3.5 pb-3.5 pt-3">
        {number && <span className="block text-[0.6875rem] font-semibold tabular-nums text-sun">{number}</span>}
        <Heading className="mt-0.5 line-clamp-2 min-h-[2.5em] font-display text-[1.0625rem] leading-tight text-paper">{place.name}</Heading>
        <span className="mt-1.5 line-clamp-2 min-h-[2.7em] text-xs leading-[1.35] text-mist">{place.region}</span>
        {showCount && <span className="mt-1.5 block text-xs font-medium text-sun">{countLabel}</span>}
      </span>
    </Link>
  );
}
