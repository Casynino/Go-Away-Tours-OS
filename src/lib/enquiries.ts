import 'server-only';
import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import { after } from 'next/server';
import { hasLocale } from 'next-intl';
import { getTranslations } from 'next-intl/server';
import { z } from 'zod';
import { AccommodationTier, Currency, TravelStyle, type BookingKind, type BookingStatus, type ServiceLine } from '@prisma/client';
import type { FormState } from '@/components/ui/form';
import { redirect } from '@/i18n/navigation';
import { routing, type AppLocale } from '@/i18n/routing';
import { getCurrentUser } from './auth';
import { db } from './db';
import { notifyNewEnquiry, type NewEnquiry } from './notify';
import { clientIp, rateLimit } from './rate-limit';
import { REFERENCE_PREFIXES, withUniqueReference } from './references';
import { translate } from './translate';
import { PERSON_NAME } from './validation';

// The three public forms that create leads: the contact form, the custom trip planner and the booking or
// quotation request. Each one is validated here, on the server, and saved as NEW: staff move it forward by hand.
// Nothing in this file ever confirms a booking or touches the number of free seats on a departure.
//
// A server action only needs:   return runEnquiryAction('contact', formData);
// The create* functions take their context as an argument so they can be exercised without a request.

export type FormKind = 'contact' | 'planner' | 'quote';

/** Where each form lives, without language prefix. */
export const FORM_PATHS: Record<FormKind, string> = {
  contact: '/contact',
  planner: '/plan-your-trip',
  quote: '/request-quote',
};

export type FieldErrorCode =
  | 'required'
  | 'tooLong'
  | 'email'
  | 'phone'
  | 'date'
  | 'datePast'
  | 'dateFar'
  | 'dateOrder'
  | 'datesOrFlexible'
  | 'adults'
  | 'children'
  | 'budget'
  | 'budgetOrder'
  | 'choice'
  | 'name'
  | 'messageShort'
  | 'packageUnavailable'
  | 'departureUnavailable';

export type FailureCode = 'invalid' | 'blocked' | 'rateLimited' | 'packageUnavailable' | 'departureUnavailable' | 'error';

export type EnquiryResult =
  | { ok: true; reference: string; notify: NewEnquiry }
  | { ok: false; code: FailureCode; errors?: Record<string, FieldErrorCode> };

export type EnquiryContext = {
  /** Caller address, used only inside rate-limit keys (hashed). */
  ip: string;
  locale: string;
  /** A signed-in customer, or null. Staff accounts are never attached to a request. */
  userId: string | null;
  /** Clock override for tests. */
  now?: Date;
};

// ---------------------------------------------------------------------------------------------------------
// Limits
// ---------------------------------------------------------------------------------------------------------

const LIMITS = {
  /** Every attempt from one address, valid or not, across the three forms. */
  attempts: { count: 30, seconds: 600 },
  /** Requests that pass validation, per address, per form. */
  ip: { count: 5, seconds: 600 },
  /** Requests that pass validation, per email address, per form. */
  email: { count: 3, seconds: 3600 },
} as const;

const MIN_FILL_MS = 2500;
const MAX_TOKEN_AGE_MS = 24 * 60 * 60 * 1000;
const MAX_YEARS_AHEAD = 3;
const DAY_MS = 24 * 60 * 60 * 1000;

export const HONEYPOT_FIELD = 'company_site';
export const TOKEN_FIELD = 'form_token';

/** Things a visitor can say they are interested in. The English label is what staff read. */
export const INTERESTS = {
  wildlife: 'Big game safari',
  migration: 'The Great Migration',
  kilimanjaro: 'Climbing Kilimanjaro',
  beach: 'Zanzibar and the coast',
  culture: 'Culture and local life',
  walking: 'Walking and hiking',
  photography: 'Photography',
  balloon: 'Hot air balloon flight',
  family: 'Travelling with children',
  honeymoon: 'Honeymoon',
} as const;
export type InterestKey = keyof typeof INTERESTS;

// ---------------------------------------------------------------------------------------------------------
// Form token: proves the form was served by us and was not submitted the instant it loaded.
// ---------------------------------------------------------------------------------------------------------

function tokenSecret(): string {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) throw new Error('SESSION_SECRET is missing or too short');
  return secret;
}

function sign(kind: FormKind, issuedAt: string): string {
  return createHmac('sha256', tokenSecret()).update(`enquiry-form:${kind}:${issuedAt}`).digest('base64url');
}

/** Rendered into the form as a hidden field by the page. `issuedAt` is only overridden by tests. */
export function issueFormToken(kind: FormKind, issuedAt: number = Date.now()): string {
  const stamp = Math.floor(issuedAt).toString(36);
  return `${stamp}.${sign(kind, stamp)}`;
}

function tokenIsAcceptable(kind: FormKind, token: string, now: number): boolean {
  const [stamp, signature, ...rest] = token.split('.');
  if (!stamp || !signature || rest.length > 0 || !/^[0-9a-z]{6,12}$/.test(stamp)) return false;
  const expected = Buffer.from(sign(kind, stamp));
  const given = Buffer.from(signature);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return false;
  const age = now - parseInt(stamp, 36);
  return age >= MIN_FILL_MS && age <= MAX_TOKEN_AGE_MS;
}

function hashed(value: string): string {
  return createHash('sha256').update(value).digest('hex').slice(0, 32);
}

// ---------------------------------------------------------------------------------------------------------
// Reading and validating fields
// ---------------------------------------------------------------------------------------------------------

/** One text field. Files and missing fields read as ''. Capped so nothing huge reaches the validator. */
function text(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === 'string' ? value.slice(0, 6000) : '';
}

function list(formData: FormData, name: string, max: number): string[] {
  const values = formData.getAll(name).filter((value): value is string => typeof value === 'string' && value.trim() !== '');
  return [...new Set(values.map((value) => value.trim().slice(0, 120)))].slice(0, max);
}

function checked(formData: FormData, name: string): boolean {
  const value = text(formData, name);
  return value === 'on' || value === '1' || value === 'true';
}

const PHONE = /^\+?[0-9\s().\-/]{6,32}$/;

const requiredText = (max: number) => z.string().trim().min(1, 'required').max(max, 'tooLong');
const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, 'tooLong')
    .transform((value) => (value === '' ? null : value));

const emailField = z.string().trim().toLowerCase().min(1, 'required').max(200, 'tooLong').pipe(z.email('email'));

const phoneField = z
  .string()
  .trim()
  .max(32, 'tooLong')
  .refine((value) => {
    if (value === '') return true;
    const digits = value.replace(/\D/g, '').length;
    return PHONE.test(value) && digits >= 6 && digits <= 15;
  }, 'phone')
  .transform((value) => (value === '' ? null : value));

/** "2027-02-14" to a UTC midnight date, or null when it is not a real calendar day. */
function parseDay(value: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null;
  return date;
}

const dayField = z
  .string()
  .trim()
  .refine((value) => value === '' || parseDay(value) !== null, 'date');

const countField = (min: number, max: number, code: FieldErrorCode) =>
  z
    .string()
    .trim()
    .regex(/^\d{1,3}$/, code)
    .transform(Number)
    .refine((value) => value >= min && value <= max, code);

const adultsField = countField(1, 50, 'adults');
const childrenField = z
  .string()
  .trim()
  .transform((value) => (value === '' ? '0' : value))
  .pipe(countField(0, 30, 'children'));

const moneyField = z
  .string()
  .trim()
  .refine((value) => value === '' || /^\d{1,9}([.,]\d{1,2})?$/.test(value), 'budget')
  .transform((value) => (value === '' ? null : Number(value.replace(',', '.'))));

function enumField<T extends string>(values: Record<string, T>) {
  const allowed = new Set<string>(Object.values(values));
  return z
    .string()
    .trim()
    .refine((value) => value === '' || allowed.has(value), 'choice')
    .transform((value) => (value === '' ? null : (value as T)));
}

const person = {
  fullName: requiredText(120).regex(PERSON_NAME, 'name'),
  email: emailField,
  phone: phoneField,
  country: optionalText(80),
};

const contactSchema = z.object({
  ...person,
  subject: optionalText(160),
  message: z.string().trim().min(1, 'required').min(10, 'messageShort').max(4000, 'tooLong'),
});

const plannerSchema = z.object({
  ...person,
  destinations: z.array(z.string().regex(/^[a-z0-9-]{1,80}$/, 'choice')).max(12, 'choice'),
  otherPlaces: optionalText(200),
  interests: z.array(z.string().refine((value) => value in INTERESTS, 'choice')).max(10, 'choice'),
  travelStart: dayField,
  travelEnd: dayField,
  travelWindow: optionalText(120),
  adults: adultsField,
  children: childrenField,
  accommodationTier: enumField(AccommodationTier),
  budgetMin: moneyField,
  budgetMax: moneyField,
  budgetCurrency: enumField(Currency),
  specialRequirements: optionalText(2000),
  comments: optionalText(3000),
});

const quoteSchema = z.object({
  ...person,
  intent: z.enum(['book', 'price'], 'choice'),
  tour: z.string().trim().max(120, 'choice').regex(/^[a-z0-9-]*$/, 'choice'),
  availabilityId: z.string().trim().max(40, 'choice').regex(/^[a-z0-9]*$/i, 'choice'),
  adults: adultsField,
  children: childrenField,
  travelStart: dayField,
  travelEnd: dayField,
  travelStyle: enumField(TravelStyle),
  accommodationTier: enumField(AccommodationTier),
  requirements: optionalText(3000),
});

function fieldErrors(error: z.ZodError): Record<string, FieldErrorCode> {
  const errors: Record<string, FieldErrorCode> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? 'form');
    if (!errors[key]) errors[key] = issue.message as FieldErrorCode;
  }
  return errors;
}

type TravelDates = { start: Date | null; end: Date | null; errors: Record<string, FieldErrorCode> };

/**
 * Travel dates: not in the past, end on or after start, at most three years ahead.
 * "Today" allows one day of slack, because the visitor's calendar day can be behind the server's.
 */
function checkDates(startText: string, endText: string, flexible: boolean, needOne: boolean, now: Date): TravelDates {
  const errors: Record<string, FieldErrorCode> = {};
  const start = startText ? parseDay(startText) : null;
  const end = endText ? parseDay(endText) : null;
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const earliest = today - DAY_MS;
  const latest = Date.UTC(now.getUTCFullYear() + MAX_YEARS_AHEAD, now.getUTCMonth(), now.getUTCDate());

  for (const [name, date] of [
    ['travelStart', start],
    ['travelEnd', end],
  ] as const) {
    if (!date) continue;
    if (date.getTime() < earliest) errors[name] = 'datePast';
    else if (date.getTime() > latest) errors[name] = 'dateFar';
  }
  if (end && !start && !errors.travelStart) errors.travelStart = 'required';
  if (start && end && end.getTime() < start.getTime() && !errors.travelEnd) errors.travelEnd = 'dateOrder';
  if (needOne && !start && !flexible && !errors.travelStart) errors.travelStart = 'datesOrFlexible';

  return { start, end, errors };
}

// ---------------------------------------------------------------------------------------------------------
// Guards shared by the three forms
// ---------------------------------------------------------------------------------------------------------

/** Honeypot, form token and the broad per-address throttle. Runs before any field is looked at. */
async function passesGuards(kind: FormKind, formData: FormData, ctx: EnquiryContext): Promise<FailureCode | null> {
  if (text(formData, HONEYPOT_FIELD).trim() !== '') return 'blocked';
  if (!tokenIsAcceptable(kind, text(formData, TOKEN_FIELD), (ctx.now ?? new Date()).getTime())) return 'blocked';
  const { attempts } = LIMITS;
  if (!(await rateLimit(`enq:try:${hashed(ctx.ip)}`, attempts.count, attempts.seconds))) return 'rateLimited';
  return null;
}

/** Counted only for requests that are valid and about to be saved, so a typing mistake does not use up the allowance. */
async function withinSendLimits(kind: FormKind, email: string, ctx: EnquiryContext): Promise<boolean> {
  if (!(await rateLimit(`enq:${kind}:ip:${hashed(ctx.ip)}`, LIMITS.ip.count, LIMITS.ip.seconds))) return false;
  return rateLimit(`enq:${kind}:email:${hashed(email)}`, LIMITS.email.count, LIMITS.email.seconds);
}

/** The rate-limit keys a submission touches. Exported so tests can clean up after themselves. */
export function rateLimitKeys(kind: FormKind, ip: string, email: string): string[] {
  return [`enq:try:${hashed(ip)}`, `enq:${kind}:ip:${hashed(ip)}`, `enq:${kind}:email:${hashed(email.trim().toLowerCase())}`];
}

function travellers(adults: number, children: number): string {
  return children > 0 ? `${adults} adults, ${children} children` : `${adults} adults`;
}

function dayText(date: Date | null): string {
  return date ? date.toISOString().slice(0, 10) : '';
}

function dateSummary(start: Date | null, end: Date | null, flexible: boolean): string {
  const range = start ? (end ? `${dayText(start)} to ${dayText(end)}` : `from ${dayText(start)}`) : 'not given';
  return flexible ? `${range} (flexible)` : range;
}

/** Drops rows with nothing in them, so the staff email only lists what the visitor filled in. */
function details(rows: Array<readonly [string, string | null | undefined]>): Array<readonly [string, string]> {
  return rows.filter((row): row is readonly [string, string] => typeof row[1] === 'string' && row[1] !== '');
}

// ---------------------------------------------------------------------------------------------------------
// Contact form -> Inquiry (GENERAL)
// ---------------------------------------------------------------------------------------------------------

export async function createContactInquiry(formData: FormData, ctx: EnquiryContext): Promise<EnquiryResult> {
  const blocked = await passesGuards('contact', formData, ctx);
  if (blocked) return { ok: false, code: blocked };

  const parsed = contactSchema.safeParse({
    fullName: text(formData, 'fullName'),
    email: text(formData, 'email'),
    phone: text(formData, 'phone'),
    country: text(formData, 'country'),
    subject: text(formData, 'subject'),
    message: text(formData, 'message'),
  });
  if (!parsed.success) return { ok: false, code: 'invalid', errors: fieldErrors(parsed.error) };
  const data = parsed.data;

  if (!(await withinSendLimits('contact', data.email, ctx))) return { ok: false, code: 'rateLimited' };

  const inquiry = await withUniqueReference(REFERENCE_PREFIXES.inquiry, (reference) =>
    db.$transaction((tx) =>
      tx.inquiry.create({
        data: {
          reference,
          type: 'GENERAL',
          status: 'NEW',
          userId: ctx.userId,
          fullName: data.fullName,
          email: data.email,
          phone: data.phone,
          country: data.country,
          subject: data.subject,
          message: data.message,
          locale: ctx.locale,
        },
        select: { id: true, reference: true },
      }),
    ),
  );

  return {
    ok: true,
    reference: inquiry.reference,
    notify: {
      kind: 'contact',
      id: inquiry.id,
      reference: inquiry.reference,
      locale: ctx.locale,
      fullName: data.fullName,
      email: data.email,
      details: details([
        ['Phone', data.phone],
        ['Country', data.country],
        ['Subject', data.subject],
        ['Message', data.message],
      ]),
    },
  };
}

// ---------------------------------------------------------------------------------------------------------
// Custom trip planner -> Inquiry (CUSTOM_TRIP)
// ---------------------------------------------------------------------------------------------------------

export async function createTripPlan(formData: FormData, ctx: EnquiryContext): Promise<EnquiryResult> {
  const blocked = await passesGuards('planner', formData, ctx);
  if (blocked) return { ok: false, code: blocked };

  const flexible = checked(formData, 'datesFlexible');
  const parsed = plannerSchema.safeParse({
    fullName: text(formData, 'fullName'),
    email: text(formData, 'email'),
    phone: text(formData, 'phone'),
    country: text(formData, 'country'),
    destinations: list(formData, 'destinations', 13),
    otherPlaces: text(formData, 'otherPlaces'),
    interests: list(formData, 'interests', 11),
    travelStart: text(formData, 'travelStart'),
    travelEnd: text(formData, 'travelEnd'),
    travelWindow: text(formData, 'travelWindow'),
    adults: text(formData, 'adults'),
    children: text(formData, 'children'),
    accommodationTier: text(formData, 'accommodationTier'),
    budgetMin: text(formData, 'budgetMin'),
    budgetMax: text(formData, 'budgetMax'),
    budgetCurrency: text(formData, 'budgetCurrency'),
    specialRequirements: text(formData, 'specialRequirements'),
    comments: text(formData, 'comments'),
  });
  if (!parsed.success) return { ok: false, code: 'invalid', errors: fieldErrors(parsed.error) };
  const data = parsed.data;

  const dates = checkDates(data.travelStart, data.travelEnd, flexible, true, ctx.now ?? new Date());
  const errors: Record<string, FieldErrorCode> = { ...dates.errors };
  const hasBudget = data.budgetMin !== null || data.budgetMax !== null;
  if (data.budgetMin !== null && data.budgetMax !== null && data.budgetMin > data.budgetMax) errors.budgetMax = 'budgetOrder';
  if (hasBudget && !data.budgetCurrency) errors.budgetCurrency = 'required';

  // Destinations arrive as slugs and are stored by name, so only published places can be named.
  const places = data.destinations.length
    ? await db.destination.findMany({
        where: { slug: { in: data.destinations }, status: 'PUBLISHED' },
        select: { slug: true, name: true },
      })
    : [];
  if (places.length !== data.destinations.length) errors.destinations = 'choice';
  if (Object.keys(errors).length > 0) return { ok: false, code: 'invalid', errors };

  if (!(await withinSendLimits('planner', data.email, ctx))) return { ok: false, code: 'rateLimited' };

  const nameBySlug = new Map(places.map((place) => [place.slug, place.name]));
  const destinationNames = data.destinations.map((slug) => nameBySlug.get(slug) ?? slug);
  if (data.otherPlaces) destinationNames.push(`Other: ${data.otherPlaces}`);
  const interests = data.interests.map((key) => INTERESTS[key as InterestKey]);
  const message = [data.travelWindow ? `Preferred time of year: ${data.travelWindow}` : null, data.comments].filter(Boolean).join('\n\n') || null;

  const inquiry = await withUniqueReference(REFERENCE_PREFIXES.inquiry, (reference) =>
    db.$transaction((tx) =>
      tx.inquiry.create({
        data: {
          reference,
          type: 'CUSTOM_TRIP',
          status: 'NEW',
          userId: ctx.userId,
          fullName: data.fullName,
          email: data.email,
          phone: data.phone,
          country: data.country,
          subject: 'Custom trip plan',
          message,
          destinations: destinationNames,
          interests,
          travelStart: dates.start,
          travelEnd: dates.end,
          datesFlexible: flexible,
          adults: data.adults,
          children: data.children,
          budgetMin: data.budgetMin,
          budgetMax: data.budgetMax,
          budgetCurrency: hasBudget ? data.budgetCurrency : null,
          accommodationTier: data.accommodationTier,
          specialRequirements: data.specialRequirements,
          locale: ctx.locale,
        },
        select: { id: true, reference: true },
      }),
    ),
  );

  const budget = hasBudget
    ? `${data.budgetMin ?? '?'} to ${data.budgetMax ?? '?'} ${data.budgetCurrency ?? ''} per person (as asked on the form)`
    : null;

  return {
    ok: true,
    reference: inquiry.reference,
    notify: {
      kind: 'tripPlan',
      id: inquiry.id,
      reference: inquiry.reference,
      locale: ctx.locale,
      fullName: data.fullName,
      email: data.email,
      details: details([
        ['Phone', data.phone],
        ['Country', data.country],
        ['Destinations', destinationNames.join(', ')],
        ['Interests', interests.join(', ')],
        ['Dates', dateSummary(dates.start, dates.end, flexible)],
        ['Preferred time of year', data.travelWindow],
        ['Travellers', travellers(data.adults, data.children)],
        ['Accommodation', data.accommodationTier],
        ['Budget', budget],
        ['Special requirements', data.specialRequirements],
        ['Comments', data.comments],
      ]),
    },
  };
}

// ---------------------------------------------------------------------------------------------------------
// Booking or quotation request -> Booking (NEW_INQUIRY or QUOTATION_REQUESTED). Never CONFIRMED.
// ---------------------------------------------------------------------------------------------------------

const UNDECIDED_TITLE = 'Not decided yet';

export async function createBookingRequest(formData: FormData, ctx: EnquiryContext): Promise<EnquiryResult> {
  const blocked = await passesGuards('quote', formData, ctx);
  if (blocked) return { ok: false, code: blocked };

  const flexible = checked(formData, 'datesFlexible');
  const parsed = quoteSchema.safeParse({
    fullName: text(formData, 'fullName'),
    email: text(formData, 'email'),
    phone: text(formData, 'phone'),
    country: text(formData, 'country'),
    intent: text(formData, 'intent'),
    tour: text(formData, 'tour'),
    availabilityId: text(formData, 'availabilityId'),
    adults: text(formData, 'adults'),
    children: text(formData, 'children'),
    travelStart: text(formData, 'travelStart'),
    travelEnd: text(formData, 'travelEnd'),
    travelStyle: text(formData, 'travelStyle'),
    accommodationTier: text(formData, 'accommodationTier'),
    requirements: text(formData, 'requirements'),
  });
  if (!parsed.success) return { ok: false, code: 'invalid', errors: fieldErrors(parsed.error) };
  const data = parsed.data;
  const now = ctx.now ?? new Date();

  // The trip must exist, be published and be open for requests. One answer for all three, so a draft is not revealed.
  let pkg: { id: string; title: string } | null = null;
  if (data.tour !== '') {
    const found = await db.tourPackage.findUnique({
      where: { slug: data.tour },
      select: { id: true, title: true, status: true, isBookable: true },
    });
    if (!found || found.status !== 'PUBLISHED' || !found.isBookable) {
      return { ok: false, code: 'packageUnavailable', errors: { tour: 'packageUnavailable' } };
    }
    pkg = { id: found.id, title: found.title };
  }

  // A chosen departure must belong to that trip, be open, lie ahead and have room. Seats are NOT taken here:
  // a request is not a reservation. Staff book the seats when they confirm.
  let departure: { id: string; startDate: Date; endDate: Date } | null = null;
  if (data.availabilityId !== '') {
    const found = pkg
      ? await db.packageAvailability.findUnique({
          where: { id: data.availabilityId },
          select: { id: true, packageId: true, startDate: true, endDate: true, spotsTotal: true, spotsBooked: true, isOpen: true },
        })
      : null;
    const hasRoom = found ? found.spotsTotal === null || found.spotsTotal - found.spotsBooked >= data.adults + data.children : false;
    if (!found || !pkg || found.packageId !== pkg.id || !found.isOpen || found.startDate.getTime() <= now.getTime() || !hasRoom) {
      return { ok: false, code: 'departureUnavailable', errors: { availabilityId: 'departureUnavailable' } };
    }
    departure = { id: found.id, startDate: found.startDate, endDate: found.endDate };
  }

  // With a fixed departure the dates come from it; anything typed in the date fields is ignored.
  const dates = departure
    ? { start: departure.startDate, end: departure.endDate, errors: {} as Record<string, FieldErrorCode> }
    : checkDates(data.travelStart, data.travelEnd, flexible, true, now);
  if (Object.keys(dates.errors).length > 0) return { ok: false, code: 'invalid', errors: dates.errors };

  if (!(await withinSendLimits('quote', data.email, ctx))) return { ok: false, code: 'rateLimited' };

  const wantsPriceOnly = data.intent === 'price';
  const kind: BookingKind = wantsPriceOnly ? 'QUOTATION_REQUEST' : 'BOOKING_REQUEST';
  const status: BookingStatus = wantsPriceOnly ? 'QUOTATION_REQUESTED' : 'NEW_INQUIRY';
  const packageTitle = pkg?.title ?? UNDECIDED_TITLE;
  const datesFlexible = departure ? false : flexible;

  const booking = await withUniqueReference(REFERENCE_PREFIXES.booking, (reference) =>
    db.$transaction(async (tx) => {
      const created = await tx.booking.create({
        data: {
          reference,
          kind,
          status,
          userId: ctx.userId,
          packageId: pkg?.id ?? null,
          packageTitle,
          availabilityId: departure?.id ?? null,
          fullName: data.fullName,
          email: data.email,
          phone: data.phone,
          country: data.country,
          adults: data.adults,
          children: data.children,
          travelStart: dates.start,
          travelEnd: dates.end,
          datesFlexible,
          travelStyle: data.travelStyle,
          accommodationTier: data.accommodationTier,
          requirements: data.requirements,
          locale: ctx.locale,
        },
        select: { id: true, reference: true },
      });
      await tx.bookingStatusHistory.create({
        data: { bookingId: created.id, fromStatus: null, toStatus: status, note: 'Received from the website request form.' },
      });
      await tx.communicationLog.create({
        data: {
          bookingId: created.id,
          customerId: ctx.userId,
          channel: 'SYSTEM',
          direction: 'INBOUND',
          subject: wantsPriceOnly ? 'Quotation request received' : 'Booking request received',
          body: `${wantsPriceOnly ? 'Quotation request' : 'Booking request'} ${created.reference} for "${packageTitle}" sent from the website (language: ${ctx.locale}). Nothing is confirmed and no seats are held.`,
        },
      });
      return created;
    }),
  );

  return {
    ok: true,
    reference: booking.reference,
    notify: {
      kind: wantsPriceOnly ? 'quoteRequest' : 'bookingRequest',
      id: booking.id,
      reference: booking.reference,
      locale: ctx.locale,
      fullName: data.fullName,
      email: data.email,
      packageTitle: pkg?.title ?? null,
      details: details([
        ['Request', wantsPriceOnly ? 'Price only' : 'Wants to book'],
        ['Trip', pkg ? null : UNDECIDED_TITLE],
        ['Phone', data.phone],
        ['Country', data.country],
        ['Travellers', travellers(data.adults, data.children)],
        ['Dates', dateSummary(dates.start, dates.end, datesFlexible)],
        ['Departure', departure ? 'Scheduled departure chosen' : null],
        ['Travel style', data.travelStyle],
        ['Accommodation', data.accommodationTier],
        ['Requirements', data.requirements],
      ]),
    },
  };
}

// ---------------------------------------------------------------------------------------------------------
// What the request form needs to offer: published, bookable trips and their open departures
// ---------------------------------------------------------------------------------------------------------

export type QuoteDeparture = { id: string; startDate: string; endDate: string; spotsLeft: number | null; note: string | null };
export type QuotePackage = {
  slug: string;
  title: string;
  serviceLine: ServiceLine;
  durationDays: number;
  durationNights: number | null;
  heroImageUrl: string | null;
  heroImageAlt: string | null;
  travelStyles: TravelStyle[];
  accommodationTiers: AccommodationTier[];
  destinationNames: string[];
  departures: QuoteDeparture[];
};

/** Every trip a visitor may send a request for, in one query. Departures are open, in the future and not full. */
export async function listRequestablePackages(locale = 'en'): Promise<QuotePackage[]> {
  const found = await db.tourPackage.findMany({
    where: { status: 'PUBLISHED', isBookable: true },
    orderBy: [{ serviceLine: 'asc' }, { durationDays: 'asc' }, { title: 'asc' }],
    take: 300,
    select: {
      id: true,
      slug: true,
      title: true,
      serviceLine: true,
      durationDays: true,
      durationNights: true,
      heroImageUrl: true,
      heroImageAlt: true,
      travelStyles: true,
      accommodationTiers: true,
      destinations: {
        where: { destination: { status: 'PUBLISHED' } },
        orderBy: { sortOrder: 'asc' },
        select: { destination: { select: { name: true } } },
      },
      availability: {
        where: { isOpen: true, startDate: { gt: new Date() } },
        orderBy: { startDate: 'asc' },
        take: 12,
        select: { id: true, startDate: true, endDate: true, spotsTotal: true, spotsBooked: true, note: true },
      },
    },
  });

  const rows = await translate(locale, 'tourPackage', found);

  return rows.map((row) => ({
    slug: row.slug,
    title: row.title,
    serviceLine: row.serviceLine,
    durationDays: row.durationDays,
    durationNights: row.durationNights,
    heroImageUrl: row.heroImageUrl,
    heroImageAlt: row.heroImageAlt,
    travelStyles: row.travelStyles,
    accommodationTiers: row.accommodationTiers,
    destinationNames: row.destinations.map((link) => link.destination.name),
    departures: row.availability
      .map((slot) => ({
        id: slot.id,
        startDate: slot.startDate.toISOString(),
        endDate: slot.endDate.toISOString(),
        spotsLeft: slot.spotsTotal === null ? null : slot.spotsTotal - slot.spotsBooked,
        note: slot.note,
      }))
      .filter((slot) => slot.spotsLeft === null || slot.spotsLeft > 0),
  }));
}

/** True for a reference shaped like the ones this site issues (same alphabet as src/lib/references.ts). */
export function looksLikeReference(value: string): boolean {
  return /^GA-(B|Q)-[2-9A-HJKMNP-TV-Z]{6}$/.test(value);
}

function signSent(kind: FormKind, reference: string): string {
  return createHmac('sha256', tokenSecret()).update(`enquiry-sent:${kind}:${reference}`).digest('base64url');
}

/**
 * True only for the `?sent=…&sig=…` pair this site put in its own redirect after saving a request from the
 * `kind` form. A made-up reference in a link has no valid signature, so no receipt is shown for it.
 */
export function verifySent(kind: FormKind, reference: unknown, sig: unknown): reference is string {
  if (typeof reference !== 'string' || typeof sig !== 'string' || !looksLikeReference(reference)) return false;
  let expected: Buffer;
  try {
    expected = Buffer.from(signSent(kind, reference));
  } catch {
    return false;
  }
  const given = Buffer.from(sig);
  return expected.length === given.length && timingSafeEqual(expected, given);
}

const FAILURE_CODES: readonly FailureCode[] = ['invalid', 'blocked', 'rateLimited', 'packageUnavailable', 'departureUnavailable', 'error'];

export function asFailureCode(value: string | undefined): FailureCode | null {
  return FAILURE_CODES.find((code) => code === value) ?? null;
}

// ---------------------------------------------------------------------------------------------------------
// Entry points for the server actions
// ---------------------------------------------------------------------------------------------------------

const HANDLERS: Record<FormKind, (formData: FormData, ctx: EnquiryContext) => Promise<EnquiryResult>> = {
  contact: createContactInquiry,
  planner: createTripPlan,
  quote: createBookingRequest,
};

function siteLocale(value: string): AppLocale {
  return hasLocale(routing.locales, value) ? value : routing.defaultLocale;
}

async function resolveContext(formData: FormData): Promise<EnquiryContext> {
  const locale = siteLocale(text(formData, 'locale'));
  const [ip, user] = await Promise.all([clientIp(), getCurrentUser().catch(() => null)]);
  return { ip, locale, userId: user?.role === 'CUSTOMER' ? user.id : null };
}

async function submit(kind: FormKind, formData: FormData): Promise<{ ctx: EnquiryContext; result: EnquiryResult }> {
  const ctx = await resolveContext(formData);
  let result: EnquiryResult;
  try {
    result = await HANDLERS[kind](formData, ctx);
  } catch (error) {
    // The visitor gets a plain apology; the cause stays in the server log.
    console.error(`Enquiry form "${kind}" failed:`, error instanceof Error ? error.message : 'unknown error');
    result = { ok: false, code: 'error' };
  }
  if (result.ok) {
    const enquiry = result.notify;
    // Emails and the staff notification run after the answer has been sent, and can never undo the request.
    try {
      after(() => notifyNewEnquiry(enquiry));
    } catch {
      await notifyNewEnquiry(enquiry);
    }
  }
  return { ctx, result };
}

/** For `useFormAction`: returns what the form shows. On success `values.reference` holds the reference. */
export async function runEnquiryAction(kind: FormKind, formData: FormData): Promise<FormState> {
  const { ctx, result } = await submit(kind, formData);
  const t = await getTranslations({ locale: siteLocale(ctx.locale), namespace: 'forms' });
  if (result.ok) return { ok: true, message: t('status.sent'), values: { reference: result.reference } };

  const errors: Record<string, string> = {};
  for (const [field, code] of Object.entries(result.errors ?? {})) errors[field] = t(`errors.${code}`);
  return { ok: false, message: t(`status.${result.code}`), errors };
}

/**
 * For a plain form post (no JavaScript, or sent before the page finished loading): saves the request and
 * sends the browser back to the form's page, which shows the confirmation or the reason it was not sent.
 */
export async function runEnquiryRedirect(kind: FormKind, formData: FormData): Promise<never> {
  const { ctx, result } = await submit(kind, formData);
  const query: Record<string, string> = result.ok
    ? { sent: result.reference, sig: signSent(kind, result.reference) }
    : { failed: result.code };
  return redirect({ href: { pathname: FORM_PATHS[kind], query }, locale: siteLocale(ctx.locale) });
}
