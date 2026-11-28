'use server';

import { randomBytes } from 'node:crypto';
import { hasLocale } from 'next-intl';
import { getTranslations } from 'next-intl/server';
import { routing } from '@/i18n/routing';
import { db } from '@/lib/db';
import { clientIp, rateLimit } from '@/lib/rate-limit';
import { emailField } from '@/lib/validation';
import type { FormState } from '@/components/ui/form';

/**
 * Adds an address to the newsletter list. The answer is the same whether the address is new, already
 * subscribed or unsubscribed earlier, so the form never reveals who is on the list.
 */
export async function subscribeToNewsletter(_prev: FormState, formData: FormData): Promise<FormState> {
  const rawLocale = String(formData.get('locale') ?? '');
  const locale = hasLocale(routing.locales, rawLocale) ? rawLocale : routing.defaultLocale;
  const t = await getTranslations({ locale, namespace: 'home.newsletter' });

  // Honeypot: a real visitor never sees or fills this field. Pretend it worked.
  if (formData.get('company_site')) return { ok: true, message: t('success') };

  const email = String(formData.get('email') ?? '').trim().slice(0, 320);
  const values = { email };

  try {
    if (!(await rateLimit(`newsletter:${await clientIp()}`, 5, 3600))) {
      return { ok: false, message: t('rateLimited'), values };
    }

    const parsed = emailField.safeParse(email);
    if (!parsed.success) return { ok: false, errors: { email: t('invalid') }, values };

    await db.newsletterSubscriber.upsert({
      where: { email: parsed.data },
      create: { email: parsed.data, locale, unsubscribeToken: randomBytes(32).toString('hex') },
      // An existing row is left exactly as it is. In particular an address that unsubscribed is NOT switched
      // back on here: this form cannot prove the owner asked, so coming back needs a confirmation link
      // sent to the address (not built yet) or a member of staff.
      update: {},
    });
  } catch (error) {
    console.error('Newsletter sign-up failed:', error instanceof Error ? error.message : 'unknown error');
    return { ok: false, message: t('error'), values };
  }

  return { ok: true, message: t('success') };
}
