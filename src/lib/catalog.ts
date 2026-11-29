import 'server-only';
import { unstable_cache } from 'next/cache';
import { getLocale } from 'next-intl/server';
import type {
  AccommodationTier,
  Currency,
  Difficulty,
  Prisma,
  PricingBasis,
  ServiceLine,
  TravelStyle,
} from '@prisma/client';
import { db } from './db';
import { translate } from './translate';

// Every public read of the catalog and editorial content goes through this file.
//  - Only PUBLISHED packages, destinations and guides, and published testimonials, FAQs and team members.
//  - Money leaves as a string in its own currency (never a Decimal, never converted).
//  - Dates leave as ISO strings, because cached results are stored as JSON.
//  - Text comes back in the visitor's language where staff have checked a translation, else in English.
//  - Results are cached. After an admin change call `updateTag(CATALOG_TAG)` or `updateTag(CONTENT_TAG)`.

/** Packages, categories, destinations. */
export const CATALOG_TAG = 'catalog';
/** Testimonials, FAQs, guides, team, content blocks. */
export const CONTENT_TAG = 'content';

// Time-based refresh as a safety net (availability windows pass, a tag refresh might be missed).
const REVALIDATE_SECONDS = 3600;
const catalogCache = { tags: [CATALOG_TAG], revalidate: REVALIDATE_SECONDS };
const contentCache = { tags: [CONTENT_TAG], revalidate: REVALIDATE_SECONDS };

export const DEFAULT_PER_PAGE = 12;
const MAX_PER_PAGE = 48;

// ───────────────────────── Types ─────────────────────────

export type Paginated<T> = { items: T[]; total: number; page: number; pageCount: number };

export type PackageCardData = {
  id: string;
  slug: string;
  title: string;
  summary: string | null;
  serviceLine: ServiceLine;
  categoryName: string | null;
  categorySlug: string | null;
  durationDays: number;
  durationNights: number | null;
  difficulty: Difficulty | null;
  routeName: string | null;
  travelStyles: TravelStyle[];
  /** Null means no confirmed price: show "Request a quote". */
  startingPrice: string | null;
  startingCurrency: Currency;
  heroImageUrl: string | null;
  heroImageAlt: string | null;
  isFeatured: boolean;
  /** Names of the published destinations this trip visits, in visiting order. */
  destinationNames: string[];
};

export type DestinationCardData = {
  slug: string;
  name: string;
  region: string | null;
  summary: string | null;
  heroImageUrl: string | null;
  heroImageAlt: string | null;
  latitude: number | null;
  longitude: number | null;
  isFeatured: boolean;
  /** Published packages that visit this destination. */
  packageCount: number;
};

export type CatalogImage = { url: string; alt: string | null };

export type ItineraryDayData = {
  dayNumber: number;
  title: string;
  description: string | null;
  activities: string[];
  locations: string[];
  accommodation: string | null;
  meals: string | null;
  travelTime: string | null;
  imageUrl: string | null;
  imageAlt: string | null;
};

export type PackageDestinationData = {
  slug: string;
  name: string;
  region: string | null;
  summary: string | null;
  heroImageUrl: string | null;
  heroImageAlt: string | null;
  latitude: number | null;
  longitude: number | null;
};

export type OptionalActivityData = {
  id: string;
  name: string;
  description: string | null;
  price: string | null;
  currency: Currency | null;
};

export type PricingRuleData = {
  id: string;
  label: string | null;
  currency: Currency;
  basis: PricingBasis;
  travelStyle: TravelStyle | null;
  accommodationTier: AccommodationTier | null;
  minPax: number | null;
  maxPax: number | null;
  adultPrice: string;
  childPrice: string | null;
  seasonName: string | null;
  seasonStart: string | null;
  seasonEnd: string | null;
};

export type AvailabilityData = {
  id: string;
  startDate: string;
  endDate: string;
  /** Null when the departure has no seat limit. */
  spotsTotal: number | null;
  spotsLeft: number | null;
  note: string | null;
};

export type PackageDetail = PackageCardData & {
  categoryId: string | null;
  description: string | null;
  highlights: string[];
  accommodationTiers: AccommodationTier[];
  minTravelers: number;
  maxTravelers: number | null;
  startLocation: string | null;
  endLocation: string | null;
  included: string[];
  excluded: string[];
  priceNote: string | null;
  isBookable: boolean;
  seoTitle: string | null;
  seoDescription: string | null;
  publishedAt: string | null;
  updatedAt: string;
  itinerary: ItineraryDayData[];
  images: CatalogImage[];
  destinations: PackageDestinationData[];
  optionalActivities: OptionalActivityData[];
  pricing: PricingRuleData[];
  availability: AvailabilityData[];
};

export type CategoryData = {
  slug: string;
  name: string;
  serviceLine: ServiceLine;
  description: string | null;
  imageUrl: string | null;
  /** Published packages in this category. */
  packageCount: number;
};

export type DestinationDetail = DestinationCardData & {
  description: string | null;
  attractions: string[];
  bestTimeToVisit: string | null;
  seoTitle: string | null;
  seoDescription: string | null;
  updatedAt: string;
  images: CatalogImage[];
  packages: PackageCardData[];
};

export type TestimonialData = {
  id: string;
  travelerName: string;
  country: string | null;
  tripLabel: string | null;
  /** 1 to 5, or null when the traveller gave none. Never invented. */
  rating: number | null;
  quote: string;
  photoUrl: string | null;
  travelDate: string | null;
  isFeatured: boolean;
  /** The published package this review is about, if any. */
  package: { slug: string; title: string } | null;
};

export type FaqData = { id: string; question: string; answer: string };
/** `category` is an empty string for questions filed under no category. */
export type FaqGroup = { category: string; items: FaqData[] };

export type GuideCardData = {
  slug: string;
  title: string;
  excerpt: string | null;
  coverImageUrl: string | null;
  coverImageAlt: string | null;
  category: string | null;
  publishedAt: string | null;
};

export type GuideDetail = GuideCardData & {
  /** Plain paragraphs separated by blank lines. */
  body: string;
  seoTitle: string | null;
  seoDescription: string | null;
  updatedAt: string;
};

export type TeamMemberData = { id: string; name: string; roleTitle: string; bio: string | null; photoUrl: string | null };

export type SlugEntry = { slug: string; updatedAt: string };
export type PublishedSlugs = { packages: SlugEntry[]; destinations: SlugEntry[]; guides: SlugEntry[] };

// ───────────────────────── Helpers ─────────────────────────

const PUBLISHED = 'PUBLISHED' as const;

const iso = (d: Date) => d.toISOString();
/** Ids are read to find translations; some public shapes do not carry them. */
function withoutId<T extends { id: string }>(row: T): Omit<T, 'id'> {
  const copy: Omit<T, 'id'> & { id?: string } = { ...row };
  delete copy.id;
  return copy;
}
const isoOrNull = (d: Date | null) => (d ? d.toISOString() : null);

function paging(page?: number, perPage?: number) {
  const size = Math.min(Math.max(Math.trunc(perPage ?? DEFAULT_PER_PAGE) || DEFAULT_PER_PAGE, 1), MAX_PER_PAGE);
  const current = Math.max(Math.trunc(page ?? 1) || 1, 1);
  return { size, current, skip: (current - 1) * size };
}

function paginated<T>(items: T[], total: number, current: number, size: number): Paginated<T> {
  return { items, total, page: current, pageCount: Math.max(Math.ceil(total / size), 1) };
}

const cardSelect = {
  id: true,
  slug: true,
  title: true,
  summary: true,
  serviceLine: true,
  durationDays: true,
  durationNights: true,
  difficulty: true,
  routeName: true,
  travelStyles: true,
  startingPrice: true,
  startingCurrency: true,
  heroImageUrl: true,
  heroImageAlt: true,
  isFeatured: true,
  category: { select: { name: true, slug: true, isActive: true } },
  destinations: {
    where: { destination: { status: PUBLISHED } },
    orderBy: { sortOrder: 'asc' },
    select: { destination: { select: { name: true } } },
  },
} satisfies Prisma.TourPackageSelect;

type CardRow = Prisma.TourPackageGetPayload<{ select: typeof cardSelect }>;

function toCard(row: CardRow): PackageCardData {
  const category = row.category?.isActive ? row.category : null;
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    summary: row.summary,
    serviceLine: row.serviceLine,
    categoryName: category?.name ?? null,
    categorySlug: category?.slug ?? null,
    durationDays: row.durationDays,
    durationNights: row.durationNights,
    difficulty: row.difficulty,
    routeName: row.routeName,
    travelStyles: row.travelStyles,
    startingPrice: row.startingPrice ? row.startingPrice.toString() : null,
    startingCurrency: row.startingCurrency,
    heroImageUrl: row.heroImageUrl,
    heroImageAlt: row.heroImageAlt,
    isFeatured: row.isFeatured,
    destinationNames: row.destinations.map((d) => d.destination.name),
  };
}

const cardOrder = [
  { isFeatured: 'desc' },
  { durationDays: 'asc' },
  { title: 'asc' },
] satisfies Prisma.TourPackageOrderByWithRelationInput[];

const destinationCardSelect = {
  slug: true,
  name: true,
  region: true,
  summary: true,
  heroImageUrl: true,
  heroImageAlt: true,
  latitude: true,
  longitude: true,
  isFeatured: true,
  _count: { select: { packages: { where: { package: { status: PUBLISHED } } } } },
} satisfies Prisma.DestinationSelect;

type DestinationCardRow = Prisma.DestinationGetPayload<{ select: typeof destinationCardSelect }>;

function toDestinationCard(row: DestinationCardRow): DestinationCardData {
  return {
    slug: row.slug,
    name: row.name,
    region: row.region,
    summary: row.summary,
    heroImageUrl: row.heroImageUrl,
    heroImageAlt: row.heroImageAlt,
    latitude: row.latitude,
    longitude: row.longitude,
    isFeatured: row.isFeatured,
    packageCount: row._count.packages,
  };
}

/** Today at 00:00 UTC, the form Postgres DATE columns are compared in. */
function todayDate(): Date {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
}

/** The language of the page being built; English outside a page (the sitemap). */
async function currentLocale(): Promise<string> {
  try {
    return await getLocale();
  } catch {
    return 'en';
  }
}

// ───────────────────────── Packages ─────────────────────────

const featuredPackages = unstable_cache(
  async (locale: string, limit: number): Promise<PackageCardData[]> => {
    const rows = await db.tourPackage.findMany({
      where: { status: PUBLISHED, isFeatured: true },
      orderBy: [{ publishedAt: 'desc' }, { title: 'asc' }],
      take: limit,
      select: cardSelect,
    });
    return (await translate(locale, 'tourPackage', rows)).map(toCard);
  },
  ['catalog:featured-packages'],
  catalogCache,
);

/** Published packages marked as featured, newest first. */
export async function getFeaturedPackages(limit = 6): Promise<PackageCardData[]> {
  return featuredPackages(await currentLocale(), Math.min(Math.max(Math.trunc(limit) || 6, 1), MAX_PER_PAGE));
}

export type PackageFilters = {
  serviceLine?: ServiceLine;
  categorySlug?: string;
  destinationSlug?: string;
  difficulty?: Difficulty;
  travelStyle?: TravelStyle;
  /** Free text: matches title, summary, route name and destination names. */
  q?: string;
  page?: number;
  perPage?: number;
};

type NormalFilters = {
  serviceLine: ServiceLine | null;
  categorySlug: string | null;
  destinationSlug: string | null;
  difficulty: Difficulty | null;
  travelStyle: TravelStyle | null;
  q: string | null;
  page: number;
  perPage: number;
};

async function queryPackages(locale: string, f: NormalFilters): Promise<Paginated<PackageCardData>> {
  const where: Prisma.TourPackageWhereInput = { status: PUBLISHED };
  if (f.serviceLine) where.serviceLine = f.serviceLine;
  if (f.categorySlug) where.category = { slug: f.categorySlug, isActive: true };
  if (f.destinationSlug) {
    where.destinations = { some: { destination: { slug: f.destinationSlug, status: PUBLISHED } } };
  }
  if (f.difficulty) where.difficulty = f.difficulty;
  if (f.travelStyle) where.travelStyles = { has: f.travelStyle };
  if (f.q) {
    const contains = { contains: f.q, mode: 'insensitive' as const };
    where.OR = [
      { title: contains },
      { summary: contains },
      { routeName: contains },
      { destinations: { some: { destination: { status: PUBLISHED, name: contains } } } },
    ];
  }
  const skip = (f.page - 1) * f.perPage;
  const [rows, total] = await db.$transaction([
    db.tourPackage.findMany({ where, orderBy: cardOrder, skip, take: f.perPage, select: cardSelect }),
    db.tourPackage.count({ where }),
  ]);
  return paginated((await translate(locale, 'tourPackage', rows)).map(toCard), total, f.page, f.perPage);
}

const cachedPackages = unstable_cache(queryPackages, ['catalog:packages'], catalogCache);

/** Published packages, filtered and paginated (12 per page unless told otherwise). */
export async function listPackages(filters: PackageFilters = {}): Promise<Paginated<PackageCardData>> {
  const { size, current } = paging(filters.page, filters.perPage);
  const q = filters.q?.trim().slice(0, 80) || null;
  // A fixed key order keeps the cache key stable whatever order the caller used.
  const normal: NormalFilters = {
    serviceLine: filters.serviceLine ?? null,
    categorySlug: filters.categorySlug || null,
    destinationSlug: filters.destinationSlug || null,
    difficulty: filters.difficulty ?? null,
    travelStyle: filters.travelStyle ?? null,
    q,
    page: current,
    perPage: size,
  };
  // Free-text searches are not cached: visitors can type anything, which would fill the cache.
  const locale = await currentLocale();
  return q ? queryPackages(locale, normal) : cachedPackages(locale, normal);
}

const packageBySlug = unstable_cache(
  async (locale: string, slug: string): Promise<PackageDetail | null> => {
    const found = await db.tourPackage.findFirst({
      where: { slug, status: PUBLISHED },
      select: {
        ...cardSelect,
        categoryId: true,
        description: true,
        highlights: true,
        accommodationTiers: true,
        minTravelers: true,
        maxTravelers: true,
        startLocation: true,
        endLocation: true,
        included: true,
        excluded: true,
        priceNote: true,
        isBookable: true,
        seoTitle: true,
        seoDescription: true,
        publishedAt: true,
        updatedAt: true,
        itinerary: {
          orderBy: { dayNumber: 'asc' },
          select: {
            id: true,
            dayNumber: true,
            title: true,
            description: true,
            activities: true,
            locations: true,
            accommodation: true,
            meals: true,
            travelTime: true,
            imageUrl: true,
            imageAlt: true,
          },
        },
        images: { orderBy: { sortOrder: 'asc' }, select: { url: true, alt: true } },
        destinations: {
          where: { destination: { status: PUBLISHED } },
          orderBy: { sortOrder: 'asc' },
          select: {
            destination: {
              select: {
                id: true,
                name: true,
                slug: true,
                region: true,
                summary: true,
                heroImageUrl: true,
                heroImageAlt: true,
                latitude: true,
                longitude: true,
              },
            },
          },
        },
        optionalActivities: {
          orderBy: { sortOrder: 'asc' },
          select: { id: true, name: true, description: true, price: true, currency: true },
        },
        pricing: {
          where: { isActive: true },
          orderBy: [{ currency: 'asc' }, { adultPrice: 'asc' }],
          select: {
            id: true,
            label: true,
            currency: true,
            basis: true,
            travelStyle: true,
            accommodationTier: true,
            minPax: true,
            maxPax: true,
            adultPrice: true,
            childPrice: true,
            seasonName: true,
            seasonStart: true,
            seasonEnd: true,
          },
        },
        availability: {
          // Same rule as the request form (src/lib/enquiries.ts): a departure that starts today is no longer offered.
          where: { isOpen: true, startDate: { gt: todayDate() } },
          orderBy: { startDate: 'asc' },
          take: 24,
          select: { id: true, startDate: true, endDate: true, spotsTotal: true, spotsBooked: true, note: true },
        },
      },
    });
    if (!found) return null;
    const [row] = await translate(locale, 'tourPackage', [found]);
    const [itinerary, places, extras] = await Promise.all([
      translate(locale, 'itineraryDay', row.itinerary),
      translate(locale, 'destination', row.destinations.map((d) => d.destination)),
      translate(locale, 'packageOptionalActivity', row.optionalActivities),
    ]);

    return {
      ...toCard(row),
      categoryId: row.category?.isActive ? row.categoryId : null,
      description: row.description,
      highlights: row.highlights,
      accommodationTiers: row.accommodationTiers,
      minTravelers: row.minTravelers,
      maxTravelers: row.maxTravelers,
      startLocation: row.startLocation,
      endLocation: row.endLocation,
      included: row.included,
      excluded: row.excluded,
      priceNote: row.priceNote,
      isBookable: row.isBookable,
      seoTitle: row.seoTitle,
      seoDescription: row.seoDescription,
      publishedAt: isoOrNull(row.publishedAt),
      updatedAt: iso(row.updatedAt),
      itinerary: itinerary.map(withoutId),
      images: row.images,
      destinations: places.map(withoutId),
      optionalActivities: extras.map((a) => ({
        id: a.id,
        name: a.name,
        description: a.description,
        // An activity price needs its currency to mean anything; without one it is treated as "ask us".
        price: a.price && a.currency ? a.price.toString() : null,
        currency: a.price && a.currency ? a.currency : null,
      })),
      pricing: row.pricing.map((p) => ({
        id: p.id,
        label: p.label,
        currency: p.currency,
        basis: p.basis,
        travelStyle: p.travelStyle,
        accommodationTier: p.accommodationTier,
        minPax: p.minPax,
        maxPax: p.maxPax,
        adultPrice: p.adultPrice.toString(),
        childPrice: p.childPrice ? p.childPrice.toString() : null,
        seasonName: p.seasonName,
        seasonStart: isoOrNull(p.seasonStart),
        seasonEnd: isoOrNull(p.seasonEnd),
      })),
      availability: row.availability
        .map((a) => ({
          id: a.id,
          startDate: iso(a.startDate),
          endDate: iso(a.endDate),
          spotsTotal: a.spotsTotal,
          spotsLeft: a.spotsTotal === null ? null : Math.max(a.spotsTotal - a.spotsBooked, 0),
          note: a.note,
        }))
        // A full departure is not an open one.
        .filter((a) => a.spotsLeft === null || a.spotsLeft > 0),
    };
  },
  ['catalog:package'],
  catalogCache,
);

/**
 * One published package with its ordered itinerary, gallery, destinations, optional activities,
 * active price rules and open future departures. Null when it does not exist or is not published.
 */
export async function getPackageBySlug(slug: string): Promise<PackageDetail | null> {
  return (await isPublishedSlug('packages', slug)) ? packageBySlug(await currentLocale(), slug) : null;
}

const relatedPackages = unstable_cache(
  async (locale: string, id: string, serviceLine: ServiceLine, destinationSlugs: string[], limit: number): Promise<PackageCardData[]> => {
    const or: Prisma.TourPackageWhereInput[] = [{ serviceLine }];
    if (destinationSlugs.length > 0) {
      or.push({ destinations: { some: { destination: { slug: { in: destinationSlugs }, status: PUBLISHED } } } });
    }
    const rows = await db.tourPackage.findMany({
      where: { status: PUBLISHED, id: { not: id }, OR: or },
      orderBy: cardOrder,
      // A few extra so the same service line can be put first below.
      take: limit * 3,
      select: cardSelect,
    });
    const same = rows.filter((r) => r.serviceLine === serviceLine);
    const other = rows.filter((r) => r.serviceLine !== serviceLine);
    return (await translate(locale, 'tourPackage', [...same, ...other].slice(0, limit))).map(toCard);
  },
  ['catalog:related-packages'],
  catalogCache,
);

/** Other published packages of the same kind first, then ones that share a destination. */
export async function getRelatedPackages(
  pkg: Pick<PackageDetail, 'id' | 'serviceLine'> & { destinations?: Array<{ slug: string }> },
  limit = 3,
): Promise<PackageCardData[]> {
  const slugs = (pkg.destinations ?? []).map((d) => d.slug).sort();
  return relatedPackages(await currentLocale(), pkg.id, pkg.serviceLine, slugs, Math.min(Math.max(Math.trunc(limit) || 3, 1), 12));
}

const categories = unstable_cache(
  async (serviceLine: ServiceLine | null): Promise<CategoryData[]> => {
    const rows = await db.tourCategory.findMany({
      where: { isActive: true, ...(serviceLine ? { serviceLine } : {}) },
      orderBy: [{ serviceLine: 'asc' }, { sortOrder: 'asc' }, { name: 'asc' }],
      select: {
        slug: true,
        name: true,
        serviceLine: true,
        description: true,
        imageUrl: true,
        _count: { select: { packages: { where: { status: PUBLISHED } } } },
      },
    });
    return rows.map(({ _count, ...rest }) => ({ ...rest, packageCount: _count.packages }));
  },
  ['catalog:categories'],
  catalogCache,
);

/** Active tour categories with the number of published packages in each (may be 0). */
export function listCategories(serviceLine?: ServiceLine): Promise<CategoryData[]> {
  return categories(serviceLine ?? null);
}

// ───────────────────────── Destinations ─────────────────────────

const destinations = unstable_cache(
  async (locale: string, featuredOnly: boolean, limit: number | null): Promise<DestinationCardData[]> => {
    const rows = await db.destination.findMany({
      where: { status: PUBLISHED, ...(featuredOnly ? { isFeatured: true } : {}) },
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
      ...(limit ? { take: limit } : {}),
      select: { id: true, ...destinationCardSelect },
    });
    return (await translate(locale, 'destination', rows)).map(toDestinationCard);
  },
  ['catalog:destinations'],
  catalogCache,
);

/** Published destinations in their set order. With coordinates where staff entered them (for the map). */
export async function listDestinations(options: { featuredOnly?: boolean; limit?: number } = {}): Promise<DestinationCardData[]> {
  const limit = options.limit ? Math.min(Math.max(Math.trunc(options.limit), 1), 100) : null;
  return destinations(await currentLocale(), Boolean(options.featuredOnly), limit);
}

/** What a visitor can see at each place and which published trips go there, for the map. */
export type MapPlaceDetail = { attractions: string[]; trips: Array<{ slug: string; title: string; durationDays: number; durationNights: number | null }> };

const mapPlaces = unstable_cache(
  async (locale: string): Promise<Record<string, MapPlaceDetail>> => {
    const rows = await db.destination.findMany({
      where: { status: PUBLISHED },
      select: {
        id: true,
        slug: true,
        attractions: true,
        packages: {
          where: { package: { status: PUBLISHED } },
          select: { package: { select: { id: true, slug: true, title: true, durationDays: true, durationNights: true, isFeatured: true } } },
        },
      },
    });
    const places = await translate(locale, 'destination', rows);
    const trips = await translate(locale, 'tourPackage', places.flatMap((place) => place.packages.map((p) => p.package)));
    const titles = new Map(trips.map((trip) => [trip.id, trip.title]));
    return Object.fromEntries(
      places.map((place) => [
        place.slug,
        {
          attractions: place.attractions,
          trips: place.packages
            .map((p) => p.package)
            .sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured) || a.durationDays - b.durationDays || a.title.localeCompare(b.title))
            .map((trip) => ({ slug: trip.slug, title: titles.get(trip.id) ?? trip.title, durationDays: trip.durationDays, durationNights: trip.durationNights })),
        },
      ]),
    );
  },
  ['catalog:map-places'],
  catalogCache,
);

export async function getMapPlaces(): Promise<Record<string, MapPlaceDetail>> {
  return mapPlaces(await currentLocale());
}

const destinationBySlug = unstable_cache(
  async (locale: string, slug: string): Promise<DestinationDetail | null> => {
    const found = await db.destination.findFirst({
      where: { slug, status: PUBLISHED },
      select: {
        id: true,
        ...destinationCardSelect,
        description: true,
        attractions: true,
        bestTimeToVisit: true,
        seoTitle: true,
        seoDescription: true,
        updatedAt: true,
        images: { orderBy: { sortOrder: 'asc' }, select: { url: true, alt: true } },
        packages: {
          where: { package: { status: PUBLISHED } },
          select: { package: { select: cardSelect } },
        },
      },
    });
    if (!found) return null;
    const [row] = await translate(locale, 'destination', [found]);
    const packages = (await translate(locale, 'tourPackage', row.packages.map((p) => p.package)))
      .map(toCard)
      .sort(
        (a, b) =>
          Number(b.isFeatured) - Number(a.isFeatured) || a.durationDays - b.durationDays || a.title.localeCompare(b.title),
      );
    return {
      ...toDestinationCard(row),
      description: row.description,
      attractions: row.attractions,
      bestTimeToVisit: row.bestTimeToVisit,
      seoTitle: row.seoTitle,
      seoDescription: row.seoDescription,
      updatedAt: iso(row.updatedAt),
      images: row.images,
      packages,
    };
  },
  ['catalog:destination'],
  catalogCache,
);

/** One published destination with its gallery and the published packages that visit it. */
export async function getDestinationBySlug(slug: string): Promise<DestinationDetail | null> {
  return (await isPublishedSlug('destinations', slug)) ? destinationBySlug(await currentLocale(), slug) : null;
}

// ───────────────────────── Testimonials, FAQs, guides, team ─────────────────────────

const testimonials = unstable_cache(
  async (featuredOnly: boolean, page: number, perPage: number): Promise<Paginated<TestimonialData>> => {
    const where: Prisma.TestimonialWhereInput = { isPublished: true, ...(featuredOnly ? { isFeatured: true } : {}) };
    const [rows, total] = await db.$transaction([
      db.testimonial.findMany({
        where,
        orderBy: [{ isFeatured: 'desc' }, { sortOrder: 'asc' }, { createdAt: 'desc' }],
        skip: (page - 1) * perPage,
        take: perPage,
        select: {
          id: true,
          travelerName: true,
          country: true,
          tripLabel: true,
          rating: true,
          quote: true,
          photoUrl: true,
          travelDate: true,
          isFeatured: true,
          package: { select: { slug: true, title: true, status: true } },
        },
      }),
      db.testimonial.count({ where }),
    ]);
    const items = rows.map(({ package: pkg, travelDate, rating, ...rest }) => ({
      ...rest,
      rating: rating !== null && rating >= 1 && rating <= 5 ? rating : null,
      travelDate: isoOrNull(travelDate),
      package: pkg && pkg.status === PUBLISHED ? { slug: pkg.slug, title: pkg.title } : null,
    }));
    return paginated(items, total, page, perPage);
  },
  ['content:testimonials'],
  contentCache,
);

/** Published testimonials only. An empty list means the section is left out; never fill it in. */
export function listTestimonials(
  options: { featuredOnly?: boolean; page?: number; perPage?: number } = {},
): Promise<Paginated<TestimonialData>> {
  const { size, current } = paging(options.page, options.perPage);
  return testimonials(Boolean(options.featuredOnly), current, size);
}

const faqs = unstable_cache(
  async (locale: string): Promise<FaqGroup[]> => {
    const rows = await db.faq.findMany({
      where: { isPublished: true },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
      select: { id: true, question: true, answer: true, category: true },
    });
    // Groups appear in the order of their first question, so staff control it with sortOrder.
    const groups = new Map<string, FaqData[]>();
    for (const { category, ...faq } of await translate(locale, 'faq', rows)) {
      const key = category?.trim() ?? '';
      const list = groups.get(key);
      if (list) list.push(faq);
      else groups.set(key, [faq]);
    }
    return Array.from(groups, ([category, items]) => ({ category, items }));
  },
  ['content:faqs'],
  contentCache,
);

/** Published FAQs grouped by category. */
export async function listFaqs(): Promise<FaqGroup[]> {
  return faqs(await currentLocale());
}

const guideCardSelect = {
  slug: true,
  title: true,
  excerpt: true,
  coverImageUrl: true,
  coverImageAlt: true,
  category: true,
  publishedAt: true,
} satisfies Prisma.TravelGuideSelect;

const guides = unstable_cache(
  async (locale: string, page: number, perPage: number): Promise<Paginated<GuideCardData>> => {
    const where: Prisma.TravelGuideWhereInput = { status: PUBLISHED };
    const [rows, total] = await db.$transaction([
      db.travelGuide.findMany({
        where,
        orderBy: [{ publishedAt: 'desc' }, { title: 'asc' }],
        skip: (page - 1) * perPage,
        take: perPage,
        select: { id: true, ...guideCardSelect },
      }),
      db.travelGuide.count({ where }),
    ]);
    const items = (await translate(locale, 'travelGuide', rows)).map(withoutId).map((g) => ({ ...g, publishedAt: isoOrNull(g.publishedAt) }));
    return paginated(items, total, page, perPage);
  },
  ['content:guides'],
  contentCache,
);

/** Published travel guides, newest first. */
export async function listGuides(options: { page?: number; perPage?: number } = {}): Promise<Paginated<GuideCardData>> {
  const { size, current } = paging(options.page, options.perPage);
  return guides(await currentLocale(), current, size);
}

const guideBySlug = unstable_cache(
  async (locale: string, slug: string): Promise<GuideDetail | null> => {
    const found = await db.travelGuide.findFirst({
      where: { slug, status: PUBLISHED },
      select: { id: true, ...guideCardSelect, body: true, seoTitle: true, seoDescription: true, updatedAt: true },
    });
    if (!found) return null;
    const row = withoutId((await translate(locale, 'travelGuide', [found]))[0]);
    return { ...row, publishedAt: isoOrNull(row.publishedAt), updatedAt: iso(row.updatedAt) };
  },
  ['content:guide'],
  contentCache,
);

export async function getGuideBySlug(slug: string): Promise<GuideDetail | null> {
  return (await isPublishedSlug('guides', slug)) ? guideBySlug(await currentLocale(), slug) : null;
}

const team = unstable_cache(
  async (locale: string): Promise<TeamMemberData[]> =>
    translate(
      locale,
      'teamMember',
      await db.teamMember.findMany({
        where: { isPublished: true },
        orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
        select: { id: true, name: true, roleTitle: true, bio: true, photoUrl: true },
      }),
    ),
  ['content:team'],
  contentCache,
);

/** Published team members. Real people only, added by staff in the admin. */
export async function listTeam(): Promise<TeamMemberData[]> {
  return team(await currentLocale());
}

// ───────────────────────── Content blocks ─────────────────────────

const contentBlock = unstable_cache(
  async (key: string, locale: string): Promise<Prisma.JsonValue | null> => {
    const rows = await db.contentBlock.findMany({
      where: { key, locale: { in: locale === 'en' ? ['en'] : [locale, 'en'] } },
      select: { locale: true, value: true },
    });
    const match = rows.find((r) => r.locale === locale) ?? rows.find((r) => r.locale === 'en');
    return match ? match.value : null;
  },
  ['content:block'],
  contentCache,
);

/**
 * An editable page section in the visitor's language, falling back to English, or null when staff have not
 * written it. The value is whatever JSON the admin saved: validate its shape (zod) before using it.
 */
export function getContentBlock(key: string, locale: string): Promise<Prisma.JsonValue | null> {
  return contentBlock(key, locale);
}

// ───────────────────────── Sitemap ─────────────────────────

const publishedSlugs = unstable_cache(
  async (): Promise<PublishedSlugs> => {
    const select = { slug: true, updatedAt: true } as const;
    const [packages, destinationRows, guideRows] = await db.$transaction([
      db.tourPackage.findMany({ where: { status: PUBLISHED }, orderBy: { slug: 'asc' }, select }),
      db.destination.findMany({ where: { status: PUBLISHED }, orderBy: { slug: 'asc' }, select }),
      db.travelGuide.findMany({ where: { status: PUBLISHED }, orderBy: { slug: 'asc' }, select }),
    ]);
    const entry = (r: { slug: string; updatedAt: Date }): SlugEntry => ({ slug: r.slug, updatedAt: iso(r.updatedAt) });
    return {
      packages: packages.map(entry),
      destinations: destinationRows.map(entry),
      guides: guideRows.map(entry),
    };
  },
  ['catalog:published-slugs'],
  { tags: [CATALOG_TAG, CONTENT_TAG], revalidate: REVALIDATE_SECONDS },
);

const SLUG_SHAPE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/**
 * Whether a slug from a URL belongs to something published. Answered from the one cached slug list, so a
 * made-up address never adds an entry of its own to the data cache.
 */
async function isPublishedSlug(kind: keyof PublishedSlugs, slug: string): Promise<boolean> {
  if (slug.length > 120 || !SLUG_SHAPE.test(slug)) return false;
  const published = await publishedSlugs();
  return published[kind].some((entry) => entry.slug === slug);
}

/** Slugs of everything published, for the sitemap and generateStaticParams. */
export function getAllPublishedSlugs(): Promise<PublishedSlugs> {
  return publishedSlugs();
}
