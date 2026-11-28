import 'server-only';
import { cache } from 'react';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import bcrypt from 'bcryptjs';
import type { Role } from '@prisma/client';
import { db } from './db';
import { can, isStaffRole, type Permission } from './permissions';
import {
  CUSTOMER_SESSION_DAYS,
  SESSION_COOKIE,
  STAFF_SESSION_HOURS,
  signSession,
  verifySession,
} from './session';

const BCRYPT_COST = 12;
// Compared against when the email is unknown, so both cases take the same time.
const DUMMY_HASH = '$2b$12$j5BcQfz1cMJ/MbGTFkwoIen3pHttpTSfJVHHVkRLa/dNTxryyIJx.';

export type CurrentUser = { id: string; email: string; name: string; role: Role };

export function hashPassword(password: string) {
  return bcrypt.hash(password, BCRYPT_COST);
}

/** Checks an email and password. Returns the user only when both are right and the account is active. */
export async function verifyCredentials(email: string, password: string): Promise<CurrentUser | null> {
  const user = await db.user.findUnique({ where: { email: email.toLowerCase().trim() } });
  const ok = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !ok || !user.isActive) return null;
  return { id: user.id, email: user.email, name: user.name, role: user.role };
}

export async function startSession(userId: string) {
  const user = await db.user.update({
    where: { id: userId },
    data: { lastLoginAt: new Date() },
    select: { id: true, role: true, sessionVersion: true },
  });
  const maxAge = isStaffRole(user.role) ? STAFF_SESSION_HOURS * 3600 : CUSTOMER_SESSION_DAYS * 86400;
  const token = await signSession({ userId: user.id, version: user.sessionVersion }, maxAge);
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge,
  });
}

export async function endSession() {
  (await cookies()).delete(SESSION_COOKIE);
}

/** The signed-in user for this request, checked against the database every time. */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const session = await verifySession(token);
  if (!session) return null;
  const user = await db.user.findUnique({
    where: { id: session.userId },
    select: { id: true, email: true, name: true, role: true, isActive: true, sessionVersion: true },
  });
  if (!user || !user.isActive || user.sessionVersion !== session.version) return null;
  return { id: user.id, email: user.email, name: user.name, role: user.role };
});

/** For staff pages and actions. Sends visitors to the staff sign-in, and staff without the permission back to the dashboard. */
export async function requireStaff(permission?: Permission): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user || !isStaffRole(user.role)) redirect('/admin/login');
  if (permission && !can(user.role, permission)) redirect('/admin?denied=1');
  return user;
}
