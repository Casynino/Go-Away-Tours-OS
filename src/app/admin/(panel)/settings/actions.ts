'use server';

import { updateTag } from 'next/cache';
import type { FormState } from '@/components/ui/form';
import { audit } from '@/lib/audit';
import { requireStaff } from '@/lib/auth';
import {
  commerceSchema,
  companySchema,
  saveSettingGroup,
  SETTINGS_TAG,
  siteSchema,
  socialSchema,
  type SettingKey,
  type Settings,
} from '@/lib/settings';
import { formErrors } from '@/lib/validation';

async function save<K extends SettingKey>(key: K, value: Settings[K], userId: string): Promise<FormState> {
  await saveSettingGroup(key, value, userId);
  updateTag(SETTINGS_TAG);
  await audit(userId, 'settings.update', 'WebsiteSetting', key);
  return { ok: true, message: 'Saved.' };
}

const str = (fd: FormData, name: string) => String(fd.get(name) ?? '');

export async function saveCompany(_prev: FormState, fd: FormData): Promise<FormState> {
  const user = await requireStaff('settings.manage');
  const parsed = companySchema.safeParse({
    name: str(fd, 'name'),
    tagline: str(fd, 'tagline'),
    phone: str(fd, 'phone'),
    whatsapp: str(fd, 'whatsapp'),
    email: str(fd, 'email').trim().toLowerCase(),
    bookingEmail: str(fd, 'bookingEmail').trim().toLowerCase(),
    address: str(fd, 'address'),
    openingHours: str(fd, 'openingHours'),
  });
  if (!parsed.success) return formErrors(parsed.error);
  if (!parsed.data.name) return { ok: false, message: 'Please check the highlighted fields.', errors: { name: 'The company name is required' } };
  return save('company', parsed.data, user.id);
}

export async function saveSocial(_prev: FormState, fd: FormData): Promise<FormState> {
  const user = await requireStaff('settings.manage');
  const parsed = socialSchema.safeParse({
    instagram: str(fd, 'instagram'),
    facebook: str(fd, 'facebook'),
    tiktok: str(fd, 'tiktok'),
    youtube: str(fd, 'youtube'),
    x: str(fd, 'x'),
    tripadvisor: str(fd, 'tripadvisor'),
  });
  if (!parsed.success) return formErrors(parsed.error);
  return save('social', parsed.data, user.id);
}

export async function saveCommerce(_prev: FormState, fd: FormData): Promise<FormState> {
  const user = await requireStaff('settings.manage');
  const parsed = commerceSchema.safeParse({
    defaultCurrency: str(fd, 'defaultCurrency'),
    enabledCurrencies: fd.getAll('enabledCurrencies').map(String),
  });
  if (!parsed.success) return formErrors(parsed.error, parsed.error.issues[0]?.message);
  if (!parsed.data.enabledCurrencies.includes(parsed.data.defaultCurrency)) {
    return { ok: false, message: 'The default currency must be one of the currencies you keep on.' };
  }
  return save('commerce', parsed.data, user.id);
}

export async function saveSite(_prev: FormState, fd: FormData): Promise<FormState> {
  const user = await requireStaff('settings.manage');
  const emails = str(fd, 'notifyEmails')
    .split(/[\s,;]+/)
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  const parsed = siteSchema.safeParse({
    enabledLocales: fd.getAll('enabledLocales').map(String),
    notifyEmails: [...new Set(emails)],
  });
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    const message = issue?.path[0] === 'notifyEmails' ? 'One of the notification emails is not a valid address.' : issue?.message;
    return formErrors(parsed.error, message);
  }
  return save('site', parsed.data, user.id);
}
