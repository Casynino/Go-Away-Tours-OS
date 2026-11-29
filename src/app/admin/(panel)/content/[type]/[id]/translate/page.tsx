import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PageHeader } from '@/components/admin/PageHeader';
import { TranslationForm } from '@/components/admin/content/ContentForm';
import { BackLink } from '@/components/admin/requests/parts';
import { requireStaff } from '@/lib/auth';
import { delegate, formValues } from '@/lib/content/engine';
import { entityFor } from '@/lib/content/entities';
import { db } from '@/lib/db';
import { LOCALE_LABELS } from '@/lib/locales';
import { isTranslationLocale, translatableFields } from '@/lib/translate';

export const metadata: Metadata = { title: 'Translate' };

export default async function TranslatePage({ params, searchParams }: { params: Promise<{ type: string; id: string }>; searchParams: Promise<{ locale?: string }> }) {
  const { type, id } = await params;
  const entity = entityFor(type);
  const locale = String((await searchParams).locale ?? '');
  if (!entity || !isTranslationLocale(locale)) notFound();
  await requireStaff(entity.permission);
  const row = await delegate(entity).findUnique({ where: { id } });
  const fields = translatableFields(entity);
  if (!row || fields.length === 0) notFound();

  const english = formValues(entity, row);
  const saved = await db.translation.findMany({ where: { entityType: entity.model, entityId: id, locale } });
  const rows = fields
    // Nothing to translate where there is no English.
    .filter((field) => String(english[field.name]).trim())
    .map((field) => ({
      name: field.name,
      label: field.label.replace(/ \(optional\)/, ''),
      english: String(english[field.name]),
      value: saved.find((t) => t.field === field.name)?.value ?? '',
      long: field.kind === 'long' || field.kind === 'lines',
    }));
  const language = LOCALE_LABELS[locale];

  return (
    <>
      <BackLink href={`/admin/content/${entity.key}/${id}`} label="Back" />
      <PageHeader eyebrow={`Translate ${entity.singular}`} title={language} intro="Type the text yourself or paste a translation you have checked. Keep one line per item in lists." />
      <TranslationForm type={entity.key} id={id} locale={locale} language={language} rows={rows} reviewed={saved.length > 0 && saved.every((t) => t.isReviewed)} />
    </>
  );
}
