import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { addRequestLog, assignRequest, changeBookingStatus, changeInquiryStatus, requestScope } from '../src/lib/requests';
import { db, makeStaff, TAG } from './helpers';

type Staff = Awaited<ReturnType<typeof makeStaff>>;
let manager: Staff, alice: Staff, bob: Staff, writer: Staff;
let packageId: string, availabilityId: string;

const booking = (suffix: string, adults: number) =>
  db.booking.create({
    data: { reference: `T-${suffix}-${TAG}`, fullName: 'Test Traveller', email: 'traveller@example.test', packageId, packageTitle: TAG, availabilityId, adults },
    select: { id: true },
  });
const spots = async () => (await db.packageAvailability.findUniqueOrThrow({ where: { id: availabilityId } })).spotsBooked;

before(async () => {
  [manager, alice, bob, writer] = await Promise.all([
    makeStaff('MANAGER', 'manager'),
    makeStaff('BOOKING_STAFF', 'alice'),
    makeStaff('BOOKING_STAFF', 'bob'),
    makeStaff('CONTENT_MANAGER', 'writer'),
  ]);
  const pkg = await db.tourPackage.create({
    data: { slug: TAG, title: TAG, serviceLine: 'SAFARI', summary: 'test', description: 'test', durationDays: 1, status: 'PUBLISHED' },
  });
  packageId = pkg.id;
  const slot = await db.packageAvailability.create({
    data: { packageId, startDate: new Date('2030-01-01'), endDate: new Date('2030-01-02'), spotsTotal: 3 },
  });
  availabilityId = slot.id;
});

after(async () => {
  await db.auditLog.deleteMany({ where: { userId: { in: [manager.id, alice.id, bob.id, writer.id] } } });
  await db.booking.deleteMany({ where: { reference: { contains: TAG } } });
  await db.inquiry.deleteMany({ where: { reference: { contains: TAG } } });
  await db.tourPackage.deleteMany({ where: { slug: TAG } });
  await db.user.deleteMany({ where: { email: { contains: TAG } } });
  await db.$disconnect();
});

describe('who may see requests', () => {
  it('gives managers everything, booking staff their own and content managers nothing', () => {
    assert.deepEqual(requestScope(manager, 'booking'), {});
    assert.deepEqual(requestScope(alice, 'booking'), { assignedToId: alice.id });
    assert.equal(requestScope(writer, 'booking'), null);
    assert.equal(requestScope(writer, 'inquiry'), null);
  });

  it('stops booking staff touching a request that is not theirs', async () => {
    const b = await booking('own', 1);
    for (const actor of [bob, writer]) {
      const status = await changeBookingStatus(actor, { id: b.id, from: 'NEW_INQUIRY', to: 'CANCELLED', note: 'no', customerAgreed: false });
      assert.equal(status.ok, false);
      assert.equal((await addRequestLog(actor, 'booking', b.id, { channel: 'NOTE', direction: 'INTERNAL', body: 'hello' })).ok, false);
    }
    assert.equal((await assignRequest(alice, 'booking', b.id, alice.id)).ok, false, 'booking staff cannot assign');
    assert.equal((await assignRequest(manager, 'booking', b.id, writer.id)).ok, false, 'a content manager cannot take bookings');
    assert.equal((await assignRequest(manager, 'booking', b.id, alice.id)).ok, true);
    assert.equal((await addRequestLog(alice, 'booking', b.id, { channel: 'PHONE', direction: 'OUTBOUND', body: 'called' })).ok, true);
    assert.equal((await db.booking.findUniqueOrThrow({ where: { id: b.id } })).status, 'NEW_INQUIRY');
  });
});

describe('booking status', () => {
  it('takes seats on confirming, never oversells and frees them on cancelling', async () => {
    const first = await booking('a', 2);
    const second = await booking('b', 2);
    const confirm = (id: string, agreed: boolean) => changeBookingStatus(manager, { id, from: 'NEW_INQUIRY', to: 'CONFIRMED', note: null, customerAgreed: agreed });

    assert.equal((await confirm(first.id, false)).ok, false, 'needs the customer to agree');
    assert.equal(await spots(), 0);

    const results = await Promise.all([confirm(first.id, true), confirm(second.id, true)]);
    assert.equal(results.filter((r) => r.ok).length, 1, 'only one of two fits in three seats');
    assert.equal(await spots(), 2);
    const winner = results[0].ok ? first : second;
    const loser = results[0].ok ? second : first;
    assert.equal((await db.booking.findUniqueOrThrow({ where: { id: loser.id } })).status, 'NEW_INQUIRY', 'a refused confirmation changes nothing');

    const noReason = await changeBookingStatus(manager, { id: winner.id, from: 'CONFIRMED', to: 'CANCELLED', note: null, customerAgreed: false });
    assert.equal(noReason.ok, false);
    const cancelled = await changeBookingStatus(manager, { id: winner.id, from: 'CONFIRMED', to: 'CANCELLED', note: 'changed plans', customerAgreed: false });
    assert.equal(cancelled.ok, true);
    assert.equal(await spots(), 0);
    assert.equal(await db.bookingStatusHistory.count({ where: { bookingId: winner.id } }), 2);
  });

  it('refuses paid statuses, stale pages and unavailable trips', async () => {
    const b = await booking('c', 1);
    const paid = await changeBookingStatus(manager, { id: b.id, from: 'NEW_INQUIRY', to: 'FULLY_PAID', note: null, customerAgreed: true });
    assert.equal(paid.ok, false);
    const stale = await changeBookingStatus(manager, { id: b.id, from: 'QUOTATION_SENT', to: 'CANCELLED', note: 'x', customerAgreed: false });
    assert.equal(stale.ok, false);
    await db.tourPackage.update({ where: { id: packageId }, data: { isBookable: false } });
    const closed = await changeBookingStatus(manager, { id: b.id, from: 'NEW_INQUIRY', to: 'CONFIRMED', note: null, customerAgreed: true });
    assert.equal(closed.ok, false);
    await db.tourPackage.update({ where: { id: packageId }, data: { isBookable: true } });
    assert.equal((await db.booking.findUniqueOrThrow({ where: { id: b.id } })).amountPaid.toString(), '0');
  });
});

describe('inquiry status', () => {
  it('moves by hand, keeps a record and never picks "turned into a booking"', async () => {
    const i = await db.inquiry.create({ data: { reference: `T-i-${TAG}`, type: 'GENERAL', fullName: 'Test Traveller', email: 'traveller@example.test' } });
    assert.equal((await changeInquiryStatus(manager, { id: i.id, from: 'NEW', to: 'CONVERTED', note: null })).ok, false);
    assert.equal((await changeInquiryStatus(alice, { id: i.id, from: 'NEW', to: 'IN_PROGRESS', note: null })).ok, false, 'not assigned');
    assert.equal((await changeInquiryStatus(manager, { id: i.id, from: 'NEW', to: 'IN_PROGRESS', note: 'started' })).ok, true);
    assert.equal(await db.communicationLog.count({ where: { inquiryId: i.id } }), 1);
  });
});
