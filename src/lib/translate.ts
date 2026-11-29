import 'server-only';
import { db } from './db';
import { can } from './permissions';
import type { Actor } from './requests';
import type { Entity, Field } from './content/types';

// Trip and page text in other languages. Staff type it in; nothing is machine translated. Visitors only see
// a translation after it is ticked as checked, and the English text otherwise. Names of places and people
// stay as they are.

export const TRANSLATABLE = {
  tourPackage: ['title', 'summary', 'description', 'highlights', 'included', 'excluded', 'priceNote'],
  itineraryDay: ['title', 'description', 'activities', 'accommodation', 'meals', 'travelTime'],
  packageOptionalActivity: ['name', 'description'],
  destination: ['summary', 'description', 'attractions', 'bestTimeToVisit'],
  faq: ['question', 'answer', 'category'],
  travelGuide: ['title', 'excerpt', 'body', 'category'],
  teamMember: ['roleTitle', 'bio'],
} as const;

export type TranslatableType = keyof typeof TRANSLATABLE;
export const TRANSLATION_LOCALES = ['fr', 'de', 'es'] as const;
export type TranslationLocale = (typeof TRANSLATION_LOCALES)[number];

export const isTranslationLocale = (value: string): value is TranslationLocale => (TRANSLATION_LOCALES as readonly string[]).includes(value);

/** The fields of an editable record that can be written in another language. */
export function translatableFields(entity: Entity): Field[] {
  const names: readonly string[] = TRANSLATABLE[entity.model as TranslatableType] ?? [];
  return entity.fields.filter((field) => names.includes(field.name));
}

/** The rows with their checked translations laid over the English. Unknown or English locales change nothing. */
export async function translate<T extends { id: string }>(locale: string, type: TranslatableType, rows: T[]): Promise<T[]> {
  if (!isTranslationLocale(locale) || rows.length === 0) return rows;
  const found = await db.translation.findMany({
    where: { entityType: type, locale, isReviewed: true, entityId: { in: rows.map((r) => r.id) } },
    select: { entityId: true, field: true, value: true },
  });
  if (found.length === 0) return rows;
  const allowed: readonly string[] = TRANSLATABLE[type];
  return rows.map((row) => {
    const copy: Record<string, unknown> = { ...row };
    for (const t of found) {
      // Only fields this query actually read, and only ones on the list.
      if (t.entityId !== row.id || !allowed.includes(t.field) || !(t.field in copy) || !t.value.trim()) continue;
      copy[t.field] = Array.isArray(copy[t.field]) ? t.value.split('\n').map((l) => l.trim()).filter(Boolean) : t.value;
    }
    return copy as T;
  });
}

export async function saveTranslations(
  actor: Actor,
  entity: Entity,
  id: string,
  locale: TranslationLocale,
  values: Record<string, string>,
  reviewed: boolean,
): Promise<{ ok: boolean; message: string }> {
  if (!can(actor.role, entity.permission)) return { ok: false, message: 'Your role cannot change this.' };
  const fields = translatableFields(entity);
  if (fields.length === 0) return { ok: false, message: 'This has no text to translate.' };
  const table = (db as unknown as Record<string, { findUnique(args: object): Promise<unknown> }>)[entity.model];
  if (!(await table.findUnique({ where: { id } }))) return { ok: false, message: 'This record no longer exists.' };
  for (const field of fields) {
    if ((values[field.name] ?? '').length > 30000) return { ok: false, message: `${field.label} is too long.` };
  }

  await db.$transaction(async (tx) => {
    for (const field of fields) {
      const value = (values[field.name] ?? '').replace(/\r\n/g, '\n').trim();
      const key = { entityType: entity.model, entityId: id, locale, field: field.name };
      if (!value) await tx.translation.deleteMany({ where: key });
      else await tx.translation.upsert({ where: { entityType_entityId_locale_field: key }, create: { ...key, value, isReviewed: reviewed }, update: { value, isReviewed: reviewed } });
    }
    await tx.auditLog.create({ data: { userId: actor.id, action: 'content.translate', entity: entity.model, entityId: id, meta: { locale, reviewed } } });
  });
  return { ok: true, message: reviewed ? 'Saved. Visitors now see it.' : 'Saved as a draft. Visitors still see English.' };
}
