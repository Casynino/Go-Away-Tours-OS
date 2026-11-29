'use server';

import { updateTag } from 'next/cache';
import { redirect, RedirectType } from 'next/navigation';
import type { FormState } from '@/components/ui/form';
import { requireStaff } from '@/lib/auth';
import { CATALOG_TAG, CONTENT_TAG } from '@/lib/catalog';
import { deleteRecord, saveRecord } from '@/lib/content/engine';
import { entityFor } from '@/lib/content/entities';
import { uploadPhoto } from '@/lib/content/upload';
import { isTranslationLocale, saveTranslations, translatableFields } from '@/lib/translate';

const text = (fd: FormData, name: string) => {
  const value = fd.get(name);
  return typeof value === 'string' && value ? value.slice(0, 60) : null;
};

/** The website reads cached copies; both are refreshed after any change. */
function refresh() {
  updateTag(CATALOG_TAG);
  updateTag(CONTENT_TAG);
}

export async function saveContent(_prev: FormState, fd: FormData): Promise<FormState> {
  const entity = entityFor(text(fd, '__type') ?? '');
  if (!entity) return { ok: false, message: 'Unknown record.' };
  const user = await requireStaff(entity.permission);

  for (const field of entity.fields) {
    if (field.kind !== 'image') continue;
    const file = fd.get(`${field.name}__file`);
    if (!(file instanceof File) || file.size === 0) continue;
    const uploaded = await uploadPhoto(file);
    if ('error' in uploaded) return { ok: false, message: uploaded.error, errors: { [field.name]: uploaded.error } };
    fd.set(field.name, uploaded.url);
  }

  const id = text(fd, '__id');
  const result = await saveRecord(user, entity, fd, { id, parentId: text(fd, '__parent') });
  if (!result.ok) return { ok: false, message: result.message, errors: result.errors };
  refresh();
  if (!id) redirect(`/admin/content/${entity.key}/${result.id}?added=1`, RedirectType.replace);
  return { ok: true, message: result.message };
}

export async function removeContent(_prev: FormState, fd: FormData): Promise<FormState> {
  const entity = entityFor(text(fd, '__type') ?? '');
  const id = text(fd, '__id');
  if (!entity || !id) return { ok: false, message: 'Unknown record.' };
  const user = await requireStaff(entity.permission);
  const result = await deleteRecord(user, entity, id);
  if (!result.ok) return { ok: false, message: result.message };
  refresh();
  const parent = text(fd, '__parent');
  redirect(entity.parent && parent ? `/admin/content/${entity.parent.key}/${parent}` : `/admin/content/${entity.key}`, RedirectType.replace);
}

export async function saveTranslation(_prev: FormState, fd: FormData): Promise<FormState> {
  const entity = entityFor(text(fd, '__type') ?? '');
  const id = text(fd, '__id');
  const locale = text(fd, '__locale') ?? '';
  if (!entity || !id || !isTranslationLocale(locale)) return { ok: false, message: 'Unknown record.' };
  const user = await requireStaff(entity.permission);
  const values = Object.fromEntries(translatableFields(entity).map((field) => [field.name, String(fd.get(field.name) ?? '')]));
  const result = await saveTranslations(user, entity, id, locale, values, fd.get('__reviewed') === 'on');
  if (result.ok) refresh();
  return result;
}
