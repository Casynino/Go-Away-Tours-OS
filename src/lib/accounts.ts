import 'server-only';
import { createHash, randomBytes } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { db } from './db';

// Customer accounts. A customer only ever sees records linked to their own account. Earlier requests are
// linked only after they prove the email is theirs (by using a reset link sent to it), never just because
// somebody typed that email when registering.

const BCRYPT_COST = 12;
const RESET_MINUTES = 60;
const sha = (value: string) => createHash('sha256').update(value).digest('hex');

export async function registerCustomer(input: { name: string; email: string; password: string; locale: string }): Promise<string | null> {
  const email = input.email.toLowerCase().trim();
  const passwordHash = await bcrypt.hash(input.password, BCRYPT_COST);
  try {
    const user = await db.user.create({
      data: { email, name: input.name, role: 'CUSTOMER', passwordHash, profile: { create: { preferredLocale: input.locale } } },
      select: { id: true },
    });
    return user.id;
  } catch (error) {
    // The email is taken.
    if (typeof error === 'object' && error !== null && 'code' in error && error.code === 'P2002') return null;
    throw error;
  }
}

/** A one-time token for a customer, or null when there is no such active customer. Staff passwords are reset by an administrator. */
export async function createResetToken(email: string, now = new Date()): Promise<{ token: string; name: string } | null> {
  const user = await db.user.findUnique({ where: { email: email.toLowerCase().trim() }, select: { id: true, name: true, role: true, isActive: true } });
  if (!user || !user.isActive || user.role !== 'CUSTOMER') return null;
  const token = randomBytes(32).toString('base64url');
  await db.$transaction([
    // Only the newest link works.
    db.passwordResetToken.updateMany({ where: { userId: user.id, usedAt: null }, data: { usedAt: now } }),
    db.passwordResetToken.create({ data: { userId: user.id, tokenHash: sha(token), expiresAt: new Date(now.getTime() + RESET_MINUTES * 60_000) } }),
  ]);
  return { token, name: user.name };
}

export async function resetPassword(token: string, password: string, now = new Date()): Promise<boolean> {
  const passwordHash = await bcrypt.hash(password, BCRYPT_COST);
  return db.$transaction(async (tx) => {
    const row = await tx.passwordResetToken.findUnique({ where: { tokenHash: sha(token) }, include: { user: { select: { id: true, email: true, role: true, isActive: true } } } });
    if (!row || row.usedAt || row.expiresAt <= now || !row.user.isActive || row.user.role !== 'CUSTOMER') return false;
    // The condition makes the link work once even if it is submitted twice together.
    const claimed = await tx.passwordResetToken.updateMany({ where: { id: row.id, usedAt: null }, data: { usedAt: now } });
    if (claimed.count !== 1) return false;
    await tx.user.update({ where: { id: row.userId }, data: { passwordHash, sessionVersion: { increment: 1 } } });
    // They received the link, so the address is theirs: bring in what was sent with it before.
    const match = { userId: null, email: { equals: row.user.email, mode: 'insensitive' as const } };
    await tx.booking.updateMany({ where: match, data: { userId: row.userId } });
    await tx.inquiry.updateMany({ where: match, data: { userId: row.userId } });
    return true;
  });
}

/** Everything a signed-in customer may see: their own records, without staff notes or draft quotations. */
export async function customerRecords(userId: string) {
  const [profile, bookings, inquiries] = await Promise.all([
    db.customerProfile.findUnique({ where: { userId }, select: { phone: true, country: true } }),
    db.booking.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 50,
      select: {
        id: true,
        reference: true,
        status: true,
        packageTitle: true,
        adults: true,
        children: true,
        travelStart: true,
        travelEnd: true,
        agreedAmount: true,
        agreedCurrency: true,
        amountPaid: true,
        quotations: {
          where: { status: { in: ['SENT', 'ACCEPTED'] } },
          orderBy: { createdAt: 'desc' },
          select: { id: true, reference: true, status: true, amount: true, currency: true, validUntil: true, details: true },
        },
        payments: { where: { voidedAt: null }, orderBy: { paidOn: 'asc' }, select: { reference: true, kind: true, amount: true, currency: true, paidOn: true } },
      },
    }),
    db.inquiry.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 50,
      select: { id: true, reference: true, status: true, subject: true, createdAt: true },
    }),
  ]);
  return { profile, bookings, inquiries };
}

export async function updateProfile(userId: string, input: { name: string; phone: string | null; country: string | null }) {
  const profile = { phone: input.phone, country: input.country };
  await db.user.update({ where: { id: userId }, data: { name: input.name, profile: { upsert: { create: profile, update: profile } } } });
}

/** False when the current password is wrong. Signs every device out. */
export async function changePassword(userId: string, current: string, next: string): Promise<boolean> {
  const user = await db.user.findUnique({ where: { id: userId }, select: { passwordHash: true } });
  if (!user || !(await bcrypt.compare(current, user.passwordHash))) return false;
  await db.user.update({ where: { id: userId }, data: { passwordHash: await bcrypt.hash(next, BCRYPT_COST), sessionVersion: { increment: 1 } } });
  return true;
}
