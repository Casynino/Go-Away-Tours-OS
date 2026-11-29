import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { after, before, describe, it } from 'node:test';
import { convertInquiry, createQuotation, parseAmount, recordPayment, setQuotationStatus, voidPayment } from '../src/lib/money';
import { changeBookingStatus } from '../src/lib/requests';
import { db, makeStaff, TAG } from './helpers';

type Staff = Awaited<ReturnType<typeof makeStaff>>;
let manager: Staff, clerk: Staff;
let packageId: string, bookingId: string;
const NOW = new Date('2026-11-29T09:00:00Z');

const state = () => db.booking.findUniqueOrThrow({ where: { id: bookingId } });
const pay = (amount: string, over: Partial<Parameters<typeof recordPayment>[1]> = {}, actor = manager) =>
  recordPayment(actor, { bookingId, kind: 'PAYMENT', amount, method: 'CASH', paidOn: '2026-11-29', externalRef: null, note: null, requestKey: randomUUID(), ...over }, NOW);
const move = (from: 'CONFIRMED' | 'DEPOSIT_PAID' | 'FULLY_PAID' | 'NEW_INQUIRY', to: 'CONFIRMED' | 'DEPOSIT_PAID' | 'FULLY_PAID') =>
  changeBookingStatus(manager, { id: bookingId, from, to, note: null, customerAgreed: true });

async function quote(amount: string, currency: 'USD' | 'EUR' = 'USD') {
  const made = await createQuotation(manager, { bookingId, amount, currency, validUntil: null, details: null }, NOW);
  assert.equal(made.ok, true, made.message);
  return db.quotation.findFirstOrThrow({ where: { bookingId }, orderBy: { createdAt: 'desc' } });
}
async function accept(id: string) {
  await setQuotationStatus(manager, id, 'SENT', NOW);
  return setQuotationStatus(manager, id, 'ACCEPTED', NOW);
}

before(async () => {
  manager = await makeStaff('MANAGER', 'money-manager');
  clerk = await makeStaff('BOOKING_STAFF', 'money-clerk');
  const pkg = await db.tourPackage.create({
    data: { slug: `${TAG}-money`, title: TAG, serviceLine: 'SAFARI', summary: 'test', description: 'test', durationDays: 1, status: 'PUBLISHED' },
  });
  packageId = pkg.id;
  const booking = await db.booking.create({
    data: { reference: `T-m-${TAG}`, fullName: 'Test Traveller', email: 'traveller@example.test', packageId, packageTitle: TAG, assignedToId: clerk.id },
  });
  bookingId = booking.id;
});

after(async () => {
  const staff = [manager.id, clerk.id];
  await db.payment.deleteMany({ where: { booking: { packageId } } });
  await db.quotation.deleteMany({ where: { booking: { packageId } } });
  await db.inquiry.deleteMany({ where: { reference: { contains: TAG } } });
  await db.booking.deleteMany({ where: { packageId } });
  await db.tourPackage.deleteMany({ where: { id: packageId } });
  await db.auditLog.deleteMany({ where: { userId: { in: staff } } });
  await db.user.deleteMany({ where: { id: { in: staff } } });
  await db.$disconnect();
});

describe('amounts', () => {
  it('reads only clear numbers above zero', () => {
    assert.equal(parseAmount('1,500.50')?.toString(), '1500.5');
    assert.equal(parseAmount('1500')?.toString(), '1500');
    for (const bad of ['0', '-5', '1,5', '1.500,00', 'abc', '10.005', '']) assert.equal(parseAmount(bad), null, bad);
  });
});

describe('quotations and payments', () => {
  it('records nothing before a price is agreed', async () => {
    assert.equal((await pay('10')).ok, false);
    const q = await quote('1000');
    assert.equal((await setQuotationStatus(manager, q.id, 'ACCEPTED', NOW)).ok, false, 'a draft cannot be accepted');
    assert.equal((await accept(q.id)).ok, true);
    const b = await state();
    assert.equal(b.agreedAmount?.toString(), '1000');
    assert.equal(b.amountPaid.toString(), '0');
    assert.equal(b.status, 'NEW_INQUIRY', 'accepting a price confirms nothing');
  });

  it('lets only managers record money and blocks over-payment and double presses', async () => {
    assert.equal((await pay('100', {}, clerk)).ok, false);
    assert.equal((await pay('1000.01')).ok, false);
    assert.equal((await pay('100', { paidOn: '2026-12-01' })).ok, false);
    const key = randomUUID();
    const both = await Promise.all([pay('300', { requestKey: key }), pay('300', { requestKey: key })]);
    assert.ok(both.every((r) => r.ok));
    assert.equal((await state()).amountPaid.toString(), '300');
    const race = await Promise.all([pay('700'), pay('700')]);
    assert.equal(race.filter((r) => r.ok).length, 1, 'two payments together cannot exceed the price');
    assert.equal((await state()).amountPaid.toString(), '1000');
  });

  it('marks paid only when the money says so, and steps back when it no longer does', async () => {
    assert.equal((await move('NEW_INQUIRY', 'CONFIRMED')).ok, true);
    assert.equal((await move('CONFIRMED', 'DEPOSIT_PAID')).ok, false, 'fully paid, so not "deposit"');
    assert.equal((await changeBookingStatus(clerk, { id: bookingId, from: 'CONFIRMED', to: 'FULLY_PAID', note: null, customerAgreed: false })).ok, false);
    assert.equal((await move('CONFIRMED', 'FULLY_PAID')).ok, true);

    const second = await db.payment.findFirstOrThrow({ where: { bookingId, amount: 700 } });
    assert.equal((await voidPayment(manager, second.id, '')).ok, false, 'needs a reason');
    assert.equal((await voidPayment(manager, second.id, 'typed twice')).ok, true);
    let b = await state();
    assert.equal(b.amountPaid.toString(), '300');
    assert.equal(b.status, 'DEPOSIT_PAID');
    assert.equal(await db.payment.count({ where: { bookingId } }), 2, 'nothing is deleted');

    assert.equal((await pay('400', { kind: 'REFUND' })).ok, false, 'cannot return more than received');
    assert.equal((await pay('300', { kind: 'REFUND' })).ok, true);
    b = await state();
    assert.equal(b.amountPaid.toString(), '0');
    assert.equal(b.status, 'CONFIRMED');
    const first = await db.payment.findFirstOrThrow({ where: { bookingId, kind: 'PAYMENT', voidedAt: null } });
    assert.equal((await voidPayment(manager, first.id, 'wrong')).ok, false, 'a refund depends on it');
  });

  it('keeps the currency and never agrees a price below the money received', async () => {
    assert.equal((await pay('500')).ok, true);
    const euros = await quote('2000', 'EUR');
    assert.equal((await accept(euros.id)).ok, false);
    const low = await quote('400');
    assert.equal((await accept(low.id)).ok, false);
    assert.equal((await state()).agreedAmount?.toString(), '1000');
  });
});

describe('turning an inquiry into a booking', () => {
  it('makes one booking, once', async () => {
    const i = await db.inquiry.create({ data: { reference: `T-conv-${TAG}`, type: 'CUSTOM_TRIP', fullName: 'Test Traveller', email: 'traveller@example.test', adults: 3 } });
    const [a, b] = await Promise.all([convertInquiry(manager, i.id, packageId), convertInquiry(manager, i.id, packageId)]);
    assert.equal([a, b].filter((r) => r.ok).length, 1);
    const made = await db.inquiry.findUniqueOrThrow({ where: { id: i.id }, include: { booking: true } });
    assert.equal(made.status, 'CONVERTED');
    assert.equal(made.booking?.status, 'QUOTATION_REQUESTED');
    assert.equal(made.booking?.adults, 3);
  });
});
