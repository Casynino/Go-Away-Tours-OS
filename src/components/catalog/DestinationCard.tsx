// Card for one destination. The whole card is a single link to /destinations/<slug>.
// Usage: <DestinationCard destination={d} index={i + 1} countLabel={t('trips', { count: d.packageCount })} />
// variant="sheet" (default) is an ivory card for light surfaces; variant="overlay" puts the text on the photo.

import { ArrowRight, Compass, MapPin } from 'lucide-react';
import { Link } from '@/i18n/navigation';
import { cn } from '@/lib/cn';
import { Photo } from '@/components/media/Photo';
import styles from './card.module.css';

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
  variant = 'sheet',
  photoClassName,
  heading: Heading = 'h3',
  sizes,
  priority,
  className,
}: DestinationCardProps) {
  const showCount = Boolean(countLabel) && place.packageCount > 0;
  const overlay = variant === 'overlay';
  const number = typeof index === 'number' ? String(index).padStart(2, '0') : null;

  const photo = place.heroImageUrl ? (
    <div className={cn(styles.photo, 'absolute inset-0')}>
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
    <div className={cn('absolute inset-0', overlay ? 'contour-lines-light bg-forest' : 'contour-lines bg-sand')} aria-hidden="true" />
  );

  const labels = (
    <>
      {place.region ? (
        <span className={styles.pill}>
          <MapPin className="size-3 shrink-0 text-teal" strokeWidth={2} aria-hidden="true" />
          <span className="truncate">{place.region}</span>
        </span>
      ) : (
        <span />
      )}
      {number && (
        <span className={cn(styles.pill, 'shrink-0 font-display !text-[0.9rem] !font-normal')} aria-hidden="true">
          {number}
        </span>
      )}
    </>
  );

  if (overlay) {
    return (
      <Link
        href={`/destinations/${place.slug}`}
        className={cn(
          styles.card,
          'group relative isolate flex aspect-[3/4] h-full flex-col justify-between overflow-hidden rounded-[20px] bg-deep text-paper shadow-card sm:rounded-card',
          className,
        )}
      >
        <div className="absolute inset-0 -z-20">{photo}</div>

        <div className="flex items-start justify-between gap-2 p-3.5 sm:p-4">{labels}</div>

        <div className="relative isolate p-4 pt-1 sm:p-5 sm:pt-1">
          <div className={styles.shadeFade} aria-hidden="true" />
          <div className={styles.shade} aria-hidden="true" />
          <Heading className={cn(styles.title, 'text-[clamp(1.6rem,2.4vw,2.1rem)] leading-[1.04] text-paper')}>{place.name}</Heading>
          {place.summary && <p className="mt-2 line-clamp-2 text-[0.9rem] leading-snug text-paper/85">{place.summary}</p>}
          <div className="mt-3.5 flex items-center justify-between gap-3 border-t border-paper/20 pt-3 text-[0.8125rem]">
            <span className="flex items-center gap-1.5 text-paper/85">
              {showCount && (
                <>
                  <Compass className="size-3.5 shrink-0 text-sun" strokeWidth={1.75} aria-hidden="true" />
                  {countLabel}
                </>
              )}
            </span>
            <span className={cn(styles.go, 'grid size-9 shrink-0 place-items-center rounded-full bg-paper text-night group-hover:bg-sun')} aria-hidden="true">
              <ArrowRight className="size-4" strokeWidth={1.75} />
            </span>
          </div>
        </div>
      </Link>
    );
  }

  return (
    <Link
      href={`/destinations/${place.slug}`}
      className={cn(
        styles.card,
        styles.sheet,
        'group relative flex h-full flex-col overflow-hidden rounded-[20px] border border-ink/8 bg-paper text-ink shadow-card sm:rounded-card',
        className,
      )}
    >
      {/* 4/3 by default. In a cell with a set height the photo gives way (down to 9rem) so the text always fits. */}
      <div className={cn('relative isolate aspect-[4/3] min-h-36 overflow-hidden rounded-t-[19px] sm:rounded-t-[21px]', photoClassName)}>
        {photo}
        <div className="absolute inset-x-3 top-3 flex items-start justify-between gap-2 sm:inset-x-3.5 sm:top-3.5">{labels}</div>
      </div>

      <div className="flex min-w-0 shrink-0 grow flex-col p-4 pt-3.5 sm:p-5 sm:pt-4">
        <Heading className={cn(styles.title, 'text-[1.45rem] leading-[1.1] text-ink sm:text-[1.55rem]')}>{place.name}</Heading>
        {place.summary && <p className="mt-1.5 line-clamp-2 text-[0.9rem] leading-snug text-ink/70">{place.summary}</p>}
        <div className="mt-auto pt-3.5">
          <div className="flex items-center justify-between gap-3 border-t border-ink/10 pt-3 text-[0.8125rem]">
            <span className="flex items-center gap-1.5 text-ink/70">
              {showCount && (
                <>
                  <Compass className="size-3.5 shrink-0 text-teal" strokeWidth={1.75} aria-hidden="true" />
                  {countLabel}
                </>
              )}
            </span>
            <span className={cn(styles.go, 'grid size-9 shrink-0 place-items-center rounded-full bg-teal text-paper group-hover:bg-forest')} aria-hidden="true">
              <ArrowRight className="size-4" strokeWidth={1.75} />
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
}
