// Display helpers shared by server and client components. Nothing here converts money between currencies:
// an amount is always shown in the currency it was stored in.
import type { AccommodationTier, Currency, Difficulty, ServiceLine, TravelStyle } from '@prisma/client';

export const TIME_ZONE = 'Africa/Dar_es_Salaam';

const INTL_LOCALES: Record<string, string> = { en: 'en-GB', fr: 'fr-FR', de: 'de-DE', es: 'es-ES' };

function intlLocale(locale: string): string {
  return INTL_LOCALES[locale] ?? 'en-GB';
}

/**
 * Formats a stored amount in its own currency, e.g. formatPrice('1850.00', 'USD', 'en') gives "US$1,850".
 * Whole amounts drop the decimals; TZS never shows them. Returns null when the amount is not a number,
 * so callers can fall back to "Request a quote".
 */
export function formatPrice(amount: string | number, currency: Currency | string, locale: string): string | null {
  const value = typeof amount === 'number' ? amount : Number(amount);
  if (!Number.isFinite(value)) return null;
  const whole = Number.isInteger(value) || currency === 'TZS';
  try {
    return new Intl.NumberFormat(intlLocale(locale), {
      style: 'currency',
      currency,
      minimumFractionDigits: whole ? 0 : 2,
      maximumFractionDigits: whole ? 0 : 2,
    }).format(value);
  } catch {
    return null;
  }
}

/**
 * "6 days" or "6 days / 5 nights" in the visitor's language. Nights are shown only when given
 * and greater than zero (a day trip has none).
 */
export function formatDuration(days: number, nights?: number | null, locale = 'en'): string {
  const unit = (value: number, u: 'day') =>
    new Intl.NumberFormat(intlLocale(locale), { style: 'unit', unit: u, unitDisplay: 'long' }).format(value);
  const dayText = unit(days, 'day');
  if (!nights || nights < 1) return dayText;
  const words = NIGHT_WORDS[locale] ?? NIGHT_WORDS.en;
  return `${dayText} / ${nights} ${nights === 1 ? words[0] : words[1]}`;
}

// Intl has no "night" unit, so the four site languages are written out.
const NIGHT_WORDS: Record<string, readonly [string, string]> = {
  en: ['night', 'nights'],
  fr: ['nuit', 'nuits'],
  de: ['Nacht', 'Nächte'],
  es: ['noche', 'noches'],
};

type DateInput = Date | string | number;

function toDate(value: DateInput): Date | null {
  const d = value instanceof Date ? value : new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

type DateStyle = 'long' | 'medium' | 'short' | 'monthYear';

function dateOptions(style: DateStyle): Intl.DateTimeFormatOptions {
  switch (style) {
    case 'long':
      return { day: 'numeric', month: 'long', year: 'numeric' };
    case 'short':
      return { day: 'numeric', month: 'short' };
    case 'monthYear':
      return { month: 'long', year: 'numeric' };
    default:
      return { day: 'numeric', month: 'short', year: 'numeric' };
  }
}

/** A date as seen in Tanzania (East Africa Time), e.g. "14 Feb 2027". Empty string for an invalid date. */
export function formatDate(value: DateInput, locale: string, style: DateStyle = 'medium'): string {
  const d = toDate(value);
  if (!d) return '';
  return new Intl.DateTimeFormat(intlLocale(locale), { ...dateOptions(style), timeZone: TIME_ZONE }).format(d);
}

/** A travel window, e.g. "14 – 20 Feb 2027" or "28 Feb – 6 Mar 2027", in Tanzania time. */
export function formatDateRange(start: DateInput, end: DateInput, locale: string): string {
  const a = toDate(start);
  const b = toDate(end);
  if (!a || !b) return a ? formatDate(a, locale) : b ? formatDate(b, locale) : '';
  const fmt = new Intl.DateTimeFormat(intlLocale(locale), { ...dateOptions('medium'), timeZone: TIME_ZONE });
  return fmt.formatRange(a, b);
}

/** Machine-readable yyyy-mm-dd for <time dateTime> and structured data, in Tanzania time. */
export function isoDate(value: DateInput): string {
  const d = toDate(value);
  if (!d) return '';
  return new Intl.DateTimeFormat('en-CA', { timeZone: TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
}

// ── Enum labels ──
// Each map gives the message key inside the "meta" namespace (messages/<locale>/meta.json → "enums").
// Server:  const t = await getTranslations('meta');  t(SERVICE_LINE_KEYS[pkg.serviceLine])
// The *_LABELS maps are the English wording, for the admin area and for places with no translator at hand.

export const SERVICE_LINE_KEYS = {
  SAFARI: 'enums.serviceLine.SAFARI',
  KILIMANJARO: 'enums.serviceLine.KILIMANJARO',
  ZANZIBAR: 'enums.serviceLine.ZANZIBAR',
  CULTURAL_ADVENTURE: 'enums.serviceLine.CULTURAL_ADVENTURE',
  DAY_TRIP: 'enums.serviceLine.DAY_TRIP',
} as const satisfies Record<ServiceLine, string>;

export const SERVICE_LINE_LABELS: Record<ServiceLine, string> = {
  SAFARI: 'Safari',
  KILIMANJARO: 'Kilimanjaro climb',
  ZANZIBAR: 'Zanzibar',
  CULTURAL_ADVENTURE: 'Culture & adventure',
  DAY_TRIP: 'Day trip',
};

export const DIFFICULTY_KEYS = {
  EASY: 'enums.difficulty.EASY',
  MODERATE: 'enums.difficulty.MODERATE',
  CHALLENGING: 'enums.difficulty.CHALLENGING',
  STRENUOUS: 'enums.difficulty.STRENUOUS',
} as const satisfies Record<Difficulty, string>;

export const DIFFICULTY_LABELS: Record<Difficulty, string> = {
  EASY: 'Easy',
  MODERATE: 'Moderate',
  CHALLENGING: 'Challenging',
  STRENUOUS: 'Strenuous',
};

export const TRAVEL_STYLE_KEYS = {
  PRIVATE: 'enums.travelStyle.PRIVATE',
  GROUP: 'enums.travelStyle.GROUP',
} as const satisfies Record<TravelStyle, string>;

export const TRAVEL_STYLE_LABELS: Record<TravelStyle, string> = {
  PRIVATE: 'Private trip',
  GROUP: 'Group joining',
};

export const ACCOMMODATION_TIER_KEYS = {
  BUDGET: 'enums.accommodationTier.BUDGET',
  STANDARD: 'enums.accommodationTier.STANDARD',
  MID_RANGE: 'enums.accommodationTier.MID_RANGE',
  LUXURY: 'enums.accommodationTier.LUXURY',
} as const satisfies Record<AccommodationTier, string>;

export const ACCOMMODATION_TIER_LABELS: Record<AccommodationTier, string> = {
  BUDGET: 'Budget',
  STANDARD: 'Standard',
  MID_RANGE: 'Mid-range',
  LUXURY: 'Luxury',
};

/** URL slug of each service line's landing page (docs/DESIGN.md section 6). */
export const SERVICE_LINE_PATHS: Record<ServiceLine, string> = {
  SAFARI: '/safaris',
  KILIMANJARO: '/kilimanjaro',
  ZANZIBAR: '/zanzibar',
  CULTURAL_ADVENTURE: '/tours',
  DAY_TRIP: '/day-trips',
};
