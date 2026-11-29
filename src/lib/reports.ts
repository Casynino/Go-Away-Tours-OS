import 'server-only';
import { Prisma, type BookingStatus, type Currency } from '@prisma/client';
import { db } from './db';
import { TIME_ZONE } from './format';

// Numbers for the dashboard. Money in different currencies is never added together.

export type Month = { key: string; label: string };

const monthKey = new Intl.DateTimeFormat('en-CA', { timeZone: TIME_ZONE, year: 'numeric', month: '2-digit' });
const monthLabel = new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', month: 'short', year: '2-digit' });
export const keyOf = (date: Date) => monthKey.format(date).slice(0, 7);

/** The last `count` months in Tanzania time, oldest first, ending with the current one. */
export function lastMonths(count: number, now = new Date()): Month[] {
  const [year, month] = keyOf(now).split('-').map(Number);
  return Array.from({ length: count }, (_, i) => {
    const date = new Date(Date.UTC(year, month - 1 - (count - 1 - i), 1));
    return { key: date.toISOString().slice(0, 7), label: monthLabel.format(date) };
  });
}

/** Midnight in Tanzania (UTC+3, no daylight saving) at the start of a "yyyy-mm" month. */
export const monthStart = (key: string) => new Date(`${key}-01T00:00:00+03:00`);

export async function requestsByMonth(months: Month[], assignedToId?: string) {
  const where = { createdAt: { gte: monthStart(months[0].key) }, ...(assignedToId ? { assignedToId } : {}) };
  const [bookings, inquiries] = await Promise.all([
    db.booking.findMany({ where, select: { createdAt: true } }),
    db.inquiry.findMany({ where, select: { createdAt: true } }),
  ]);
  const count = (rows: Array<{ createdAt: Date }>) => months.map((m) => rows.filter((r) => keyOf(r.createdAt) === m.key).length);
  return { bookings: count(bookings), inquiries: count(inquiries) };
}

export type CurrencyMoney = { currency: Currency; total: Prisma.Decimal; byMonth: number[] };

/** Money received less refunds in the period, per currency, by the date it was paid. */
export async function moneyByMonth(months: Month[]): Promise<CurrencyMoney[]> {
  // paidOn is a calendar date, so it is compared as one.
  const rows = await db.payment.findMany({
    where: { voidedAt: null, paidOn: { gte: new Date(`${months[0].key}-01T00:00:00Z`) } },
    select: { kind: true, amount: true, currency: true, paidOn: true },
  });
  const result = new Map<Currency, { total: Prisma.Decimal; months: Prisma.Decimal[] }>();
  for (const row of rows) {
    const entry = result.get(row.currency) ?? { total: new Prisma.Decimal(0), months: months.map(() => new Prisma.Decimal(0)) };
    const signed = row.kind === 'REFUND' ? row.amount.negated() : row.amount;
    entry.total = entry.total.plus(signed);
    const index = months.findIndex((m) => m.key === row.paidOn.toISOString().slice(0, 7));
    if (index >= 0) entry.months[index] = entry.months[index].plus(signed);
    result.set(row.currency, entry);
  }
  return [...result.entries()].map(([currency, e]) => ({ currency, total: e.total, byMonth: e.months.map((v) => v.toNumber()) })).sort((a, b) => a.currency.localeCompare(b.currency));
}

const OWING: BookingStatus[] = ['CONFIRMED', 'DEPOSIT_PAID', 'COMPLETED'];

/** Confirmed or finished bookings that still owe money. */
export async function outstandingBookings() {
  const rows = await db.booking.findMany({
    where: { status: { in: OWING }, agreedAmount: { not: null } },
    orderBy: { travelStart: 'asc' },
    select: { id: true, reference: true, fullName: true, packageTitle: true, travelStart: true, status: true, agreedAmount: true, agreedCurrency: true, amountPaid: true },
  });
  const owing = rows.flatMap((b) => {
    const owed = b.agreedAmount!.minus(b.amountPaid);
    return owed.gt(0) ? [{ ...b, owed }] : [];
  });
  const totals = new Map<Currency, Prisma.Decimal>();
  for (const b of owing) totals.set(b.agreedCurrency!, (totals.get(b.agreedCurrency!) ?? new Prisma.Decimal(0)).plus(b.owed));
  return { owing, totals: [...totals.entries()] };
}

export async function bookingBreakdown(since: Date) {
  const where = { createdAt: { gte: since } };
  const [statuses, trips] = await Promise.all([
    db.booking.groupBy({ by: ['status'], where, _count: { _all: true } }),
    db.booking.groupBy({ by: ['packageTitle'], where, _count: { _all: true }, orderBy: { _count: { packageTitle: 'desc' } }, take: 8 }),
  ]);
  return {
    statuses: statuses.map((s) => ({ status: s.status, count: s._count._all })),
    trips: trips.map((t) => ({ label: t.packageTitle, count: t._count._all })),
  };
}

/** One spreadsheet cell: quoted, and never read as a formula. */
export function csvCell(value: string) {
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return `"${safe.replace(/"/g, '""')}"`;
}
