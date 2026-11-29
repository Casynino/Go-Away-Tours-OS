// Runs on Vercel before the site is built, so nobody needs a terminal to set up the online database.
// Production only. It adds what is missing and never deletes anything.
//   1. brings the tables up to date
//   2. first time only: the Super Admin (SEED_ADMIN_EMAIL, SEED_ADMIN_PASSWORD) and the company contacts
//   3. empty database only: the starter trips (SEED_PUBLISH_CATALOG=1 shows them on the website)
//   4. first time only, when SAMPLE_DATA=1: the practice records (see scripts/sample-data.mjs)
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
console.log('Database ready.');
