import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { StatusBadge, type Tone } from '@/components/admin/requests/parts';
import type { Entity } from '@/lib/content/types';
import { formatDate } from '@/lib/format';

type Row = Record<string, unknown> & { id: string };

const str = (value: unknown) => (value === null || value === undefined ? '' : String(value));

function describe(entity: Entity, row: Row): { title: string; sub: string } {
  switch (entity.key) {
    case 'itinerary':
      return { title: `Day ${str(row.dayNumber)}: ${str(row.title)}`, sub: str(row.accommodation) };
    case 'prices':
      return { title: `${str(row.currency)} ${str(row.adultPrice)} ${row.basis === 'PER_GROUP' ? 'per group' : 'per person'}`, sub: [str(row.label), str(row.seasonName)].filter(Boolean).join(' · ') };
    case 'departures':
      return { title: formatDate(row.startDate as Date, 'en'), sub: row.spotsTotal === null ? 'No seat limit' : `${str(row.spotsBooked)} of ${str(row.spotsTotal)} seats booked` };
    case 'trip-photos':
    case 'destination-photos':
      return { title: str(row.alt) || 'Photo without a description', sub: '' };
    default:
      return {
        title: str(row.title || row.name || row.question || row.travelerName),
        sub: str(row.roleTitle || row.region || row.category || row.country || (entity.key === 'trips' ? `${str(row.durationDays)} days` : '')),
      };
  }
}

function badge(row: Row): { label: string; tone: Tone } | null {
  if (typeof row.status === 'string') {
    return row.status === 'PUBLISHED' ? { label: 'Published', tone: 'good' } : row.status === 'DRAFT' ? { label: 'Draft', tone: 'new' } : { label: 'Archived', tone: 'off' };
  }
  const flag = row.isPublished ?? row.isActive ?? row.isOpen;
  if (typeof flag !== 'boolean') return null;
  return flag ? { label: 'On', tone: 'good' } : { label: 'Off', tone: 'off' };
}

export function RecordList({ entity, rows, empty }: { entity: Entity; rows: Row[]; empty: string }) {
  if (rows.length === 0) return <p className="text-sm text-mist">{empty}</p>;
  return (
    <ul className="grid grid-cols-1 gap-2 2xl:grid-cols-2">
      {rows.map((row) => {
        const { title, sub } = describe(entity, row);
        const mark = badge(row);
        const image = str(row.heroImageUrl || row.coverImageUrl || row.photoUrl || row.imageUrl || row.url);
        return (
          <li key={row.id}>
            <Link href={`/admin/content/${entity.key}/${row.id}`} className="panel flex min-h-14 items-center gap-3 p-3 transition-colors hover:border-mist/40 sm:px-4">
              {image && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={image.startsWith('/') ? `/_next/image?url=${encodeURIComponent(image)}&w=128&q=60` : image} alt="" loading="lazy" className="h-12 w-16 shrink-0 rounded-[8px] object-cover" />
              )}
              <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold text-paper">{title}</span>
                {sub && <span className="block truncate text-xs text-mist">{sub}</span>}
              </span>
              {mark && <StatusBadge {...mark} />}
              <ChevronRight aria-hidden className="size-5 shrink-0 text-mist" />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
