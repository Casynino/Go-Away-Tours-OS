// Shared by the tests. They write to the database, so they refuse to run against anything but a local one.
import { db } from '../src/lib/db';

const url = new URL(process.env.DATABASE_URL ?? 'postgresql://missing/none');
if (!['localhost', '127.0.0.1', '[::1]', ''].includes(url.hostname)) {
  throw new Error('Tests only run against a local database.');
}

/** Marks every record a test makes, so clean-up removes those and nothing else. */
export const TAG = `test-${process.pid}-${Date.now().toString(36)}`;

export async function makeStaff(role: 'SUPER_ADMIN' | 'MANAGER' | 'BOOKING_STAFF' | 'CONTENT_MANAGER', name: string) {
  return db.user.create({
    data: { email: `${name}.${TAG}@example.test`, name: `${name} ${TAG}`, role, passwordHash: 'not-a-real-hash' },
    select: { id: true, name: true, role: true },
  });
}

export { db };
