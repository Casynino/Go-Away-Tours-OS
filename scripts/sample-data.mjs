// Made-up records so the team can practise: customers, bookings, quotations, payments, inquiries and staff.
// Every one is marked "(Demo)", uses an address that can never receive email, and `remove` deletes exactly these.
// Nothing made up is ever shown on the public website: the sample reviews and team members stay hidden.
// Run through scripts/sample-data.sh (or `node scripts/sample-data.mjs add|remove` with DATABASE_URL set).
import { randomBytes } from 'node:crypto';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const db = new PrismaClient();
const DOMAIN = '@demo.goaway.test';
const TAG = ' (Demo)';
const DAY = 86_400_000;
const now = new Date();
const ago = (days) => new Date(now.getTime() - days * DAY);
const dayOnly = (offset) => new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + offset));
const mail = (name) => `${name.toLowerCase().replace(/[^a-z]+/g, '.')}${DOMAIN}`;

const demoRequest = (prefix) => ({ OR: [{ email: { endsWith: DOMAIN } }, { reference: { startsWith: `${prefix}-DEMO` } }] });

async function remove() {
  const bookings = (await db.booking.findMany({ where: demoRequest('GA-B'), select: { id: true } })).map((b) => b.id);
  const inquiries = (await db.inquiry.findMany({ where: demoRequest('GA-Q'), select: { id: true } })).map((i) => i.id);
  const staff = (await db.user.findMany({ where: { email: { endsWith: DOMAIN } }, select: { id: true } })).map((u) => u.id);
  await db.$transaction([
    db.payment.deleteMany({ where: { bookingId: { in: bookings } } }),
    db.quotation.deleteMany({ where: { OR: [{ bookingId: { in: bookings } }, { inquiryId: { in: inquiries } }] } }),
    db.inquiry.deleteMany({ where: { id: { in: inquiries } } }),
    db.booking.deleteMany({ where: { id: { in: bookings } } }),
    db.testimonial.deleteMany({ where: { travelerName: { endsWith: TAG } } }),
    db.teamMember.deleteMany({ where: { name: { endsWith: TAG } } }),
    db.auditLog.deleteMany({ where: { OR: [{ userId: { in: staff } }, { entityId: { in: [...bookings, ...inquiries] } }] } }),
    db.user.deleteMany({ where: { id: { in: staff } } }),
  ]);
  console.log(`Sample data removed: ${bookings.length} bookings, ${inquiries.length} inquiries, ${staff.length} staff accounts.`);
}

async function add() {
  if (await db.booking.count({ where: demoRequest('GA-B') })) {
    console.log('Sample data is already there. Run "remove" first if you want a fresh set.');
    return;
  }
  const trips = await db.tourPackage.findMany({ orderBy: { title: 'asc' }, take: 8, select: { id: true, title: true } });
  if (trips.length === 0) throw new Error('Add at least one trip first.');

  // Sample staff have a random password nobody knows. A Super Admin can set one on the Staff page to try a role.
  const staff = {};
  for (const [key, name, role] of [['manager', 'Neema Manager', 'MANAGER'], ['agent', 'Juma Bookings', 'BOOKING_STAFF'], ['writer', 'Rehema Content', 'CONTENT_MANAGER']]) {
    staff[key] = await db.user.upsert({
      where: { email: mail(name) },
      update: {},
      create: { email: mail(name), name: name + TAG, role, passwordHash: await bcrypt.hash(randomBytes(24).toString('hex'), 12) },
    });
  }

  // name, status, days since it arrived, days until travel, adults, children, agreed price, paid, currency, source
  const rows = [
    ['Anna Schmidt', 'NEW_INQUIRY', 1, 75, 2, 0, null, 0, 'USD', 'website'],
    ['Pierre Martin', 'QUOTATION_REQUESTED', 2, 120, 2, 2, null, 0, 'EUR', 'website'],
    ['Grace Wanjiru', 'NEW_INQUIRY', 4, 40, 1, 0, null, 0, 'USD', 'whatsapp'],
    ['Daniel Okafor', 'QUOTATION_SENT', 9, 90, 4, 0, 6200, 0, 'USD', 'website'],
    ['Sofia Garcia', 'AWAITING_CONFIRMATION', 15, 60, 2, 0, 3400, 0, 'EUR', 'website'],
    ['James Wilson', 'CONFIRMED', 22, 18, 2, 1, 4850, 0, 'USD', 'phone'],
    ['Mei Chen', 'DEPOSIT_PAID', 34, 12, 2, 0, 3900, 1200, 'USD', 'website'],
    ['Lukas Weber', 'DEPOSIT_PAID', 41, 27, 3, 0, 7500, 2500, 'USD', 'website'],
    ['Fatma Ali', 'FULLY_PAID', 55, 8, 2, 2, 5600, 5600, 'USD', 'whatsapp'],
    ['Oliver Brown', 'FULLY_PAID', 63, 21, 1, 0, 2350, 2350, 'USD', 'website'],
    ['Isabella Rossi', 'COMPLETED', 88, -20, 2, 0, 4100, 4100, 'EUR', 'website'],
    ['Noah Johnson', 'COMPLETED', 104, -35, 4, 0, 8800, 8800, 'USD', 'website'],
    ['Chloe Dubois', 'COMPLETED', 128, -60, 2, 0, 3150, 2650, 'USD', 'in person'],
    ['Peter Kimaro', 'COMPLETED', 150, -95, 6, 0, 1800, 1800, 'USD', 'phone'],
    ['Emma Nilsson', 'CANCELLED', 70, 30, 2, 0, 2900, 0, 'USD', 'website'],
  ];
  const confirmed = ['CONFIRMED', 'DEPOSIT_PAID', 'FULLY_PAID', 'COMPLETED'];
  let receipt = 0;

  for (const [i, [name, status, since, travel, adults, children, price, paid, currency, source]] of rows.entries()) {
    const trip = trips[i % trips.length];
    const created = ago(since);
    const agreed = confirmed.includes(status) ? price : null;
    const assignee = status === 'NEW_INQUIRY' || status === 'QUOTATION_REQUESTED' ? null : i % 2 ? staff.agent.id : staff.manager.id;
    const booking = await db.booking.create({
      data: {
        reference: `GA-B-DEMO${String(i + 1).padStart(2, '0')}`,
        kind: status === 'QUOTATION_REQUESTED' ? 'QUOTATION_REQUEST' : 'BOOKING_REQUEST',
        status,
        packageId: trip.id,
        packageTitle: trip.title,
        fullName: name + TAG,
        email: mail(name),
        phone: '+255 700 000 000',
        country: ['Germany', 'France', 'Kenya', 'Nigeria', 'Spain', 'United Kingdom'][i % 6],
        adults,
        children,
        travelStart: dayOnly(travel),
        travelEnd: dayOnly(travel + 5),
        requirements: ['A private vehicle, please.', 'One of us is vegetarian.', 'We are celebrating an anniversary.', null][i % 4],
        agreedAmount: agreed,
        agreedCurrency: agreed ? currency : null,
        amountPaid: paid,
        assignedToId: assignee,
        createdAt: created,
        confirmedAt: confirmed.includes(status) ? ago(Math.max(since - 6, 0)) : null,
        cancelledAt: status === 'CANCELLED' ? ago(since - 10) : null,
        cancelReason: status === 'CANCELLED' ? 'Sample: the traveller changed their plans.' : null,
      },
    });
    await db.bookingStatusHistory.create({ data: { bookingId: booking.id, toStatus: status, note: `Sample record. Received by ${source}.`, createdAt: created } });
    await db.communicationLog.create({
      data: { bookingId: booking.id, channel: source === 'phone' ? 'PHONE' : source === 'whatsapp' ? 'WHATSAPP' : 'NOTE', direction: source === 'website' || source === 'in person' ? 'INTERNAL' : 'INBOUND', body: 'Sample note: spoke about dates, comfort level and what is included.', authorId: staff.manager.id, createdAt: ago(Math.max(since - 1, 0)) },
    });
    if (price && status !== 'CANCELLED') {
      await db.quotation.create({
        data: {
          reference: `GA-QT-DEMO${String(i + 1).padStart(2, '0')}`,
          bookingId: booking.id,
          amount: price,
          currency,
          status: confirmed.includes(status) || status === 'AWAITING_CONFIRMATION' ? 'ACCEPTED' : 'SENT',
          details: 'Sample quotation: park fees, vehicle, guide, accommodation and meals.',
          createdById: staff.manager.id,
          sentAt: ago(Math.max(since - 2, 0)),
          createdAt: ago(Math.max(since - 2, 0)),
        },
      });
      if (status === 'AWAITING_CONFIRMATION') await db.booking.update({ where: { id: booking.id }, data: { agreedAmount: price, agreedCurrency: currency } });
    }
    // Deposits and balances as separate receipts; they always add up to what the booking says was paid.
    const parts = paid > 1500 ? [Math.round(paid * 0.3), paid - Math.round(paid * 0.3)] : paid ? [paid] : [];
    for (const [n, amount] of parts.entries()) {
      receipt += 1;
      const when = Math.max(since - 8 - n * 14, 0);
      await db.payment.create({
        data: { reference: `GA-R-DEMO${String(receipt).padStart(2, '0')}`, requestKey: `demo-${randomBytes(12).toString('hex')}`, bookingId: booking.id, amount, currency, method: ['MOBILE_MONEY', 'BANK_TRANSFER', 'CARD', 'CASH'][receipt % 4], paidOn: dayOnly(-when), note: 'Sample payment. No money was received.', recordedById: staff.manager.id, createdAt: ago(when) },
      });
    }
  }

  const inquiries = [
    ['Maria Lopez', 'GENERAL', 'NEW', 1, 'Is July good for the Great Migration?'],
    ['Thomas Berg', 'CUSTOM_TRIP', 'NEW', 3, 'Ten days: safari and then Zanzibar'],
    ['Aisha Mohamed', 'GENERAL', 'IN_PROGRESS', 8, 'Can children join a day trip?'],
    ['Robert Taylor', 'CUSTOM_TRIP', 'AWAITING_CUSTOMER', 19, 'Climbing Kilimanjaro with a friend'],
    ['Yuki Tanaka', 'CUSTOM_TRIP', 'QUOTED', 33, 'Photography safari for two'],
    ['Elena Petrova', 'GENERAL', 'CLOSED', 95, 'Visa question'],
  ];
  for (const [i, [name, type, status, since, subject]] of inquiries.entries()) {
    await db.inquiry.create({
      data: {
        reference: `GA-Q-DEMO${String(i + 1).padStart(2, '0')}`,
        type,
        status,
        fullName: name + TAG,
        email: mail(name),
        phone: '+255 700 000 000',
        subject,
        message: `Sample message: ${subject}. We would like to know more.`,
        adults: type === 'CUSTOM_TRIP' ? 2 : null,
        interests: type === 'CUSTOM_TRIP' ? ['Big game safari', 'Zanzibar and the coast'] : [],
        assignedToId: status === 'NEW' ? null : staff.agent.id,
        createdAt: ago(since),
      },
    });
  }

  // Hidden from the public website on purpose: visitors never see made-up people or reviews.
  await db.teamMember.createMany({ data: [{ name: `Baraka Guide${TAG}`, roleTitle: 'Safari guide', bio: 'Sample profile.', isPublished: false }, { name: `Neema Office${TAG}`, roleTitle: 'Trip planner', bio: 'Sample profile.', isPublished: false }] });
  await db.testimonial.createMany({ data: [{ travelerName: `Sample Traveller${TAG}`, country: 'Sweden', quote: 'Sample review text, hidden from the website.', isPublished: false }] });

  console.log(`Sample data added: ${rows.length} bookings, ${receipt} payments, ${inquiries.length} inquiries, 3 staff accounts.`);
}

const command = process.argv[2];
try {
  if (command === 'add') await add();
  else if (command === 'remove') await remove();
  else throw new Error('Say "add" or "remove".');
} catch (error) {
  console.error(error.message ?? error);
  process.exitCode = 1;
} finally {
  await db.$disconnect();
}
