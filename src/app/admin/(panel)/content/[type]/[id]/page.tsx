import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ExternalLink, Plus } from 'lucide-react';
import { PageHeader } from '@/components/admin/PageHeader';
import { ContentForm, DeleteContent } from '@/components/admin/content/ContentForm';
import { RecordList } from '@/components/admin/content/RecordList';
import { editorExtras } from '@/components/admin/content/editor';
import { BackLink } from '@/components/admin/requests/parts';
import { buttonClass } from '@/components/ui/Button';
import { requireStaff } from '@/lib/auth';
import { delegate, formValues, loadOptions } from '@/lib/content/engine';
import { ENTITIES, entityFor } from '@/lib/content/entities';
import { db } from '@/lib/db';
import { LOCALE_LABELS } from '@/lib/locales';
import { translatableFields, TRANSLATION_LOCALES } from '@/lib/translate';

export const metadata: Metadata = { title: 'Edit' };

/** Where a published record can be seen on the website. */
const PUBLIC_PATHS: Partial<Record<string, string>> = { trips: '/tours', destinations: '/destinations', guides: '/travel-guide' };

export default async function EditRecord({ params, searchParams }: { params: Promise<{ type: string; id: string }>; searchParams: Promise<{ added?: string }> }) {
  const { type, id } = await params;
  const entity = entityFor(type);
  if (!entity) notFound();
  await requireStaff(entity.permission);
  const row = await delegate(entity).findUnique({ where: { id } });
  if (!row) notFound();

  const parentId = entity.parent ? String(row[entity.parent.field]) : null;
  const values = formValues(entity, row);
  if (entity.key === 'trips') {
    const links = await db.packageDestination.findMany({ where: { packageId: id }, orderBy: { sortOrder: 'asc' }, select: { destinationId: true } });
    values.destinations = links.map((link) => link.destinationId);
  }
  const children = await Promise.all(
    (entity.children ?? []).map(async (key) => {
      const child = ENTITIES[key];
      return { child, rows: await delegate(child).findMany({ where: { [child.parent!.field]: id }, orderBy: child.orderBy }) };
    }),
  );
  const translations = await db.translation.findMany({ where: { entityType: entity.model, entityId: id }, select: { locale: true, isReviewed: true } });
  const started = new Set(translations.map((t) => t.locale));
  const shown = new Set(translations.filter((t) => t.isReviewed).map((t) => t.locale));
  const publicPath = row.status === 'PUBLISHED' && PUBLIC_PATHS[entity.key] ? `${PUBLIC_PATHS[entity.key]}/${row.slug}` : null;
  const back = entity.parent ? `/admin/content/${entity.parent.key}/${parentId}` : `/admin/content/${entity.key}`;
  const title = String(row.title || row.name || row.question || row.travelerName || `Edit ${entity.singular}`);

  return (
    <>
      <BackLink href={back} label={entity.parent ? 'Back' : entity.title} />
      <PageHeader
        eyebrow={entity.singular}
        title={entity.key === 'itinerary' ? `Day ${row.dayNumber}` : title}
        action={
          publicPath && (
            <Link href={publicPath} target="_blank" className={buttonClass('secondary')}>
              <ExternalLink aria-hidden className="size-4" /> See it on the website
            </Link>
          )
        }
      />
      {(await searchParams).added && <p role="status" className="panel mb-4 p-4 text-sm text-success">Added.{entity.children ? ' Now fill in the lists below the form.' : ''}</p>}

      {translatableFields(entity).length > 0 && (
        <p className="mb-4 flex flex-wrap items-center gap-x-4 text-sm text-mist">
          Other languages:
          {TRANSLATION_LOCALES.map((locale) => (
            <Link key={locale} href={`/admin/content/${entity.key}/${id}/translate?locale=${locale}`} className="inline-flex min-h-11 items-center gap-1.5 font-semibold text-sun">
              {LOCALE_LABELS[locale]}
              <span className="font-normal text-mist">{shown.has(locale) ? '(shown)' : started.has(locale) ? '(draft)' : '(English shown)'}</span>
            </Link>
          ))}
        </p>
      )}

      <ContentForm type={entity.key} id={id} parentId={parentId} fields={entity.fields} values={values} options={await loadOptions(entity)} {...editorExtras()} submitLabel="Save" />

      {children.map(({ child, rows }) => (
        <section key={child.key} id={child.key} className="mt-9 scroll-mt-20" aria-labelledby={`${child.key}-title`}>
          <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 id={`${child.key}-title`} className="text-paper">
                {child.title}
                {child.key === 'itinerary' && <span className="ml-3 text-base text-mist">{rows.length} of {String(row.durationDays)} days</span>}
              </h2>
              <p className="text-sm text-mist">{child.intro}</p>
            </div>
            <Link href={`/admin/content/${child.key}/new?parent=${id}`} className={buttonClass('secondary', 'sm')}>
              <Plus aria-hidden className="size-4" /> Add {child.singular}
            </Link>
          </div>
          <RecordList entity={child} rows={rows} empty="Nothing added yet." />
        </section>
      ))}

      {entity.canDelete && <DeleteContent type={entity.key} id={id} parentId={parentId} singular={entity.singular} />}
    </>
  );
}
