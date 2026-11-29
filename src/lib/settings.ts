import 'server-only';
import { unstable_cache } from 'next/cache';
import { z } from 'zod';
import { db } from './db';

// Company details live in the database (WebsiteSetting), one row per group, edited in Admin › Settings.
// Empty values mean "not provided yet": the site hides that contact option instead of showing a fake one.

const text = (max: number) => z.string().trim().max(max).default('');
const url = z
  .string()
  .trim()
  .max(300)
  .refine((v) => v === '' || /^https:\/\/[^\s]+$/.test(v), 'Use a full link starting with https://')
  .default('');

export const CURRENCIES = ['USD', 'EUR', 'GBP', 'TZS'] as const;
export const SITE_LOCALES = ['en', 'fr', 'de', 'es'] as const;

export const companySchema = z.object({
  name: text(120),
  tagline: text(160),
  phone: text(40),
  // Digits with country code, e.g. 255712345678. Used to build the wa.me link.
  whatsapp: z
    .string()
    .trim()
    .transform((v) => v.replace(/[^\d]/g, ''))
    .refine((v) => v === '' || (v.length >= 9 && v.length <= 15), 'Enter the number with country code, digits only')
    .default(''),
  email: z.union([z.literal(''), z.email('Enter a valid email address')]).default(''),
  // Where booking and price requests go, and where customers answer about them.
  bookingEmail: z.union([z.literal(''), z.email('Enter a valid email address')]).default(''),
  address: text(300),
  openingHours: text(160),
});

export const socialSchema = z.object({
  instagram: url,
  facebook: url,
  tiktok: url,
  youtube: url,
  x: url,
  tripadvisor: url,
});

export const commerceSchema = z.object({
  defaultCurrency: z.enum(CURRENCIES).default('USD'),
  enabledCurrencies: z.array(z.enum(CURRENCIES)).min(1, 'Keep at least one currency').default([...CURRENCIES]),
});

export const siteSchema = z.object({
  enabledLocales: z
    .array(z.enum(SITE_LOCALES))
    .refine((v) => v.includes('en'), 'English is the default language and stays on')
    .default([...SITE_LOCALES]),
  // Staff addresses that get "new inquiry / new booking request" emails.
  notifyEmails: z.array(z.email()).max(10).default([]),
});

export const SETTING_SCHEMAS = {
  company: companySchema,
  social: socialSchema,
  commerce: commerceSchema,
  site: siteSchema,
} as const;

export type SettingKey = keyof typeof SETTING_SCHEMAS;
export type Settings = { [K in SettingKey]: z.infer<(typeof SETTING_SCHEMAS)[K]> };

const COMPANY_DEFAULTS = { name: 'Go Away Tours & Travel', tagline: 'Go where you feel most alive' };

function parseGroup<K extends SettingKey>(key: K, raw: unknown): Settings[K] {
  const base = key === 'company' ? { ...COMPANY_DEFAULTS, ...(raw as object | undefined) } : (raw ?? {});
  const parsed = SETTING_SCHEMAS[key].safeParse(base);
  // A damaged row falls back to defaults rather than breaking every page.
  return (parsed.success ? parsed.data : SETTING_SCHEMAS[key].parse(key === 'company' ? COMPANY_DEFAULTS : {})) as Settings[K];
}

async function loadSettings(): Promise<Settings> {
  const rows = await db.websiteSetting.findMany();
  const byKey = new Map(rows.map((r) => [r.key, r.value as unknown]));
  return {
    company: parseGroup('company', byKey.get('company')),
    social: parseGroup('social', byKey.get('social')),
    commerce: parseGroup('commerce', byKey.get('commerce')),
    site: parseGroup('site', byKey.get('site')),
  };
}

export const SETTINGS_TAG = 'settings';

/** Cached site-wide settings. Call `updateTag(SETTINGS_TAG)` after saving. */
export const getSettings = unstable_cache(loadSettings, ['website-settings'], { tags: [SETTINGS_TAG] });

export async function saveSettingGroup<K extends SettingKey>(key: K, value: Settings[K], userId: string) {
  await db.websiteSetting.upsert({
    where: { key },
    create: { key, value, updatedById: userId },
    update: { value, updatedById: userId },
  });
}

/** wa.me link for the configured business number, or null when none is set. */
export function whatsappLink(settings: Settings, message?: string): string | null {
  if (!settings.company.whatsapp) return null;
  const q = message ? `?text=${encodeURIComponent(message)}` : '';
  return `https://wa.me/${settings.company.whatsapp}${q}`;
}

export function emailIsConfigured() {
  return Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);
}
