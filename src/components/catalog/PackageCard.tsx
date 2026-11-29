// Card for one tour package. The whole card is a single link to /tours/<slug>.
// Usage: <PackageCard package={pkg} durationLabel={formatDuration(pkg.durationDays, pkg.durationNights, locale)} typeLabel={t(pkg.serviceLine)} fromLabel={t('from')} quoteLabel={t('requestQuote')} locale={locale} />
// variant="sheet" (default) is an ivory card for light surfaces; variant="overlay" puts the text on the photo, for night bands.

import { ArrowUpRight, Clock, Gauge, MapPin } from 'lucide-react';
import { Link } from '@/i18n/navigation';
import { cn } from '@/lib/cn';
import { Photo } from '@/components/media/Photo';
import { PriceTag } from './PriceTag';
import styles from './card.module.css';

/** The fields the card reads. `PackageCardData` from src/lib/catalog.ts fits this shape. */
export type PackageCardPackage = {
  slug: string;
  title: string;
  summary: string | null;
  serviceLine: string;
  categoryName: string | null;
  durationDays: number;
  durationNights: number | null;
  difficulty: string | null;
  routeName: string | null;
  startingPrice: string | null;
  startingCurrency: string | null;
  heroImageUrl: string | null;
  heroImageAlt: string | null;
  destinationNames: string[];
};

export type PackageCardProps = {
  package: PackageCardPackage;
  /** Already translated, e.g. "6 days / 5 nights" (formatDuration). */
  durationLabel: string;
  /** Already translated trip type, e.g. "Safari". Falls back to the category name. Shown as the pill on the photo. */
  typeLabel?: string;
  /** Already translated difficulty, shown only when given. */
  difficultyLabel?: string;
  fromLabel: string;
  quoteLabel: string;
  locale?: string;
  /**
   * sheet (default): ivory card, photo on top, dark text. For paper and sand surfaces (it also holds up on night).
   * overlay: the photo fills the card and the text sits on its lower gradient. For night bands and rails over photos.
   */
  variant?: 'sheet' | 'overlay';
  /**
   * tall is the default upright card. wide is a landscape card that also shows the summary:
   * photo beside the text from `sm` in the sheet variant, a 16/10 photo in the overlay variant.
   */
  layout?: 'tall' | 'wide';
  /** Sheet variant only: classes for the photo box, e.g. "aspect-[16/10]" or "grow" to fill a cell with a set height. */
  photoClassName?: string;
  heading?: 'h2' | 'h3' | 'h4';
  sizes?: string;
  priority?: boolean;
  className?: string;
};

export function PackageCard({
  package: pkg,
  durationLabel,
  typeLabel,
  difficultyLabel,
  fromLabel,
  quoteLabel,
  locale = 'en',
  variant = 'sheet',
  layout = 'tall',
  photoClassName,
  heading: Heading = 'h3',
  sizes,
  priority,
  className,
}: PackageCardProps) {
  const type = typeLabel ?? pkg.categoryName ?? '';
  const places = [pkg.routeName, ...pkg.destinationNames].filter((value): value is string => Boolean(value));
  const wide = layout === 'wide';
  const overlay = variant === 'overlay';

  const photo = pkg.heroImageUrl ? (
    <div className={cn(styles.photo, 'absolute inset-0')}>
      <Photo
        src={pkg.heroImageUrl}
        alt={pkg.heroImageAlt ?? ''}
        fill
        priority={priority}
        quality={60}
        sizes={sizes ?? (wide ? '(min-width: 1024px) 60vw, 92vw' : '(min-width: 1024px) 31vw, (min-width: 640px) 46vw, 82vw')}
      />
    </div>
  ) : (
    <div className={cn('absolute inset-0', overlay ? 'contour-lines-light bg-forest' : 'contour-lines bg-sand')} aria-hidden="true" />
  );

  if (overlay) {
    return (
      <Link
        href={`/tours/${pkg.slug}`}
        className={cn(
          styles.card,
          'group relative isolate flex h-full flex-col justify-between overflow-hidden rounded-[20px] bg-deep text-paper shadow-card sm:rounded-card',
          wide ? 'aspect-[4/5] sm:aspect-[16/10]' : 'aspect-[4/5]',
          className,
        )}
      >
        <div className="absolute inset-0 -z-20">{photo}</div>

        <div className="flex items-start p-3.5 sm:p-4">{type && <span className={styles.pill}>{type}</span>}</div>

        <div className="relative isolate p-4 pt-1 sm:p-5 sm:pt-1">
          <div className={styles.shadeFade} aria-hidden="true" />
          <div className={styles.shade} aria-hidden="true" />
          {places.length > 0 && (
            <p className="flex items-center gap-1.5 text-[0.8125rem] text-paper/85">
              <MapPin className="size-3.5 shrink-0 text-sun" strokeWidth={1.75} aria-hidden="true" />
              <span className="line-clamp-1">{places.join(' · ')}</span>
            </p>
          )}
          <Heading className={cn(styles.title, 'mt-1.5 line-clamp-3 text-balance leading-[1.1] text-paper', wide ? 'text-[1.5rem] sm:text-[2rem]' : 'text-[1.45rem]')}>
            {pkg.title}
          </Heading>
          {wide && pkg.summary && <p className="mt-2 line-clamp-2 hidden max-w-[52ch] text-[0.95rem] text-paper/85 sm:block">{pkg.summary}</p>}
          <Facts durationLabel={durationLabel} difficultyLabel={difficultyLabel} className="mt-2.5 text-paper/85" iconClassName="text-sun" />

          <div className="mt-3.5 flex items-center justify-between gap-3 border-t border-paper/20 pt-3">
            <PriceTag price={pkg.startingPrice} currency={pkg.startingCurrency} fromLabel={fromLabel} quoteLabel={quoteLabel} locale={locale} />
            <span
              className={cn(styles.go, 'grid size-9 shrink-0 place-items-center rounded-full bg-paper text-night group-hover:bg-sun')}
              aria-hidden="true"
            >
              <ArrowUpRight className="size-4" strokeWidth={1.75} />
            </span>
          </div>
        </div>
      </Link>
    );
  }

  return (
    <Link
      href={`/tours/${pkg.slug}`}
      className={cn(
        styles.card,
        styles.sheet,
        'group relative flex h-full flex-col overflow-hidden rounded-[20px] border border-ink/8 bg-paper text-ink shadow-card sm:rounded-card',
        wide && 'sm:flex-row',
        className,
      )}
    >
      <div
        className={cn(
          // 4/3 by default. In a cell with a set height the photo gives way (down to 9rem) so the text always fits.
          'relative isolate aspect-[4/3] min-h-36 overflow-hidden rounded-t-[19px] sm:rounded-t-[21px]',
          wide && 'sm:aspect-auto sm:min-h-[19rem] sm:w-[52%] sm:shrink-0 sm:rounded-l-[21px] sm:rounded-tr-none lg:w-[56%]',
          photoClassName,
        )}
      >
        {photo}
        {type && (
          <div className="absolute inset-x-3 top-3 flex sm:inset-x-3.5 sm:top-3.5">
            <span className={styles.pill}>{type}</span>
          </div>
        )}
      </div>

      <div className={cn('flex min-w-0 shrink-0 grow flex-col p-4 pt-3.5 sm:p-5 sm:pt-4', wide && 'sm:shrink sm:justify-center sm:p-7 lg:p-9')}>
        {places.length > 0 && (
          <p className="flex items-center gap-1.5 text-[0.8125rem] text-ink/65">
            <MapPin className="size-3.5 shrink-0 text-teal" strokeWidth={1.75} aria-hidden="true" />
            <span className="line-clamp-1">{places.join(' · ')}</span>
          </p>
        )}
        <Heading
          className={cn(
            styles.title,
            'mt-1.5 line-clamp-2 text-balance leading-[1.14] text-ink',
            wide ? 'text-[1.3rem] sm:text-[1.75rem] lg:text-[2.1rem] lg:leading-[1.08]' : 'text-[1.3rem] sm:text-[1.375rem]',
          )}
        >
          {pkg.title}
        </Heading>
        {wide && pkg.summary && <p className="mt-2.5 line-clamp-3 hidden max-w-[46ch] text-[0.95rem] leading-relaxed text-ink/75 sm:block">{pkg.summary}</p>}
        <Facts durationLabel={durationLabel} difficultyLabel={difficultyLabel} className={cn('text-ink/70', wide ? 'mt-2.5 sm:mt-4' : 'mt-2.5')} iconClassName="text-teal" />

        <div className={cn('mt-auto pt-4', wide && 'sm:mt-0 sm:pt-6')}>
          <div className="flex items-center justify-between gap-3 border-t border-ink/10 pt-3">
            <PriceTag price={pkg.startingPrice} currency={pkg.startingCurrency} fromLabel={fromLabel} quoteLabel={quoteLabel} locale={locale} tone="paper" />
            <span
              className={cn(styles.go, 'grid size-9 shrink-0 place-items-center rounded-full bg-teal text-paper group-hover:bg-forest')}
              aria-hidden="true"
            >
              <ArrowUpRight className="size-4" strokeWidth={1.75} />
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
}

function Facts({
  durationLabel,
  difficultyLabel,
  className,
  iconClassName,
}: {
  durationLabel: string;
  difficultyLabel?: string;
  className?: string;
  iconClassName?: string;
}) {
  return (
    <ul className={cn('flex flex-wrap items-center gap-x-4 gap-y-1 text-[0.8125rem]', className)}>
      <li className="flex items-center gap-1.5">
        <Clock className={cn('size-3.5 shrink-0', iconClassName)} strokeWidth={1.75} aria-hidden="true" />
        {durationLabel}
      </li>
      {difficultyLabel && (
        <li className="flex items-center gap-1.5">
          <Gauge className={cn('size-3.5 shrink-0', iconClassName)} strokeWidth={1.75} aria-hidden="true" />
          {difficultyLabel}
        </li>
      )}
    </ul>
  );
}
