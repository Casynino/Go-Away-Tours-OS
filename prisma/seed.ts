// Creates the first Super Admin when none exists. Safe to run again: it never changes existing accounts
// and never adds business data (packages, bookings, customers).
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const db = new PrismaClient();

// Contact details given by the business owner (28 and 29 Nov 2026). Only written when no company settings
// exist yet, so edits made later in Admin › Settings are never overwritten.
async function seedCompany() {
  const row = await db.websiteSetting.findUnique({ where: { key: 'company' } });
  if (row) return;
  await db.websiteSetting.create({
    data: {
      key: 'company',
      value: {
        name: 'Go Away Tours & Travel',
        tagline: 'Go where you feel most alive',
        phone: '+255 752 137 495',
        whatsapp: '255626530037',
        email: 'info@goawaytours.com',
        bookingEmail: 'booking@goawaytours.com',
        address: 'Shanty Town, near TCC Moshi Branch, Moshi, Kilimanjaro, Tanzania',
      },
    },
  });
  console.log('Company contact details saved.');
}

async function main() {
  await seedCompany();
  const existing = await db.user.count({ where: { role: 'SUPER_ADMIN' } });
  if (existing > 0) {
    console.log('A Super Admin already exists. Nothing to do.');
    return;
  }
  const email = process.env.SEED_ADMIN_EMAIL?.toLowerCase().trim();
  const password = process.env.SEED_ADMIN_PASSWORD;
  if (!email || !password || password.length < 10) {
    throw new Error('Set SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD (10+ characters) in .env first.');
  }
  await db.user.create({
    data: { email, name: process.env.SEED_ADMIN_NAME || 'Administrator', role: 'SUPER_ADMIN', passwordHash: await bcrypt.hash(password, 12) },
  });
  console.log(`Super Admin created for ${email}.`);
}

main()
  .catch((e) => {
    console.error(e.message ?? e);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
