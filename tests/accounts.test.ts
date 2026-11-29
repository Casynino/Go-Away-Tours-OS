import assert from 'node:assert/strict';
import { after, describe, it } from 'node:test';
import { changePassword, createResetToken, customerRecords, registerCustomer, resetPassword } from '../src/lib/accounts';
import { db, TAG } from './helpers';

const email = (who: string) => `${who}.${TAG}@example.test`;
const PASSWORD = `pw-${TAG}-original`;

after(async () => {
  await db.booking.deleteMany({ where: { reference: { contains: TAG } } });
  await db.user.deleteMany({ where: { email: { contains: TAG } } });
  await db.$disconnect();
});

describe('customer accounts', () => {
  it('registers once and never shows other people’s requests', async () => {
    await db.booking.create({ data: { reference: `T-acc-${TAG}`, fullName: 'Earlier Visitor', email: email('asha'), packageTitle: TAG } });
    const asha = await registerCustomer({ name: 'Asha', email: email('asha').toUpperCase(), password: PASSWORD, locale: 'en' });
    assert.ok(asha);
    assert.equal(await registerCustomer({ name: 'Copy', email: email('asha'), password: PASSWORD, locale: 'en' }), null);
    assert.equal((await customerRecords(asha)).bookings.length, 0, 'typing an email does not hand over its requests');

    const made = await createResetToken(email('asha'));
    assert.ok(made);
    assert.equal(await resetPassword('x'.repeat(43), PASSWORD), false);
    assert.equal(await resetPassword(made.token, `${PASSWORD}-new`, new Date(Date.now() + 2 * 3600_000)), false, 'expired');
    const twice = await Promise.all([resetPassword(made.token, `${PASSWORD}-new`), resetPassword(made.token, `${PASSWORD}-new`)]);
    assert.equal(twice.filter(Boolean).length, 1, 'a link works once');
    assert.equal((await customerRecords(asha)).bookings.length, 1, 'proving the email brings them in');
    assert.equal(await changePassword(asha, 'wrong password', PASSWORD), false);
    assert.equal(await changePassword(asha, `${PASSWORD}-new`, PASSWORD), true);

    const other = await registerCustomer({ name: 'Baraka', email: email('baraka'), password: PASSWORD, locale: 'en' });
    assert.equal((await customerRecords(other!)).bookings.length, 0);
  });

  it('gives no reset link to staff', async () => {
    await db.user.create({ data: { email: email('staff'), name: 'Staff', role: 'MANAGER', passwordHash: 'x' } });
    assert.equal(await createResetToken(email('staff')), null);
    assert.equal(await createResetToken(email('nobody')), null);
  });
});
