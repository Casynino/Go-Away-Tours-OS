import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ChevronRight } from 'lucide-react';
import { PageHeader } from '@/components/admin/PageHeader';
import { requireStaff } from '@/lib/auth';
import { delegate } from '@/lib/content/engine';
import { ENTITIES } from '@/lib/content/entities';
import { can } from '@/lib/permissions';

export const metadata: Metadata = { title: 'Website' };

export default async function ContentHub() {
  const user = await requireStaff('dashboard.view');
  const sections = Object.values(ENTITIES).filter((entity) => !entity.parent && can(user.role, entity.permission));
  if (sections.length === 0) redirect('/admin?denied=1');
  const counts = await Promise.all(sections.map((entity) => delegate(entity).count({})));

  return (
    <>
      <PageHeader eyebrow="Website" title="What visitors read" intro="Changes appear on the website as soon as you save them." />
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {sections.map((entity, i) => (
          <li key={entity.key}>
            <Link href={`/admin/content/${entity.key}`} className="panel flex h-full items-center gap-3 p-5 transition-colors hover:border-mist/40">
              <span className="min-w-0 flex-1">
                <span className="flex items-baseline gap-2">
                  <span className="text-xl font-semibold text-paper">{entity.title}</span>
                  <span className="text-sm tabular-nums text-mist">{counts[i]}</span>
                </span>
                <span className="mt-1 block text-sm text-mist">{entity.intro}</span>
              </span>
              <ChevronRight aria-hidden className="size-5 shrink-0 text-mist" />
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
