// Turns Kilimanjaro packages into the data the route explorer draws: an altitude profile read from the
// altitudes staff wrote in each itinerary day ("Barranco Camp (3,960 m)"). Nothing here is invented:
// a package whose days carry no altitudes simply has no profile and the explorer falls back to its day list.
// Usage: const climbs = buildClimbs(packageDetails, categories)

import type { Difficulty } from '@prisma/client';
import type { CategoryData, PackageDetail } from '@/lib/catalog';

export type ClimbPoint = {
  name: string;
  alt: number;
  /** Day this point belongs to (1-based). */
  day: number;
  /** Position along the trip in days: 0 is the start, `days` the end. */
  x: number;
  /** True when this is where the day ends. */
  end: boolean;
};

export type ClimbDay = {
  day: number;
  title: string;
  description: string | null;
  walk: string | null;
  from: { name: string; alt: number } | null;
  to: { name: string; alt: number } | null;
  /** Highest point reached during the day. */
  high: { name: string; alt: number } | null;
};

export type Climb = {
  slug: string;
  title: string;
  route: string;
  days: number;
  difficulty: Difficulty | null;
  summary: string | null;
  /** The route's character, from its category description. */
  character: string | null;
  points: ClimbPoint[];
  dayList: ClimbDay[];
  highestNight: number | null;
  summit: { name: string; alt: number; day: number } | null;
};

const WITH_ALTITUDE = /^(.+?)\s*\(\s*(\d{1,2}[,.\s]?\d{3}|\d{3,4})\s*m\s*\)\s*$/;
const ANY_ALTITUDE = /(\d{1,2}[,.\s]?\d{3})\s*m\b/;

function toMetres(text: string): number {
  return Number(text.replace(/[^\d]/g, ''));
}

function parsePlace(text: string): { name: string; alt: number } | null {
  const match = WITH_ALTITUDE.exec(text.trim());
  if (!match) return null;
  const alt = toMetres(match[2]);
  return alt > 0 && alt < 9000 ? { name: match[1].trim(), alt } : null;
}

/** "Barranco Camp, 3,960 m (tents)" gives { name: "Barranco Camp", alt: 3960 }. */
function parseStay(text: string | null): { name: string; alt: number } | null {
  if (!text) return null;
  const match = ANY_ALTITUDE.exec(text);
  if (!match) return null;
  const alt = toMetres(match[1]);
  const name = text.slice(0, match.index).replace(/[,(\s]+$/, '').trim();
  return name && alt > 0 && alt < 9000 ? { name, alt } : null;
}

function buildClimb(pkg: PackageDetail, categories: CategoryData[]): Climb {
  const route = pkg.routeName?.trim() || pkg.categoryName?.trim() || pkg.title;
  const points: ClimbPoint[] = [];
  const dayList: ClimbDay[] = [];
  const nights: number[] = [];
  const lastDay = pkg.itinerary.length;

  pkg.itinerary.forEach((day, index) => {
    const dayNumber = index + 1;
    const places = day.locations.map(parsePlace).filter((place): place is { name: string; alt: number } => place !== null);
    const stay = parseStay(day.accommodation);
    // An acclimatisation day can list the high point last; the night's camp is the truth for where it ends.
    if (stay && places.length > 0 && places[places.length - 1].alt !== stay.alt) places.push(stay);

    const previous = points[points.length - 1];
    const fresh = previous && places.length > 0 && places[0].alt === previous.alt ? places.slice(1) : places;
    const opensTrip = points.length === 0 && fresh.length > 1;

    fresh.forEach((place, k) => {
      const x = opensTrip ? index + k / (fresh.length - 1) : index + (k + 1) / fresh.length;
      points.push({ ...place, day: dayNumber, x, end: k === fresh.length - 1 });
    });

    const from = places[0] ?? (previous ? { name: previous.name, alt: previous.alt } : null);
    const to = places.length > 0 ? places[places.length - 1] : null;
    const high = places.reduce<{ name: string; alt: number } | null>((best, place) => (!best || place.alt > best.alt ? place : best), null);
    if (dayNumber < lastDay) {
      const night = stay?.alt ?? to?.alt;
      if (night) nights.push(night);
    }
    dayList.push({ day: dayNumber, title: day.title, description: day.description, walk: day.travelTime, from, to, high });
  });

  const top = points.reduce<ClimbPoint | null>((best, point) => (!best || point.alt > best.alt ? point : best), null);
  const category =
    categories.find((item) => item.slug === pkg.categorySlug) ?? categories.find((item) => item.name.toLowerCase().startsWith(route.toLowerCase()));

  return {
    slug: pkg.slug,
    title: pkg.title,
    route,
    days: pkg.durationDays,
    difficulty: pkg.difficulty,
    summary: pkg.summary,
    character: category?.description ?? null,
    // Fewer than three altitudes is not a profile worth drawing.
    points: points.length >= 3 ? points : [],
    dayList,
    highestNight: nights.length > 0 ? Math.max(...nights) : null,
    summit: top ? { name: top.name, alt: top.alt, day: top.day } : null,
  };
}

/** Climbs grouped for the explorer: routes in the order they first appear, shortest version first within a route. */
export function buildClimbs(packages: PackageDetail[], categories: CategoryData[]): Climb[] {
  const order: string[] = [];
  const climbs = packages.map((pkg) => buildClimb(pkg, categories));
  for (const climb of climbs) if (!order.includes(climb.route)) order.push(climb.route);
  return climbs.sort((a, b) => order.indexOf(a.route) - order.indexOf(b.route) || a.days - b.days);
}
