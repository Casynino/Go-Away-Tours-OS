import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Plus, Search } from 'lucide-react';
import { PageHeader } from '@/components/admin/PageHeader';
import { RecordList } from '@/components/admin/content/RecordList';
import { BackLink } from '@/components/admin/requests/parts';
import { buttonClass } from '@/components/ui/Button';
import { requireStaff } from '@/lib/auth';
import { delegate } from '@/lib/content/engine';
import { entityFor } from '@/lib/content/entities';

export const metadata: Metadata = { title: 'Website' };

export default async function ContentList({ params, searchParams }: { params: Promise<{ type: string }>; searchParams: Promise<{ q?: string }> }) {
  const entity = entityFor((await params).type);
  // Lists that belong to a record are shown on that record's page.
  if (!entity || entity.parent) notFound();
  await requireStaff(entity.permission);
  const q = String((await searchParams).q ?? '').trim().slice(0, 80);
  const where = q && entity.search ? { OR: entity.search.map((field) => ({ [field]: { contains: q, mode: 'insensitive' } })) } : {};
  const rows = await delegate(entity).findMany({ where, orderBy: entity.orderBy, take: 500 });

  return (
    <>
      <BackLink href="/admin/content" label="Website" />
      <PageHeader
        title={entity.title}
        intro={entity.intro}
        action={
          <Link href={`/admin/content/${entity.key}/new`} className={buttonClass('primary')}>
            <Plus aria-hidden className="size-4" /> Add {entity.singular}
          </Link>
        }
      />
      {entity.search && (
        <form role="search" className="relative mb-4 max-w-sm">
          <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-mist" />
          <input type="search" name="q" defaultValue={q} maxLength={80} placeholder="Search" aria-label="Search" className="field !pl-9" />
        </form>
      )}
      <RecordList entity={entity} rows={rows} empty={q ? 'Nothing matches that search.' : 'Nothing added yet.'} />
    </>
  );
}
