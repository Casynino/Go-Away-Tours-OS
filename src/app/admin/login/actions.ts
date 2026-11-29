'use server';

import { redirect, RedirectType } from 'next/navigation';
import { z } from 'zod';
import type { FormState } from '@/components/ui/form';
import { audit } from '@/lib/audit';
import { endSession, getCurrentUser, startSession, verifyCredentials } from '@/lib/auth';
import { isStaffRole } from '@/lib/permissions';
import { clearRateLimit, clientIp, rateLimit } from '@/lib/rate-limit';
import { emailField, formErrors } from '@/lib/validation';

const schema = z.object({
  email: emailField,
  password: z.string().min(1, 'Enter your password').max(200),
});

export async function staffLogin(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = schema.safeParse({ email: formData.get('email'), password: formData.get('password') });
  if (!parsed.success) return formErrors(parsed.error);
  const { email, password } = parsed.data;

  const ip = await clientIp();
  const ipKey = `login:ip:${ip}`;
  const accountKey = `login:acct:${email}`;
  const [ipOk, accountOk] = await Promise.all([rateLimit(ipKey, 20, 15 * 60), rateLimit(accountKey, 6, 15 * 60)]);
  if (!ipOk || !accountOk) {
    return { ok: false, message: 'Too many attempts. Please wait 15 minutes and try again.' };
  }

  const user = await verifyCredentials(email, password);
  // Same answer for a wrong password, an unknown email and a customer account.
  if (!user || !isStaffRole(user.role)) {
    // The email is handed back so the person does not have to retype it.
    return { ok: false, message: 'That email and password do not match a staff account.', values: { email } };
  }

  await clearRateLimit(accountKey);
  await startSession(user.id);
  await audit(user.id, 'staff.login', 'User', user.id);
  // Replaces the sign-in page in history, so Back never bounces off it.
  redirect('/admin', RedirectType.replace);
}

export async function staffLogout() {
  const user = await getCurrentUser();
  await endSession();
  if (user) await audit(user.id, 'staff.logout', 'User', user.id);
  redirect('/admin/login', RedirectType.replace);
}
