import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { deleteRecord, isAllowedImage, saveRecord } from '../src/lib/content/engine';
import { ENTITIES } from '../src/lib/content/entities';
import { photoType } from '../src/lib/content/upload';
import { db, makeStaff, TAG } from './helpers';

type Staff = Awaited<ReturnType<typeof makeStaff>>;
let manager: Staff, writer: Staff, clerk: Staff;
let tripId: string;

const form = (values: Record<string, string>) => {
  const fd = new FormData();
  for (const [name, value] of Object.entries(values)) fd.set(name, value);
  return fd;
};
const trip = (over: Record<string, string> = {}) =>
  form({ title: `Trip ${TAG}`, status: 'DRAFT', serviceLine: 'SAFARI', durationDays: '2', startingCurrency: 'USD', minTravelers: '1', ...over });
const save = (key: keyof typeof ENTITIES, fd: FormData, id: string | null = null, parentId: string | null = null, actor = manager) =>
  saveRecord(actor, ENTITIES[key], fd, { id, parentId });

before(async () => {
  manager = await makeStaff('MANAGER', 'content-manager');
  writer = await makeStaff('CONTENT_MANAGER', 'content-writer');
  clerk = await makeStaff('BOOKING_STAFF', 'content-clerk');
});

after(async () => {
  const staff = [manager.id, writer.id, clerk.id];
  await db.booking.deleteMany({ where: { reference: { contains: TAG } } });
  await db.tourPackage.deleteMany({ where: { title: `Trip ${TAG}` } });
  await db.auditLog.deleteMany({ where: { userId: { in: staff } } });
  await db.user.deleteMany({ where: { id: { in: staff } } });
  await db.$disconnect();
});

describe('trips', () => {
  it('only takes changes from roles that manage tours, and only the listed fields', async () => {
    assert.equal((await save('trips', trip(), null, null, clerk)).ok, false);
    const made = await save('trips', trip({ publishedAt: '2020-01-01', slug: 'hijack' }), null, null, writer);
    assert.equal(made.ok, true, made.message);
    tripId = made.id!;
    const row = await db.tourPackage.findUniqueOrThrow({ where: { id: tripId } });
    assert.notEqual(row.slug, 'hijack');
    assert.equal(row.publishedAt, null);
    assert.equal(row.startingPrice, null, 'no price stays no price');
  });

  it('cannot be published until the plan matches the number of days', async () => {
    const wish = () => trip({ status: 'PUBLISHED', summary: 'x', heroImageUrl: '/media/photos/lionesses-grass.jpg' });
    assert.equal((await save('trips', wish(), tripId)).ok, false);
    const day = (n: string) => save('itinerary', form({ dayNumber: n, title: `Day ${n}` }), null, tripId);
    assert.equal((await day('3')).ok, false, 'beyond the length of the trip');
    assert.equal((await day('1')).ok, true);
    assert.equal((await day('1')).ok, false, 'same day twice');
    assert.equal((await save('trips', wish(), tripId)).ok, false, 'one day of two');
    assert.equal((await day('2')).ok, true);
    assert.equal((await save('trips', wish(), tripId)).ok, true);
    const first = await db.itineraryDay.findFirstOrThrow({ where: { packageId: tripId, dayNumber: 1 } });
    assert.equal((await deleteRecord(manager, ENTITIES.itinerary, first.id)).ok, false, 'published plan stays whole');
    assert.equal((await save('trips', trip({ status: 'PUBLISHED', durationDays: '3', summary: 'x', heroImageUrl: '/media/photos/lionesses-grass.jpg' }), tripId)).ok, false);
  });

  it('works out departure end dates and protects departures with bookings', async () => {
    const made = await save('departures', form({ startDate: '2030-03-01', spotsTotal: '4', isOpen: 'on' }), null, tripId);
    assert.equal(made.ok, true, made.message);
    const slot = await db.packageAvailability.findUniqueOrThrow({ where: { id: made.id } });
    assert.equal(slot.endDate.toISOString().slice(0, 10), '2030-03-02');
    await db.booking.create({ data: { reference: `T-c-${TAG}`, fullName: 'T', email: 't@example.test', packageId: tripId, packageTitle: TAG, availabilityId: slot.id } });
    assert.equal((await deleteRecord(manager, ENTITIES.departures, slot.id)).ok, false);
    assert.equal((await save('departures', form({ startDate: '2030-04-01', spotsTotal: '4' }), slot.id)).ok, false);
    assert.equal((await deleteRecord(manager, ENTITIES.trips, tripId)).ok, false, 'trips are archived, never deleted');
  });

  it('rejects bad prices and outside pictures', async () => {
    assert.equal((await save('prices', form({ currency: 'USD', basis: 'PER_PERSON', adultPrice: '0' }), null, tripId)).ok, false);
    assert.equal((await save('prices', form({ currency: 'XXX', basis: 'PER_PERSON', adultPrice: '10' }), null, tripId)).ok, false);
    for (const bad of ['https://example.com/a.jpg', 'javascript:alert(1)', '/media/../.env', 'http://x.public.blob.vercel-storage.com/a.jpg']) assert.equal(isAllowedImage(bad), false, bad);
    assert.equal(photoType(Buffer.from('<svg onload=alert(1)>')), null);
    assert.equal(photoType(Uint8Array.from([0xff, 0xd8, 0xff, 0xe0]))?.ext, 'jpg');
  });
});
