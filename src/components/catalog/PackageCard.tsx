// Photo-led card for one tour package. The whole card is a single link to /tours/<slug>.
// Usage: <PackageCard package={pkg} durationLabel={formatDuration(pkg.durationDays, pkg.durationNights, locale)} typeLabel={t(pkg.serviceLine)} fromLabel={t('from')} quoteLabel={t('requestQuote')} locale={locale} />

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
  /** Already translated trip type, e.g. "Safari". Falls back to the category name. */
  typeLabel?: string;
  /** Already translated difficulty, shown only when given. */
  difficultyLabel?: string;
  fromLabel: string;
  quoteLabel: string;
  locale?: string;
  /** tall is the default portrait card; wide is a landscape card that also shows the summary. */
  layout?: 'tall' | 'wide';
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
  const kind = [type, difficultyLabel].filter(Boolean).join(' · ');
  const places = [pkg.routeName, ...pkg.destinationNames].filter((value): value is string => Boolean(value));
  const wide = layout === 'wide';

  return (
    <Link
      href={`/tours/${pkg.slug}`}
      className={cn(
        'group relative isolate flex h-full flex-col justify-between overflow-hidden rounded-[14px] bg-deep text-paper',
        wide ? 'aspect-[4/5] sm:aspect-[16/10]' : 'aspect-[4/5]',
        className,
      )}
    >
      {pkg.heroImageUrl ? (
        <div className="absolute inset-0 -z-20 transition-transform duration-[1100ms] ease-out-soft group-hover:scale-[1.04] group-focus-visible:scale-[1.04]">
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
        <div className="contour-lines-light absolute inset-0 -z-20 bg-forest" aria-hidden="true" />
      )}
      <div className="card-scrim absolute inset-0 -z-10" aria-hidden="true" />

      <div className="flex items-start justify-between gap-4 p-5 text-[0.8125rem]">
        <p className="flex items-center gap-2.5 font-semibold text-paper">
          <span className="h-px w-5 bg-sun" aria-hidden="true" />
          {durationLabel}
        </p>
        {kind && <p className="text-right text-sand/90">{kind}</p>}
      </div>

      <div className="p-5 pt-0 transition-transform duration-500 ease-out-soft group-hover:-translate-y-1">
        {places.length > 0 && <p className="line-clamp-1 text-[0.8125rem] text-mist">{places.join(' · ')}</p>}
        <Heading className={cn('mt-1.5 text-balance leading-[1.08] text-paper', wide ? 'text-[1.7rem] sm:text-[2.1rem]' : 'text-[1.6rem]')}>
          {pkg.title}
        </Heading>
        {wide && pkg.summary && <p className="mt-2 line-clamp-2 hidden max-w-[52ch] text-[0.95rem] text-sand/90 sm:block">{pkg.summary}</p>}

        <div className="mt-4 flex items-end justify-between gap-4 border-t border-paper/20 pt-3.5">
          <PriceTag price={pkg.startingPrice} currency={pkg.startingCurrency} fromLabel={fromLabel} quoteLabel={quoteLabel} locale={locale} />
          <ArrowUpRight
            className="size-5 shrink-0 text-paper transition-transform duration-500 ease-out-soft group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
            strokeWidth={1.5}
            aria-hidden="true"
          />
        </div>
      </div>
    </Link>
  );
}
