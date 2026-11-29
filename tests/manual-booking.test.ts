import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { after, before, describe, it } from 'node:test';
import { createManualBooking, type ManualBooking } from '../src/lib/requests';
import { db, makeStaff, TAG } from './helpers';

type Staff = Awaited<ReturnType<typeof makeStaff>>;
let manager: Staff, clerk: Staff, writer: Staff;
let packageId: string, otherId: string, slotId: string;
const TODAY = '2026-11-29';

const form = (over: Partial<ManualBooking> = {}): ManualBooking => ({
  packageId, availabilityId: null, fullName: 'Test Traveller', email: null, phone: '+255 700 000 000', country: null,
  adults: 2, children: 0, travelStart: null, travelEnd: null, kind: 'QUOTATION_REQUEST', channel: 'WHATSAPP',
  requirements: null, locale: 'en', requestKey: randomUUID(), ...over,
});

before(async () => {
  [manager, clerk, writer] = await Promise.all([makeStaff('MANAGER', 'hand-manager'), makeStaff('BOOKING_STAFF', 'hand-clerk'), makeStaff('CONTENT_MANAGER', 'hand-writer')]);
  const trip = (slug: string) => db.tourPackage.create({ data: { slug, title: TAG, serviceLine: 'SAFARI', durationDays: 2, status: 'PUBLISHED' } });
  packageId = (await trip(`${TAG}-hand`)).id;
  otherId = (await trip(`${TAG}-other`)).id;
  slotId = (await db.packageAvailability.create({ data: { packageId, startDate: new Date('2030-05-01'), endDate: new Date('2030-05-02'), spotsTotal: 4 } })).id;
});

after(async () => {
  const staff = [manager.id, clerk.id, writer.id];
  await db.booking.deleteMany({ where: { packageId: { in: [packageId, otherId] } } });
  await db.tourPackage.deleteMany({ where: { id: { in: [packageId, otherId] } } });
  await db.auditLog.deleteMany({ where: { userId: { in: staff } } });
  await db.user.deleteMany({ where: { id: { in: staff } } });
  await db.$disconnect();
});

describe('adding a booking by hand', () => {
  it('starts unconfirmed with no money and no seats, and needs a way to reach the customer', async () => {
    assert.equal((await createManualBooking(writer, form(), TODAY)).ok, false);
    assert.equal((await createManualBooking(manager, form({ phone: null }), TODAY)).ok, false);
    assert.equal((await createManualBooking(manager, form({ travelStart: '2026-11-01' }), TODAY)).ok, false);
    assert.equal((await createManualBooking(manager, form({ packageId: otherId, availabilityId: slotId }), TODAY)).ok, false);
    const made = await createManualBooking(manager, form({ availabilityId: slotId }), TODAY);
    assert.equal(made.ok, true, made.message);
    const row = await db.booking.findUniqueOrThrow({ where: { id: made.bookingId } });
    assert.equal(row.status, 'QUOTATION_REQUESTED');
    assert.equal(row.email, null);
    assert.equal(row.assignedToId, null);
    assert.equal(row.amountPaid.toString(), '0');
    assert.equal(row.travelStart?.toISOString().slice(0, 10), '2030-05-01');
    assert.equal((await db.packageAvailability.findUniqueOrThrow({ where: { id: slotId } })).spotsBooked, 0);
  });

  it('gives booking staff their own bookings and makes one from a double press', async () => {
    const input = form({ kind: 'BOOKING_REQUEST' });
    const [a, b] = await Promise.all([createManualBooking(clerk, input, TODAY), createManualBooking(clerk, input, TODAY)]);
    assert.ok(a.ok && b.ok);
    assert.equal(a.bookingId, b.bookingId);
    assert.equal((await db.booking.findUniqueOrThrow({ where: { id: a.bookingId } })).assignedToId, clerk.id);
  });
});
