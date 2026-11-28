// Reads and writes the /tours filter query string. Everything from the URL is untrusted, so each value is
// checked against its enum (or a slug pattern) before it reaches the catalog.
import type { Difficulty, ServiceLine, TravelStyle } from '@prisma/client';
import { DIFFICULTY_KEYS, SERVICE_LINE_KEYS, TRAVEL_STYLE_KEYS } from '@/lib/format';

export type RawParams = Record<string, string | string[] | undefined>;

export type TourQuery = {
  type?: ServiceLine;
  category?: string;
  destination?: string;
  difficulty?: Difficulty;
  style?: TravelStyle;
  q?: string;
  page: number;
};

export const SERVICE_LINES = Object.keys(SERVICE_LINE_KEYS) as ServiceLine[];
export const DIFFICULTIES = Object.keys(DIFFICULTY_KEYS) as Difficulty[];
export const TRAVEL_STYLES = Object.keys(TRAVEL_STYLE_KEYS) as TravelStyle[];

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function one(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value)?.trim() ?? '';
}

function asEnum<T extends string>(value: string, allowed: readonly T[]): T | undefined {
  const upper = value.toUpperCase().replace(/-/g, '_');
  return allowed.find((item) => item === upper);
}

function asSlug(value: string): string | undefined {
  const lower = value.toLowerCase();
  return lower.length <= 80 && SLUG.test(lower) ? lower : undefined;
}

export function parseTourQuery(sp: RawParams): TourQuery {
  const page = Number.parseInt(one(sp.page), 10);
  const q = one(sp.q).replace(/\s+/g, ' ').slice(0, 80);
  return {
    type: asEnum(one(sp.type), SERVICE_LINES),
    category: asSlug(one(sp.category)),
    destination: asSlug(one(sp.destination)),
    difficulty: asEnum(one(sp.difficulty), DIFFICULTIES),
    style: asEnum(one(sp.style), TRAVEL_STYLES),
    q: q || undefined,
    page: Number.isFinite(page) && page > 1 && page < 1000 ? page : 1,
  };
}

/** Query-string values in a fixed order, with nothing empty, so the same filters always give the same URL. */
export function tourParams(query: Partial<TourQuery>): Record<string, string> {
  const out: Record<string, string> = {};
  if (query.type) out.type = query.type.toLowerCase();
  if (query.category) out.category = query.category;
  if (query.destination) out.destination = query.destination;
  if (query.difficulty) out.difficulty = query.difficulty.toLowerCase();
  if (query.style) out.style = query.style.toLowerCase();
  if (query.q) out.q = query.q;
  if (query.page && query.page > 1) out.page = String(query.page);
  return out;
}

/** Path with its query string and no language prefix: "/tours?type=safari&page=2". */
export function tourPath(query: Partial<TourQuery>): string {
  const qs = new URLSearchParams(tourParams(query)).toString();
  return qs ? `/tours?${qs}` : '/tours';
}

/** For the locale-aware Link. */
export function tourHref(query: Partial<TourQuery>): { pathname: string; query: Record<string, string> } {
  return { pathname: '/tours', query: tourParams(query) };
}

/** Filters other than the trip type and the page number. */
export function countNarrowing(query: TourQuery): number {
  return [query.category, query.destination, query.difficulty, query.style, query.q].filter(Boolean).length;
}
