// Small pieces shared by the four service landing pages (safaris, Kilimanjaro, Zanzibar, day trips).
// Usage: <TripCard pkg={pkg} locale={locale} />, <TripRail …>{cards}</TripRail>, <EmptyTrips … />, <HeroActions … />, toursHref('SAFARI', slug)

import type { ReactNode } from 'react';
import type { ServiceLine } from '@prisma/client';
import { getTranslations } from 'next-intl/server';
import { ArrowRight } from 'lucide-react';
import type { CategoryData, PackageCardData } from '@/lib/catalog';
import { DIFFICULTY_KEYS, SERVICE_LINE_KEYS, formatDuration } from '@/lib/format';
import type { PhotoName } from '@/lib/media';
import { cn } from '@/lib/cn';
import { Link } from '@/i18n/navigation';
import { PackageCard } from '@/components/catalog/PackageCard';
import { Photo } from '@/components/media/Photo';
import { Rail } from '@/components/motion/Rail';
import { ButtonLink } from '@/components/site/ButtonLink';
import { buttonClass } from '@/components/ui/Button';
import { NOTE_CARD } from './ui';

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

/** A swipe rail of package cards that runs to the edges of its sheet. */
export async function TripRail({ packages, locale, label, tone = 'paper', heading = 'h3', itemClassName = 'w-[78%] sm:w-[44%] lg:w-[31.5%]' }: TripRailProps) {
  const c = await getTranslations('common');
  return (
    <Rail label={label} prevLabel={c('carousel.previous')} nextLabel={c('carousel.next')} tone={tone} progress bleed itemClassName={itemClassName}>
      {packages.map((pkg) => (
        <TripCard key={pkg.id} pkg={pkg} locale={locale} heading={heading} />
      ))}
    </Rail>
  );
}

/** The two buttons on a service page's hero sheet: jump to the trips on this page, or start planning. */
export function HeroActions({ anchor, anchorLabel, planLabel }: { anchor: string; anchorLabel: string; planLabel: string }) {
  return (
    <>
      <a href={anchor} className={buttonClass('primary', 'md', '!rounded-full max-sm:grow')}>
        {anchorLabel}
      </a>
      <ButtonLink href="/plan-your-trip" variant="secondary" tone="paper" className="max-sm:grow">
        {planLabel}
      </ButtonLink>
    </>
  );
}

type EmptyTripsProps = {
  title: string;
  body: string;
  actionLabel: string;
  href?: string;
  className?: string;
};

/** Shown where a list of trips would be when nothing is published yet. Always offers a real next step. */
export function EmptyTrips({ title, body, actionLabel, href = '/plan-your-trip', className }: EmptyTripsProps) {
  return (
    <div className={cn(NOTE_CARD, className)}>
      <div aria-hidden className="contour-lines absolute inset-0 -z-10" />
      <p className="font-display text-[1.375rem] leading-tight text-ink sm:text-[1.6rem]">{title}</p>
      <p className="mt-2 max-w-[56ch] leading-relaxed text-ink/75">{body}</p>
      <ButtonLink href={href} tone="paper" fullOnPhone className="mt-5">
        {actionLabel}
      </ButtonLink>
    </div>
  );
}

/** A quiet arrow link, the same voice as the "See all" link in SectionHeading. */
export function ArrowLink({ href, children, tone = 'paper', className }: { href: string; children: ReactNode; tone?: 'night' | 'paper'; className?: string }) {
  return (
    <Link
      href={href}
      className={cn(
        'group/arrow inline-flex min-h-11 items-center gap-1.5 text-[0.94rem] font-semibold transition-colors',
        tone === 'night' ? 'text-paper hover:text-sun' : 'text-teal hover:text-forest',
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

type NotesAccordionProps = {
  items: { title: string; body: string }[];
  /** Shared by the group, so only one note is open at a time. */
  name: string;
  tone?: 'night' | 'paper';
  /** Print 01, 02… before each title. */
  numbered?: boolean;
};

/** Short notes as an accordion, one open at a time. Keeps a reading section short on phones. */
export function NotesAccordion({ items, name, tone = 'paper', numbered = false }: NotesAccordionProps) {
  const night = tone === 'night';
  const line = night ? 'border-paper/15' : 'border-ink/10';
  return (
    <div className={cn('border-t', line)}>
      {items.map((item, i) => (
        <details key={item.title} name={name} open={i === 0} className={cn('group/note border-b', line)}>
          <summary className="flex min-h-14 cursor-pointer list-none items-center gap-4 py-3 [&::-webkit-details-marker]:hidden">
            {numbered && (
              <span aria-hidden className={cn('w-7 shrink-0 text-[0.8125rem] font-semibold tabular-nums', night ? 'text-sun' : 'text-teal')}>
                {String(i + 1).padStart(2, '0')}
              </span>
            )}
            <span className={cn('grow font-display text-[1.2rem] leading-tight md:text-[1.35rem]', night ? 'text-paper' : 'text-ink')}>{item.title}</span>
            <span aria-hidden className={cn('relative size-3.5 shrink-0', night ? 'text-sun' : 'text-teal')}>
              <span className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-current" />
              <span className="absolute inset-y-0 left-1/2 w-px -translate-x-1/2 bg-current transition-transform duration-300 group-open/note:scale-y-0" />
            </span>
          </summary>
          <p className={cn('max-w-[60ch] pb-5 leading-relaxed', numbered && 'pl-11', night ? 'text-paper/80' : 'text-ink/75')}>{item.body}</p>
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
