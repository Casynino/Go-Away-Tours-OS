// Small geography helpers for the destination pages: distance between two places and a readable coordinate.
// Usage: nearestPlaces(current, all, 3) · formatCoordinates(-2.33, 34.83, 'en') → "2.33°S, 34.83°E"

type Located = { slug: string; latitude: number | null; longitude: number | null };

const EARTH_RADIUS_KM = 6371;
const toRad = (deg: number) => (deg * Math.PI) / 180;

/** Great-circle distance in kilometres. */
export function distanceKm(a: { latitude: number; longitude: number }, b: { latitude: number; longitude: number }): number {
  const dLat = toRad(b.latitude - a.latitude);
  const dLon = toRad(b.longitude - a.longitude);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.latitude)) * Math.cos(toRad(b.latitude)) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(h)));
}

function hasPosition<T extends Located>(place: T): place is T & { latitude: number; longitude: number } {
  return typeof place.latitude === 'number' && typeof place.longitude === 'number';
}

/**
 * The other places closest to `current`, nearest first, each with its straight-line distance rounded to 10 km.
 * When the current place has no coordinates the first few others are returned with no distance.
 */
export function nearestPlaces<T extends Located>(current: Located, all: T[], limit = 3): Array<{ place: T; km: number | null }> {
  const others = all.filter((place) => place.slug !== current.slug);
  if (!hasPosition(current)) return others.slice(0, limit).map((place) => ({ place, km: null }));

  return others
    .map((place) => ({ place, exact: hasPosition(place) ? distanceKm(current, place) : Number.POSITIVE_INFINITY }))
    .sort((a, b) => a.exact - b.exact)
    .slice(0, limit)
    .map(({ place, exact }) => ({ place, km: Number.isFinite(exact) ? Math.max(10, Math.round(exact / 10) * 10) : null }));
}

/** "2.33°S, 34.83°E", with the decimal mark of the page language. */
export function formatCoordinates(latitude: number, longitude: number, locale: string): string {
  const number = new Intl.NumberFormat(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return `${number.format(Math.abs(latitude))}°${latitude < 0 ? 'S' : 'N'}, ${number.format(Math.abs(longitude))}°${longitude < 0 ? 'W' : 'E'}`;
}

/**
 * Splits the opening sentence off a description so it can be set as a lead line.
 * Returns no lead when the first sentence is too short or too long to work as one.
 */
export function splitLead(description: string | null): { lead: string | null; paragraphs: string[] } {
  const paragraphs = (description ?? '')
    .split(/\n\s*\n/)
    .map((part) => part.trim())
    .filter(Boolean);
  const first = paragraphs[0];
  if (!first) return { lead: null, paragraphs: [] };

  const end = first.slice(50).search(/[.!?](?=\s+[A-Z])/);
  if (end === -1) return { lead: null, paragraphs };
  const cut = 50 + end + 1;
  if (cut > 240) return { lead: null, paragraphs };

  const rest = first.slice(cut).trim();
  return { lead: first.slice(0, cut), paragraphs: rest ? [rest, ...paragraphs.slice(1)] : paragraphs.slice(1) };
}
