'use server';

import { createHash } from 'node:crypto';
import { hasLocale } from 'next-intl';
import { getTranslations } from 'next-intl/server';
import { RedirectType } from 'next/navigation';
import { z } from 'zod';
import type { FormState } from '@/components/ui/form';
import { redirect } from '@/i18n/navigation';
import { routing } from '@/i18n/routing';
import { changePassword, createResetToken, registerCustomer, resetPassword, updateProfile } from '@/lib/accounts';
import { endSession, getCurrentUser, startSession, verifyCredentials } from '@/lib/auth';
import { escapeHtml, sendEmail } from '@/lib/notify';
import { clearRateLimit, clientIp, rateLimit } from '@/lib/rate-limit';
import { absoluteUrl } from '@/lib/seo';
import { emailIsConfigured } from '@/lib/settings';
import { emailField, passwordField, PERSON_NAME } from '@/lib/validation';

const text = (fd: FormData, name: string) => {
  const value = fd.get(name);
  return typeof value === 'string' ? value.slice(0, 300) : '';
};

async function context(fd: FormData) {
  const raw = text(fd, 'locale');
  const locale = hasLocale(routing.locales, raw) ? raw : routing.defaultLocale;
  const t = await getTranslations({ locale, namespace: 'account' });
  return { locale, t };
}
type T = Awaited<ReturnType<typeof context>>['t'];

const name = z.string().trim().min(2, 'name').max(120, 'name').regex(PERSON_NAME, 'name');
const optional = (max: number) => z.string().trim().max(max, 'required').transform((v) => v || null);
const phone = z.string().trim().max(32, 'phone').regex(/^(\+?[0-9\s().\-/]{6,32})?$/, 'phone').transform((v) => v || null);

function invalid(error: z.ZodError, t: T): FormState {
  const errors: Record<string, string> = {};
  for (const issue of error.issues) {
    const field = String(issue.path[0]);
    const key = field === 'email' ? 'email' : field === 'name' ? 'name' : field === 'phone' ? 'phone' : field.toLowerCase().includes('password') ? 'password' : 'required';
    errors[field] ??= t(`error.${field === 'current' ? 'required' : key}`);
  }
  return { ok: false, message: t('error.invalid'), errors };
}

const hashed = (value: string) => createHash('sha256').update(value).digest('hex').slice(0, 32);

async function limited(scope: string, perAddress: number, email?: string) {
  const ip = await clientIp();
  if (!(await rateLimit(`acct:${scope}:ip:${hashed(ip)}`, perAddress, 15 * 60))) return true;
  return email ? !(await rateLimit(`acct:${scope}:email:${hashed(email)}`, 6, 15 * 60)) : false;
}

export async function customerLogin(_prev: FormState, fd: FormData): Promise<FormState> {
  const { locale, t } = await context(fd);
  const parsed = z.object({ email: emailField, password: z.string().min(1).max(200) }).safeParse({ email: text(fd, 'email'), password: text(fd, 'password') });
  if (!parsed.success) return { ok: false, message: t('error.credentials'), values: { email: text(fd, 'email') } };
  const { email, password } = parsed.data;
  if (await limited('login', 20, email)) return { ok: false, message: t('error.rateLimited'), values: { email } };

  const user = await verifyCredentials(email, password);
  // One answer for a wrong password, an unknown email and a staff account.
  if (!user || user.role !== 'CUSTOMER') return { ok: false, message: t('error.credentials'), values: { email } };
  await clearRateLimit(`acct:login:email:${hashed(email)}`);
  await startSession(user.id);
  return redirect({ href: '/account', locale }, RedirectType.replace);
}

export async function customerRegister(_prev: FormState, fd: FormData): Promise<FormState> {
  const { locale, t } = await context(fd);
  const values = { name: text(fd, 'name'), email: text(fd, 'email') };
  const parsed = z.object({ name, email: emailField, password: passwordField }).safeParse({ ...values, password: text(fd, 'password') });
  if (!parsed.success) return { ...invalid(parsed.error, t), values };
  if (await limited('register', 8, parsed.data.email)) return { ok: false, message: t('error.rateLimited'), values };

  const id = await registerCustomer({ ...parsed.data, locale });
  if (!id) return { ok: false, message: t('error.exists'), values };
  await startSession(id);
  return redirect({ href: '/account', locale }, RedirectType.replace);
}

export async function forgotPassword(_prev: FormState, fd: FormData): Promise<FormState> {
  const { locale, t } = await context(fd);
  const parsed = z.object({ email: emailField }).safeParse({ email: text(fd, 'email') });
  if (!parsed.success) return invalid(parsed.error, t);
  // Said before looking anyone up, so it tells nothing about who has an account.
  if (!emailIsConfigured()) return { ok: false, message: t('error.noEmail') };
  if (await limited('forgot', 8, parsed.data.email)) return { ok: false, message: t('error.rateLimited') };

  const made = await createResetToken(parsed.data.email);
  if (made) {
    const link = `${absoluteUrl(locale, '/account/reset')}?token=${made.token}`;
    const subject = t('reset.mailSubject');
    const body = t('reset.mailBody');
    await sendEmail({
      to: parsed.data.email,
      subject,
      template: 'account.reset',
      text: `${body}\n\n${link}`,
      html: `<p>${escapeHtml(body)}</p><p><a href="${escapeHtml(link)}">${escapeHtml(subject)}</a></p>`,
    });
  }
  return { ok: true, message: t('done.forgot') };
}

export async function chooseNewPassword(_prev: FormState, fd: FormData): Promise<FormState> {
  const { t } = await context(fd);
  const parsed = z.object({ token: z.string().min(20).max(100), password: passwordField }).safeParse({ token: text(fd, 'token'), password: text(fd, 'password') });
  if (!parsed.success) return parsed.error.issues.some((i) => i.path[0] === 'token') ? { ok: false, message: t('error.link') } : invalid(parsed.error, t);
  if (await limited('reset', 12)) return { ok: false, message: t('error.rateLimited') };
  const done = await resetPassword(parsed.data.token, parsed.data.password);
  return done ? { ok: true, message: t('done.password') } : { ok: false, message: t('error.link') };
}

/** The signed-in customer, or a trip to the sign-in page. */
async function me(locale: Awaited<ReturnType<typeof context>>['locale']) {
  const user = await getCurrentUser();
  if (!user || user.role !== 'CUSTOMER') return redirect({ href: '/account/login', locale });
  return user;
}

export async function saveProfile(_prev: FormState, fd: FormData): Promise<FormState> {
  const { locale, t } = await context(fd);
  const user = await me(locale);
  const parsed = z.object({ name, phone, country: optional(80) }).safeParse({ name: text(fd, 'name'), phone: text(fd, 'phone'), country: text(fd, 'country') });
  if (!parsed.success) return invalid(parsed.error, t);
  await updateProfile(user.id, parsed.data);
  return { ok: true, message: t('done.saved') };
}

export async function saveNewPassword(_prev: FormState, fd: FormData): Promise<FormState> {
  const { locale, t } = await context(fd);
  const user = await me(locale);
  const parsed = z.object({ current: z.string().min(1).max(200), password: passwordField }).safeParse({ current: text(fd, 'current'), password: text(fd, 'password') });
  if (!parsed.success) return invalid(parsed.error, t);
  if (await limited('password', 12, user.email)) return { ok: false, message: t('error.rateLimited') };
  if (!(await changePassword(user.id, parsed.data.current, parsed.data.password))) return { ok: false, message: t('error.current'), errors: { current: t('error.current') } };
  // Every sign-in is ended, so this device signs in again with the new password.
  await endSession();
  return redirect({ href: '/account/login', locale }, RedirectType.replace);
}

export async function customerLogout(fd: FormData): Promise<void> {
  const { locale } = await context(fd);
  await endSession();
  redirect({ href: '/', locale }, RedirectType.replace);
}
