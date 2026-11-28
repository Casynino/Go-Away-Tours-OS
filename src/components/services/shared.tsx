// Small pieces shared by the four service landing pages (safaris, Kilimanjaro, Zanzibar, day trips).
// Usage: <TripCard pkg={pkg} locale={locale} />, <TripRail …>{cards}</TripRail>, <EmptyTrips … />, toursHref('SAFARI', slug)

import type { ReactNode } from 'react';
import type { ServiceLine } from '@prisma/client';
import { getTranslations } from 'next-intl/server';
import { ArrowRight, Compass } from 'lucide-react';
import type { CategoryData, PackageCardData } from '@/lib/catalog';
import { DIFFICULTY_KEYS, SERVICE_LINE_KEYS, formatDuration } from '@/lib/format';
import type { PhotoName } from '@/lib/media';
import { cn } from '@/lib/cn';
import { Link } from '@/i18n/navigation';
import { PackageCard } from '@/components/catalog/PackageCard';
import { Photo } from '@/components/media/Photo';
import { Rail } from '@/components/motion/Rail';
import { ButtonLink } from '@/components/site/ButtonLink';

/** Link into the full tour list with the right filter already chosen. */
export function toursHref(line: ServiceLine, categorySlug?: string | null): string {
  const query = new URLSearchParams({ type: line });
  if (categorySlug) query.set('category', categorySlug);
  return `/tours?${query.toString()}`;
}

const MOTION_CSS = `
@keyframes svc-wipe { from { clip-path: inset(0 100% 0 0); } to { clip-path: inset(0 0 0 0); } }
@keyframes svc-fade { from { opacity: 0; } to { opacity: 1; } }
@keyframes svc-settle { from { opacity: 0; transform: scale(1.05); } to { opacity: 1; transform: none; } }
`;

/** Keyframes used by the explorers in this folder. React keeps a single copy however often it is rendered. */
export function ServiceMotion() {
  return (
    <style href="services-motion" precedence="default">
      {MOTION_CSS}
    </style>
  );
}

type TripCardProps = {
  pkg: PackageCardData;
  locale: string;
  layout?: 'tall' | 'wide';
  heading?: 'h2' | 'h3' | 'h4';
  /** Print the service line above the title. Off where the whole page is one service line. */
  showType?: boolean;
  sizes?: string;
  className?: string;
};

/** PackageCard with its labels filled in from the shared "meta" messages. */
export async function TripCard({ pkg, locale, layout, heading, showType = false, sizes, className }: TripCardProps) {
  const m = await getTranslations('meta');
  return (
    <PackageCard
      package={pkg}
      durationLabel={formatDuration(pkg.durationDays, pkg.durationNights, locale)}
      typeLabel={showType ? m(SERVICE_LINE_KEYS[pkg.serviceLine]) : (pkg.categoryName ?? m(SERVICE_LINE_KEYS[pkg.serviceLine]))}
      difficultyLabel={pkg.difficulty ? m(DIFFICULTY_KEYS[pkg.difficulty]) : undefined}
      fromLabel={m('from')}
      quoteLabel={m('requestQuote')}
      locale={locale}
      layout={layout}
      heading={heading}
      sizes={sizes}
      className={className}
    />
  );
}

type TripRailProps = {
  packages: PackageCardData[];
  locale: string;
  label: string;
  tone?: 'night' | 'paper';
  heading?: 'h2' | 'h3' | 'h4';
  itemClassName?: string;
};

/** A swipe rail of package cards. */
export async function TripRail({ packages, locale, label, tone = 'night', heading = 'h3', itemClassName }: TripRailProps) {
  const c = await getTranslations('common');
  return (
    <Rail label={label} prevLabel={c('carousel.previous')} nextLabel={c('carousel.next')} tone={tone} progress bleed itemClassName={itemClassName}>
      {packages.map((pkg) => (
        <TripCard key={pkg.id} pkg={pkg} locale={locale} heading={heading} />
      ))}
    </Rail>
  );
}

type EmptyTripsProps = {
  title: string;
  body: string;
  actionLabel: string;
  href?: string;
  tone?: 'night' | 'paper';
  className?: string;
};

/** Shown where a list of trips would be when nothing is published yet. Always offers a real next step. */
export function EmptyTrips({ title, body, actionLabel, href = '/plan-your-trip', tone = 'night', className }: EmptyTripsProps) {
  const night = tone === 'night';
  return (
    <div
      className={cn(
        'relative isolate grid gap-6 overflow-hidden rounded-[14px] border p-7 sm:grid-cols-[auto_1fr] sm:items-center sm:p-10',
        night ? 'hairline bg-deep' : 'border-ink/15 bg-sand',
        className,
      )}
    >
      <div aria-hidden className={cn('absolute inset-0 -z-10', night ? 'contour-lines-light' : 'contour-lines')} />
      <Compass aria-hidden strokeWidth={1.25} className={cn('size-12', night ? 'text-sun' : 'text-teal')} />
      <div>
        <p className={cn('font-display text-[1.6rem] leading-tight', night ? 'text-paper' : 'text-ink')}>{title}</p>
        <p className={cn('mt-2 max-w-[56ch] leading-relaxed', night ? 'text-mist' : 'text-ink/75')}>{body}</p>
        <ButtonLink href={href} tone={tone} className="mt-5">
          {actionLabel}
        </ButtonLink>
      </div>
    </div>
  );
}

/** Underlined arrow link, the same voice as the one in SectionHeading. */
export function ArrowLink({ href, children, tone = 'night', className }: { href: string; children: ReactNode; tone?: 'night' | 'paper'; className?: string }) {
  return (
    <Link
      href={href}
      className={cn(
        'group/arrow inline-flex min-h-11 items-center gap-2 border-b pb-0.5 font-semibold transition-colors',
        tone === 'night' ? 'border-sun/50 text-paper hover:border-sun' : 'border-teal/40 text-teal hover:border-teal',
        className,
      )}
    >
      {children}
      <ArrowRight aria-hidden className="size-4 shrink-0 transition-transform duration-300 group-hover/arrow:translate-x-1" />
    </Link>
  );
}

/** A category's own picture, or a stock photo standing in when staff have not set one. */
export function CategoryPhoto({
  category,
  fallback,
  sizes,
  className,
  priority,
}: {
  category: Pick<CategoryData, 'imageUrl'>;
  fallback: PhotoName;
  sizes: string;
  className?: string;
  priority?: boolean;
}) {
  // The picture sits behind the category's name, so it is decorative for screen readers.
  return category.imageUrl ? (
    <Photo src={category.imageUrl} alt="" fill sizes={sizes} quality={60} className={className} priority={priority} />
  ) : (
    <Photo name={fallback} alt="" fill sizes={sizes} quality={60} className={className} priority={priority} />
  );
}

/** Short notes as an accordion, one open at a time. Keeps a reading section short on phones. */
export function NotesAccordion({ items, name, tone = 'paper' }: { items: { title: string; body: string }[]; name: string; tone?: 'night' | 'paper' }) {
  const night = tone === 'night';
  return (
    <div className={cn('border-t', night ? 'hairline' : 'border-ink/15')}>
      {items.map((item, i) => (
        <details key={item.title} name={name} open={i === 0} className={cn('group/note border-b', night ? 'hairline' : 'border-ink/15')}>
          <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-6 py-3 [&::-webkit-details-marker]:hidden">
            <span className={cn('font-display text-[1.35rem] leading-tight', night ? 'text-paper' : 'text-ink')}>{item.title}</span>
            <span aria-hidden className={cn('relative size-4 shrink-0', night ? 'text-sun' : 'text-teal')}>
              <span className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-current" />
              <span className="absolute inset-y-0 left-1/2 w-px -translate-x-1/2 bg-current transition-transform duration-300 group-open/note:scale-y-0" />
            </span>
          </summary>
          <p className={cn('max-w-[60ch] pb-5 leading-relaxed', night ? 'text-mist' : 'text-ink/75')}>{item.body}</p>
        </details>
      ))}
    </div>
  );
}

/** Reads a list of { title, body } written as an array in a messages file. */
export function noteItems(raw: unknown): { title: string; body: string }[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((item: unknown) => {
    if (typeof item !== 'object' || item === null) return [];
    const { title, body } = item as { title?: unknown; body?: unknown };
    return typeof title === 'string' && typeof body === 'string' ? [{ title, body }] : [];
  });
}
