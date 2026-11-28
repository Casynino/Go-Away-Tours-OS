import 'server-only';
import { headers } from 'next/headers';
import { db } from './db';

/** Rows untouched for this long are of no use to any limit on the site (the longest window is far shorter). */
const STALE_AFTER_MS = 24 * 3600 * 1000;

function utcText(ms: number): string {
  return new Date(ms).toISOString().replace('T', ' ').replace('Z', '');
}

/**
 * Fixed-window counter kept in the database, so it also works across serverless instances.
 * Returns true when the caller is still within the limit.
 *
 * The count is taken in one statement: parallel requests queue on the row instead of each reading
 * "no row yet" and all passing.
 */
export async function rateLimit(key: string, limit: number, windowSeconds: number): Promise<boolean> {
  // "windowStart" is a timestamp without time zone holding UTC (as Prisma writes it). The two moments are
  // passed as plain UTC text so the comparison never depends on the database session's time zone.
  const nowMs = Date.now();
  const now = utcText(nowMs);
  const floor = utcText(nowMs - windowSeconds * 1000);

  const rows = await db.$queryRaw<Array<{ count: number }>>`
    INSERT INTO "RateLimit" ("key", "count", "windowStart")
    VALUES (${key}, 1, ${now}::timestamp)
    ON CONFLICT ("key") DO UPDATE SET
      "count" = CASE WHEN "RateLimit"."windowStart" < ${floor}::timestamp THEN 1 ELSE "RateLimit"."count" + 1 END,
      "windowStart" = CASE WHEN "RateLimit"."windowStart" < ${floor}::timestamp THEN ${now}::timestamp ELSE "RateLimit"."windowStart" END
    RETURNING "count"`;

  // Housekeeping on roughly one call in fifty, so old keys do not pile up for ever. Never blocks the caller.
  if (Math.random() < 0.02) {
    void db.rateLimit
      .deleteMany({ where: { windowStart: { lt: new Date(Date.now() - STALE_AFTER_MS) } } })
      .catch(() => undefined);
  }

  const count = Number(rows[0]?.count ?? Number.POSITIVE_INFINITY);
  return count <= limit;
}

export async function clearRateLimit(key: string) {
  await db.rateLimit.deleteMany({ where: { key } });
}

/** Best-effort caller address, for rate-limit keys only. Never shown or stored elsewhere. */
export async function clientIp(): Promise<string> {
  const h = await headers();
  return h.get('x-forwarded-for')?.split(',')[0]?.trim() || h.get('x-real-ip') || 'local';
}
