// Runs on Vercel before the site is built, so nobody needs a terminal to set up the online database.
// Production only. It adds what is missing and never deletes anything.
//   1. brings the tables up to date
//   2. first time only: the Super Admin (SEED_ADMIN_EMAIL, SEED_ADMIN_PASSWORD) and the company contacts
//   3. empty database only: the starter trips (SEED_PUBLISH_CATALOG=1 shows them on the website)
//   4. first time only, when SAMPLE_DATA=1: the practice records (see scripts/sample-data.mjs)
//   5. only when ADMIN_PASSWORD_RESET is set: the owner locked themselves out. The account SEED_ADMIN_EMAIL gets
//      SEED_ADMIN_PASSWORD, once for each new value of ADMIN_PASSWORD_RESET, so later changes are never undone.
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);

if (process.env.VERCEL_ENV !== 'production') {
  console.log('Not a production deploy: the database is left alone.');
  process.exit(0);
}
const url = process.env.DATABASE_URL;
if (!url) {
  console.error('DATABASE_URL is missing. Add it in the Vercel project settings, then deploy again.');
  process.exit(1);
}
if ((process.env.SESSION_SECRET ?? '').length < 32) {
  console.error('SESSION_SECRET is missing or shorter than 32 characters. Add it in the Vercel project settings.');
  process.exit(1);
}

// Tables are changed over a direct connection; the website itself uses the pooled one.
const env = { ...process.env, DATABASE_URL: url.replace('-pooler.', '.') };
const run = (command, args, extra = {}) => execFileSync(command, args, { stdio: 'inherit', env: { ...env, ...extra } });

run('npx', ['prisma', 'migrate', 'deploy']);

const { PrismaClient } = require('@prisma/client');
const db = new PrismaClient({ datasourceUrl: env.DATABASE_URL });
const [admins, trips] = await Promise.all([db.user.count({ where: { role: 'SUPER_ADMIN' } }), db.tourPackage.count()]);
await db.$disconnect();
const firstTime = admins === 0;

if (firstTime) {
  if (!process.env.SEED_ADMIN_EMAIL || (process.env.SEED_ADMIN_PASSWORD ?? '').length < 10) {
    console.error('First deploy: add SEED_ADMIN_EMAIL and a SEED_ADMIN_PASSWORD of 10 or more characters, then deploy again.');
    process.exit(1);
  }
  run('npx', ['prisma', 'db', 'seed']);
}
if (trips === 0) run('npx', ['tsx', 'prisma/seed-catalog.ts'], { SEED_CHECK_ONLY: '0' });
if (firstTime && process.env.SAMPLE_DATA === '1') run('node', ['scripts/sample-data.mjs', 'add']);
const reset = process.env.ADMIN_PASSWORD_RESET;
if (reset && !firstTime) await resetAdminPassword(reset);
console.log('Database ready.');

async function resetAdminPassword(token) {
  const email = process.env.SEED_ADMIN_EMAIL?.toLowerCase().trim();
  const password = process.env.SEED_ADMIN_PASSWORD ?? '';
  if (!email || password.length < 10) {
    console.error('Password reset needs SEED_ADMIN_EMAIL and a SEED_ADMIN_PASSWORD of 10 or more characters.');
    process.exit(1);
  }
  const bcrypt = require('bcryptjs');
  const client = new PrismaClient({ datasourceUrl: env.DATABASE_URL });
  try {
    const done = await client.auditLog.findFirst({ where: { action: 'staff.password_reset.deploy', meta: { path: ['token'], equals: token } } });
    if (done) return console.log('This password reset was already applied: nothing changed.');
    const user = await client.user.findUnique({ where: { email }, select: { id: true, role: true } });
    // Only the owner's own Super Admin account, never anyone else's.
    if (!user || user.role !== 'SUPER_ADMIN') {
      console.error('No Super Admin has the SEED_ADMIN_EMAIL address: nothing changed.');
      process.exit(1);
    }
    await client.$transaction([
      // A new session version signs out every device that used the old password.
      client.user.update({ where: { id: user.id }, data: { passwordHash: await bcrypt.hash(password, 12), isActive: true, sessionVersion: { increment: 1 } } }),
      // Lifts the "too many attempts" wait.
      client.rateLimit.deleteMany({ where: { key: { startsWith: 'login:' } } }),
      client.auditLog.create({ data: { userId: user.id, action: 'staff.password_reset.deploy', entity: 'User', entityId: user.id, meta: { token } } }),
    ]);
    console.log('Super Admin password reset.');
  } finally {
    await client.$disconnect();
  }
}
