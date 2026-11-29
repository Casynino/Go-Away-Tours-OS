import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { Prisma } from '@prisma/client';
import { activity, byMethod, change, currenciesInUse, onTrip, owing, spans, type BookingRow, type PaymentRow } from '../src/lib/dashboard-figures';

const d = (value: string) => new Date(value);
const money = (value: number) => new Prisma.Decimal(value);
const booking = (over: Partial<BookingRow>): BookingRow => ({
  id: 'b', status: 'CONFIRMED', createdAt: d('2026-11-10T09:00:00Z'), confirmedAt: d('2026-11-12T09:00:00Z'), travelStart: d('2026-12-20'), travelEnd: d('2026-12-25'),
  adults: 2, children: 1, agreedAmount: money(1000), agreedCurrency: 'USD', amountPaid: money(400), assignedToId: null, packageTitle: 'Safari', serviceLine: 'SAFARI', ...over,
});
const payment = (over: Partial<PaymentRow>): PaymentRow => ({ kind: 'PAYMENT', amount: money(400), currency: 'USD', method: 'CASH', paidOn: d('2026-11-12'), assignedToId: null, serviceLine: 'SAFARI', ...over });

describe('overview figures', () => {
  it('takes weeks from Monday and finds last month across a new year', () => {
    const s = spans('2027-01-03'); // a Sunday
    assert.deepEqual(s.week, { from: '2026-12-28', to: '2027-01-03' });
    assert.deepEqual(s.lastMonth, { from: '2026-12-01', to: '2026-12-31' });
  });

  it('counts by the day in Moshi, takes refunds off and keeps currencies apart', () => {
    const rows = [booking({ createdAt: d('2026-11-28T22:00:00Z') })]; // already the 29th in Moshi
    const paid = [payment({ paidOn: d('2026-11-29') }), payment({ kind: 'REFUND', amount: money(100), paidOn: d('2026-11-29') }), payment({ currency: 'EUR', amount: money(50), paidOn: d('2026-11-29') })];
    const day = activity(rows, [], paid, spans('2026-11-29').today);
    assert.equal(day.bookings, 1);
    assert.equal(day.received.get('USD')!.toNumber(), 300);
    assert.equal(day.received.get('EUR')!.toNumber(), 50);
  });

  it('does not count a cancelled booking as confirmed', () => {
    const month = activity([booking({}), booking({ status: 'CANCELLED' })], [], [], spans('2026-11-29').month);
    assert.equal(month.confirmed, 1);
    assert.equal(month.travellers, 3);
    assert.equal(month.value.get('USD')!.toNumber(), 1000);
  });

  it('shows what is owed by when the trip starts, never counting overpayment against others', () => {
    const rows = [
      booking({ travelStart: d('2026-11-01'), status: 'COMPLETED' }),
      booking({ travelStart: d('2026-12-02') }),
      booking({ amountPaid: money(1500) }),
      booking({ status: 'QUOTATION_SENT' }),
      booking({ agreedCurrency: 'EUR' }),
    ];
    const o = owing(rows, 'USD', '2026-11-29');
    assert.equal(o.agreed.toNumber(), 3000);
    assert.equal(o.owed.toNumber(), 1200);
    assert.deepEqual(o.parts.filter((p) => p.count).map((p) => [p.key, p.amount.toNumber()]), [['started', 600], ['week', 600]]);
  });

  it('splits money kept by how it was paid', () => {
    const m = byMethod([payment({}), payment({ method: 'BANK_TRANSFER', amount: money(600) }), payment({ kind: 'REFUND', amount: money(400) })], 'USD');
    assert.equal(m.total.toNumber(), 600);
    assert.deepEqual(m.parts.map((p) => p.method), ['BANK_TRANSFER']);
    assert.deepEqual(currenciesInUse([booking({ agreedCurrency: 'EUR' })], [payment({}), payment({})]), ['USD', 'EUR']);
  });

  it('gives no percentage when there is nothing to compare with, and finds who is away', () => {
    assert.equal(change(5, 0), null);
    assert.equal(change(15, 10), 50);
    assert.deepEqual(onTrip([booking({})], '2026-12-22'), { trips: 1, travellers: 3 });
  });
});
