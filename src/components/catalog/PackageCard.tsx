// Card for one tour package. The whole card is a single link to /tours/<slug>.
// Usage: <PackageCard package={pkg} durationLabel={formatDuration(pkg.durationDays, pkg.durationNights, locale)} typeLabel={t(pkg.serviceLine)} fromLabel={t('from')} quoteLabel={t('requestQuote')} locale={locale} />
// One compact look everywhere: the photo fills the card and the words sit on its lower shade. (`variant` and
// `photoClassName` are kept so older calls still compile; they no longer change anything.)

import { ArrowUpRight } from 'lucide-react';
import { Link } from '@/i18n/navigation';
import { cn } from '@/lib/cn';
import { Photo } from '@/components/media/Photo';
import { PriceTag } from './PriceTag';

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
  layout = 'tall',
  heading: Heading = 'h3',
  sizes,
  priority,
  className,
}: PackageCardProps) {
  const type = typeLabel ?? pkg.categoryName ?? '';
  const places = [pkg.routeName, ...pkg.destinationNames].filter((value): value is string => Boolean(value));
  const wide = layout === 'wide';
  const facts = [type, difficultyLabel].filter(Boolean).join(' · ');

  return (
    <Link
      href={`/tours/${pkg.slug}`}
      className={cn(
        'group relative isolate flex h-full flex-col justify-end overflow-hidden rounded-[14px] p-4 text-paper ring-1 ring-white/10',
        wide ? 'min-h-[19rem] sm:min-h-[21rem] sm:p-5' : 'min-h-[19rem] sm:min-h-[20.5rem]',
        className,
      )}
    >
      {pkg.heroImageUrl ? (
        <Photo
          src={pkg.heroImageUrl}
          alt={pkg.heroImageAlt ?? ''}
          fill
          priority={priority}
          quality={60}
          sizes={sizes ?? (wide ? '(min-width: 1024px) 34rem, 92vw' : '(min-width: 640px) 16rem, 82vw')}
          className="-z-20 object-cover transition-transform duration-700 group-hover:scale-[1.05]"
        />
      ) : (
        <span aria-hidden className="absolute inset-0 -z-20 bg-forest" />
      )}
      <span aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-t from-night/92 via-night/25 to-transparent" />
      <span className="absolute left-3 top-3 rounded-full bg-night/60 px-2.5 py-1 text-[0.6875rem] font-semibold text-paper backdrop-blur-sm">{durationLabel}</span>

      {facts && <span className="text-[0.75rem] font-medium text-sun">{facts}</span>}
      <Heading className={cn('mt-1 line-clamp-3 font-display leading-[1.12] text-paper', wide ? 'text-[1.3rem] sm:text-[1.55rem]' : 'text-[1.25rem]')}>{pkg.title}</Heading>
      {wide && pkg.summary && <span className="mt-1.5 line-clamp-2 hidden max-w-[46ch] text-[0.85rem] leading-snug text-paper/80 sm:block">{pkg.summary}</span>}
      {places.length > 0 && <span className="mt-1.5 truncate text-xs text-mist">{places.slice(0, 3).join(' · ')}</span>}
      <span className="mt-2.5 flex items-center justify-between gap-3 border-t border-white/15 pt-2.5">
        <PriceTag price={pkg.startingPrice} currency={pkg.startingCurrency} fromLabel={fromLabel} quoteLabel={quoteLabel} locale={locale} size="sm" />
        <ArrowUpRight className="size-4 shrink-0 text-paper transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" strokeWidth={1.75} aria-hidden="true" />
      </span>
    </Link>
  );
}
