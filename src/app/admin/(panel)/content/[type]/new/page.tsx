import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PageHeader } from '@/components/admin/PageHeader';
import { ContentForm } from '@/components/admin/content/ContentForm';
import { editorExtras } from '@/components/admin/content/editor';
import { BackLink } from '@/components/admin/requests/parts';
import { requireStaff } from '@/lib/auth';
import { delegate, formValues, loadOptions } from '@/lib/content/engine';
import { ENTITIES, entityFor } from '@/lib/content/entities';

export const metadata: Metadata = { title: 'Add' };

export default async function NewRecord({ params, searchParams }: { params: Promise<{ type: string }>; searchParams: Promise<{ parent?: string }> }) {
  const entity = entityFor((await params).type);
  if (!entity) notFound();
  await requireStaff(entity.permission);

  let parentId: string | null = null;
  const values = formValues(entity, null);
  if (entity.parent) {
    parentId = String((await searchParams).parent ?? '');
    const parent = parentId ? await delegate(ENTITIES[entity.parent.key]).findUnique({ where: { id: parentId } }) : null;
    if (!parent) notFound();
    // Offer the first day that has no entry yet.
    if (entity.key === 'itinerary') {
      const used = new Set((await delegate(entity).findMany({ where: { packageId: parentId } })).map((row) => row.dayNumber));
      let next = 1;
      while (used.has(next)) next += 1;
      values.dayNumber = String(next);
    }
  }

  const back = entity.parent ? `/admin/content/${entity.parent.key}/${parentId}` : `/admin/content/${entity.key}`;
  return (
    <>
      <BackLink href={back} label="Back" />
      <PageHeader title={`Add ${entity.singular}`} intro={entity.intro} />
      <ContentForm type={entity.key} id={null} parentId={parentId} fields={entity.fields} values={values} options={await loadOptions(entity)} {...editorExtras()} submitLabel={`Add ${entity.singular}`} />
    </>
  );
}
