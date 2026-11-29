// Small pieces shared by the four service landing pages (safaris, Kilimanjaro, Zanzibar, day trips).
// Everything sits on the dark live world: headings straight on it, information in small glass cards.
// Usage: <Head title="…" more={{ href, label }} />, <TripCard pkg={pkg} locale={locale} />, <TripRail …/>, <PhotoTile …/>,
//        <EmptyTrips … />, <HeroActions … />, <NotesAccordion … />, toursHref('SAFARI', slug)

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
import { ButtonLink } from '@/components/site/ButtonLink';
import { BTN, CardRow, H2, H3, MORE, NOTE_CARD, QUIET, TRIP_ITEM } from './ui';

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

/** A title in two tones, like the home page: the part after the last comma is set in sun. No comma, one tone. */
export function TwoTone({ text }: { text: string }) {
  const cut = text.lastIndexOf(',');
  if (cut < 3 || cut > text.length - 4) return <>{text}</>;
  return (
    <>
      {text.slice(0, cut + 1)} <span className="text-sun">{text.slice(cut + 1).trim()}</span>
    </>
  );
}

type HeadProps = {
  title: string;
  id?: string;
  /** One short line under the title. */
  intro?: string;
  /** The "see all" link, on the title's row at the right. */
  more?: { href: string; label: string };
  as?: 'h2' | 'h3';
  /** Hide the intro on phones, where the section should stay short. */
  introFromTablet?: boolean;
  className?: string;
};

/** A section header on the world: one row (title left, "see all" right) and at most one line under it. */
export function Head({ title, id, intro, more, as: Tag = 'h2', introFromTablet = false, className }: HeadProps) {
  return (
    <div className={className}>
      {/* A short link shares the title's row even on a phone; a long one drops under the title there. */}
      <div className={cn('flex items-end justify-between gap-x-5', more && more.label.length > 10 && 'max-sm:flex-wrap')}>
        <Tag id={id} className={cn(H2, 'min-w-0')}>
          <TwoTone text={title} />
        </Tag>
        {more && (
          <Link href={more.href} className={MORE}>
            {more.label}
            <ArrowRight aria-hidden className="size-4 transition-transform group-hover/more:translate-x-0.5" />
          </Link>
        )}
      </div>
      {intro && <p className={cn('mt-2 max-w-[38rem] text-[0.9375rem] leading-relaxed text-paper/85 on-world', introFromTablet && 'max-sm:hidden')}>{intro}</p>}
    </div>
  );
}

/** One quiet line straight on the world, between two sections. Tablets and up; phones stay short. */
export function WorldLine({ children }: { children: ReactNode }) {
  return <p className="column text-center font-display text-[1.2rem] leading-snug text-paper/90 on-world max-md:hidden lg:text-[1.35rem]">{children}</p>;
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
  /** Kept for older calls; every rail is on the dark world now. */
  tone?: 'night' | 'paper';
  heading?: 'h2' | 'h3' | 'h4';
  itemClassName?: string;
};

/** A row of compact package cards: a grid that fills the width when there are only a few, a swipe rail otherwise. */
export async function TripRail({ packages, locale, label, heading = 'h3', itemClassName = TRIP_ITEM }: TripRailProps) {
  const c = await getTranslations('common');
  return (
    <CardRow label={label} prevLabel={c('carousel.previous')} nextLabel={c('carousel.next')} itemClassName={itemClassName}>
      {packages.map((pkg) => (
        <TripCard key={pkg.id} pkg={pkg} locale={locale} heading={heading} />
      ))}
    </CardRow>
  );
}

/** The two actions under a service page's title: jump to the trips on this page (the one button), or start planning (a quiet link). */
export function HeroActions({ anchor, anchorLabel, planLabel }: { anchor: string; anchorLabel: string; planLabel: string }) {
  return (
    <>
      <a href={anchor} className={BTN}>
        {anchorLabel}
        <ArrowRight aria-hidden className="size-4" />
      </a>
      <Link href="/plan-your-trip" className={cn(QUIET, 'on-world')}>
        {planLabel}
      </Link>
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
    <div className={cn(NOTE_CARD, 'max-w-[40rem]', className)}>
      <p className={H3}>{title}</p>
      <p className="mt-1.5 text-[0.9375rem] leading-relaxed text-sand/85">{body}</p>
      <ButtonLink href={href} fullOnPhone className="mt-4">
        {actionLabel}
      </ButtonLink>
    </div>
  );
}

/** A quiet arrow link, the same voice as the "see all" link beside a heading. */
export function ArrowLink({ href, children, className }: { href: string; children: ReactNode; /** Kept for older calls. */ tone?: 'night' | 'paper'; className?: string }) {
  return (
    <Link href={href} className={cn('group/arrow inline-flex min-h-11 items-center gap-1.5 text-[0.9rem] font-semibold text-paper transition-colors hover:text-sun', className)}>
      {children}
      <ArrowRight aria-hidden className="size-4 shrink-0 transition-transform duration-300 group-hover/arrow:translate-x-0.5" />
    </Link>
  );
}

type PhotoTileProps = {
  href: string;
  /** A <Photo fill /> or <CategoryPhoto />. */
  photo: ReactNode;
  /** The small sun line above the title: "3 trips", "Planned to order". */
  label?: string;
  title: string;
  text?: string | null;
  heading?: 'h3' | 'h4';
  className?: string;
};

/** A compact photo card (the home page's kind): the photo fills it, a small sun line, the title and two quiet lines. */
export function PhotoTile({ href, photo, label, title, text, heading: Tag = 'h3', className }: PhotoTileProps) {
  return (
    <Link href={href} className={cn('group relative isolate flex h-56 flex-col justify-end overflow-hidden rounded-[14px] p-4 ring-1 ring-white/10 xl:h-60', className)}>
      <span className="absolute inset-0 -z-20 transition-transform duration-700 group-hover:scale-[1.05] motion-reduce:transition-none">{photo}</span>
      <span aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-t from-night/95 via-night/45 to-transparent" />
      {label && <span className="text-[0.75rem] font-medium text-sun">{label}</span>}
      <span className="mt-0.5 flex items-end justify-between gap-3">
        <Tag className="font-display text-[1.25rem] leading-[1.12] text-paper">{title}</Tag>
        <ArrowRight aria-hidden className="mb-0.5 size-4 shrink-0 text-paper transition-transform group-hover:translate-x-0.5" />
      </span>
      {text && <span className="mt-1.5 line-clamp-2 text-[0.8125rem] leading-snug text-paper/80">{text}</span>}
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
  /** Kept for older calls. */
  tone?: 'night' | 'paper';
  /** Print 01, 02… before each title. */
  numbered?: boolean;
};

/** Short notes as an accordion, one open at a time. Keeps a reading section short, on phones above all. */
export function NotesAccordion({ items, name, numbered = false }: NotesAccordionProps) {
  return (
    <div className="border-t border-white/10">
      {items.map((item, i) => (
        <details key={item.title} name={name} open={i === 0} className="group/note border-b border-white/10">
          <summary className="flex min-h-12 cursor-pointer list-none items-center gap-3 py-2.5 [&::-webkit-details-marker]:hidden">
            {numbered && (
              <span aria-hidden className="w-6 shrink-0 text-[0.75rem] font-semibold tabular-nums text-sun">
                {String(i + 1).padStart(2, '0')}
              </span>
            )}
            <span className="grow font-display text-[1.0625rem] leading-tight text-paper transition-colors group-open/note:text-sun sm:text-[1.125rem]">{item.title}</span>
            <span aria-hidden className="relative size-3 shrink-0 text-sun">
              <span className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-current" />
              <span className="absolute inset-y-0 left-1/2 w-px -translate-x-1/2 bg-current transition-transform duration-300 group-open/note:scale-y-0" />
            </span>
          </summary>
          <p className={cn('max-w-[62ch] pb-4 text-[0.9063rem] leading-relaxed text-sand/85', numbered && 'pl-9')}>{item.body}</p>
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
