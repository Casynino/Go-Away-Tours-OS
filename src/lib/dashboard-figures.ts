// Everything the staff overview counts, worked out from rows already limited to what the person may see.
// Pure functions, so they are tested without a database. Money in different currencies is never added together.
import { Prisma, type BookingStatus, type Currency, type InquiryStatus, type PaymentKind, type PaymentMethod, type ServiceLine } from '@prisma/client';
import { TIME_ZONE } from './format';
import { SEAT_HOLDING } from './request-status';

const Decimal = Prisma.Decimal;
type Amount = Prisma.Decimal;

export type BookingRow = {
  id: string;
  status: BookingStatus;
  createdAt: Date;
  confirmedAt: Date | null;
  travelStart: Date | null;
  travelEnd: Date | null;
  adults: number;
  children: number;
  agreedAmount: Amount | null;
  agreedCurrency: Currency | null;
  amountPaid: Amount;
  assignedToId: string | null;
  packageTitle: string;
  serviceLine: ServiceLine | null;
};
export type InquiryRow = { createdAt: Date; status: InquiryStatus; assignedToId: string | null };
export type PaymentRow = { kind: PaymentKind; amount: Amount; currency: Currency; method: PaymentMethod; paidOn: Date; assignedToId: string | null; serviceLine: ServiceLine | null };

export const NEW_STATUSES: BookingStatus[] = ['NEW_INQUIRY', 'QUOTATION_REQUESTED'];
export const OPEN_STATUSES: BookingStatus[] = [...NEW_STATUSES, 'QUOTATION_SENT', 'AWAITING_CONFIRMATION'];

// ── Calendar days in Tanzania, as yyyy-mm-dd ──

const dayFmt = new Intl.DateTimeFormat('en-CA', { timeZone: TIME_ZONE });
/** The Tanzanian day a moment falls on. */
export const dayOf = (moment: Date) => dayFmt.format(moment);
/** A date column (travel date, payment date) already is a calendar day. */
const dateOf = (date: Date) => date.toISOString().slice(0, 10);
export const addDays = (day: string, count: number) => new Date(Date.parse(`${day}T00:00:00Z`) + count * 86_400_000).toISOString().slice(0, 10);
/** "2026-11" moved by whole months. */
export function addMonths(month: string, count: number) {
  const [y, m] = month.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1 + count, 1)).toISOString().slice(0, 7);
}

export type Span = { from: string; to: string };
const within = (day: string, span: Span) => day >= span.from && day <= span.to;

export function spans(today: string) {
  const weekday = (new Date(`${today}T00:00:00Z`).getUTCDay() + 6) % 7; // Monday is 0
  const month = today.slice(0, 7);
  const monthTo = (key: string): Span => ({ from: `${key}-01`, to: addDays(`${addMonths(key, 1)}-01`, -1) });
  return {
    today: { from: today, to: today },
    week: { from: addDays(today, -weekday), to: addDays(today, 6 - weekday) },
    month: monthTo(month),
    lastMonth: monthTo(addMonths(month, -1)),
    year: { from: `${today.slice(0, 4)}-01-01`, to: `${today.slice(0, 4)}-12-31` },
    all: { from: '0000-01-01', to: '9999-12-31' },
  } satisfies Record<string, Span>;
}

// ── Money, kept per currency ──

export type Sums = Map<Currency, Amount>;
const addTo = (sums: Sums, currency: Currency, amount: Amount) => sums.set(currency, (sums.get(currency) ?? new Decimal(0)).plus(amount));
const signed = (p: PaymentRow) => (p.kind === 'REFUND' ? p.amount.negated() : p.amount);
export const received = (payments: PaymentRow[], span: Span) => {
  const sums: Sums = new Map();
  for (const p of payments) if (within(dateOf(p.paidOn), span)) addTo(sums, p.currency, signed(p));
  return sums;
};

const holding = (b: BookingRow) => SEAT_HOLDING.includes(b.status);
const travellers = (rows: BookingRow[]) => rows.reduce((n, b) => n + b.adults + b.children, 0);

/** What happened between two days. A booking counts as confirmed on the day it was confirmed, unless cancelled since. */
export function activity(bookings: BookingRow[], inquiries: InquiryRow[], payments: PaymentRow[], span: Span) {
  const arrived = bookings.filter((b) => within(dayOf(b.createdAt), span));
  const confirmed = bookings.filter((b) => b.confirmedAt && holding(b) && within(dayOf(b.confirmedAt), span));
  const value: Sums = new Map();
  for (const b of confirmed) if (b.agreedAmount && b.agreedCurrency) addTo(value, b.agreedCurrency, b.agreedAmount);
  return {
    bookings: arrived.length,
    inquiries: inquiries.filter((i) => within(dayOf(i.createdAt), span)).length,
    confirmed: confirmed.length,
    travellers: travellers(confirmed),
    value,
    received: received(payments, span),
    payments: payments.filter((p) => within(dateOf(p.paidOn), span)).length,
  };
}

/** How much higher or lower than before, in percent. Nothing to compare with gives null, never a made-up figure. */
export function change(now: number, before: number): number | null {
  return before > 0 ? ((now - before) / before) * 100 : null;
}

export type Owed = { key: 'started' | 'week' | 'month' | 'later' | 'undated'; label: string; amount: Amount; count: number };

/** Agreed prices on confirmed and finished trips in one currency: how much is in, and what is still owed by when. */
export function owing(bookings: BookingRow[], currency: Currency, today: string) {
  const parts: Owed[] = [
    { key: 'started', label: 'Trip started or finished', amount: new Decimal(0), count: 0 },
    { key: 'week', label: 'Starts within 7 days', amount: new Decimal(0), count: 0 },
    { key: 'month', label: 'Starts in 8 to 30 days', amount: new Decimal(0), count: 0 },
    { key: 'later', label: 'Starts after 30 days', amount: new Decimal(0), count: 0 },
    { key: 'undated', label: 'No travel date', amount: new Decimal(0), count: 0 },
  ];
  let agreed = new Decimal(0);
  let covered = new Decimal(0);
  for (const b of bookings) {
    if (!holding(b) || b.agreedCurrency !== currency || !b.agreedAmount) continue;
    agreed = agreed.plus(b.agreedAmount);
    covered = covered.plus(Decimal.min(b.amountPaid, b.agreedAmount));
    const owed = b.agreedAmount.minus(b.amountPaid);
    if (!owed.gt(0)) continue;
    const start = b.travelStart && dateOf(b.travelStart);
    const part = parts[!start ? 4 : start <= today ? 0 : start <= addDays(today, 7) ? 1 : start <= addDays(today, 30) ? 2 : 3];
    part.amount = part.amount.plus(owed);
    part.count += 1;
  }
  return { agreed, covered, owed: agreed.minus(covered), parts: parts.filter((p) => p.key !== 'undated' || p.count > 0) };
}

export const METHODS: PaymentMethod[] = ['BANK_TRANSFER', 'MOBILE_MONEY', 'CARD', 'CASH', 'OTHER'];

/** All money kept in one currency (received less refunds), split by how it was paid. */
export function byMethod(payments: PaymentRow[], currency: Currency) {
  const rows = payments.filter((p) => p.currency === currency);
  const total = rows.reduce((sum, p) => sum.plus(signed(p)), new Decimal(0));
  const parts = METHODS.map((method) => ({ method, amount: rows.filter((p) => p.method === method).reduce((sum, p) => sum.plus(signed(p)), new Decimal(0)) })).filter((p) => !p.amount.isZero());
  return { total, parts };
}

/** Currencies the business has actually used, busiest first. */
export function currenciesInUse(bookings: BookingRow[], payments: PaymentRow[]): Currency[] {
  const uses = new Map<Currency, number>();
  for (const p of payments) uses.set(p.currency, (uses.get(p.currency) ?? 0) + 1);
  for (const b of bookings) if (b.agreedCurrency && holding(b)) uses.set(b.agreedCurrency, (uses.get(b.agreedCurrency) ?? 0) + 1);
  return [...uses.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([currency]) => currency);
}

/** One number per month: bookings received, confirmed, money in and value confirmed. */
export function monthly(bookings: BookingRow[], inquiries: InquiryRow[], payments: PaymentRow[], months: string[]) {
  return months.map((key) => {
    const [y, m] = key.split('-').map(Number);
    const span = { from: `${key}-01`, to: new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10) };
    return activity(bookings, inquiries, payments, span);
  });
}

/** Requests on each of the last `count` days, ending today. */
export function daily(bookings: BookingRow[], inquiries: InquiryRow[], today: string, count: number) {
  const days = Array.from({ length: count }, (_, i) => addDays(today, i - count + 1));
  const per = (rows: Array<{ createdAt: Date }>) => {
    const tally = new Map<string, number>();
    for (const row of rows) tally.set(dayOf(row.createdAt), (tally.get(dayOf(row.createdAt)) ?? 0) + 1);
    return days.map((d) => tally.get(d) ?? 0);
  };
  return { days, bookings: per(bookings), inquiries: per(inquiries) };
}

/** Travellers on confirmed trips, by the month the trip starts. */
export function travellersAhead(bookings: BookingRow[], months: string[]) {
  return months.map((key) => travellers(bookings.filter((b) => holding(b) && b.travelStart && dateOf(b.travelStart).startsWith(key))));
}

/** People away on a trip today. */
export function onTrip(bookings: BookingRow[], today: string) {
  const rows = bookings.filter((b) => holding(b) && b.travelStart && dateOf(b.travelStart) <= today && dateOf(b.travelEnd ?? b.travelStart) >= today);
  return { trips: rows.length, travellers: travellers(rows) };
}

export function topTrips(bookings: BookingRow[], span: Span, take = 6) {
  const tally = new Map<string, number>();
  for (const b of bookings) if (within(dayOf(b.createdAt), span)) tally.set(b.packageTitle, (tally.get(b.packageTitle) ?? 0) + 1);
  return [...tally.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, take).map(([label, count]) => ({ label, count }));
}
