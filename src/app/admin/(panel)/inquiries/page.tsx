import type { Metadata } from 'next';
import type { InquiryStatus, Prisma } from '@prisma/client';
import { redirect } from 'next/navigation';
import { PageHeader } from '@/components/admin/PageHeader';
import { DataTable, TwoLines } from '@/components/admin/DataTable';
import { formatDateTime, ListControls, Pager, StatusBadge, travellerText } from '@/components/admin/requests/parts';
import { listQuery, PAGE_SIZE } from '@/components/admin/requests/query';
import { inquiryTone } from '@/components/admin/requests/tones';
import { requireStaff } from '@/lib/auth';
import { db } from '@/lib/db';
import { can } from '@/lib/permissions';
import { INQUIRY_STATUS_LABELS, INQUIRY_TYPE_LABELS } from '@/lib/request-status';
import { requestScope } from '@/lib/requests';

export const metadata: Metadata = { title: 'Inquiries' };

const OPEN: InquiryStatus[] = ['NEW', 'IN_PROGRESS', 'QUOTED', 'AWAITING_CUSTOMER'];
const VIEWS = {
  open: { label: 'Open', where: { status: { in: OPEN } } },
  new: { label: 'New', where: { status: 'NEW' } },
  unassigned: { label: 'Unassigned', where: { status: { in: OPEN }, assignedToId: null } },
  done: { label: 'Finished', where: { status: { in: ['CONVERTED', 'CLOSED'] } } },
  all: { label: 'All', where: {} },
} satisfies Record<string, { label: string; where: Prisma.InquiryWhereInput }>;
type View = keyof typeof VIEWS;

export default async function InquiriesPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const user = await requireStaff('dashboard.view');
  const scope = requestScope(user, 'inquiry');
  if (!scope) redirect('/admin?denied=1');

  const keys = (Object.keys(VIEWS) as View[]).filter((key) => key !== 'unassigned' || can(user.role, 'staff.assign'));
  const { view, q, page } = listQuery(await searchParams, keys);
  const search: Prisma.InquiryWhereInput = q
    ? { OR: (['reference', 'fullName', 'email', 'subject'] as const).map((field) => ({ [field]: { contains: q, mode: 'insensitive' as const } })) }
    : {};
  // The scope is always one of the AND parts, so no view or search can widen it.
  const whereFor = (key: View): Prisma.InquiryWhereInput => ({ AND: [scope, VIEWS[key].where, search] });

  const [counts, rows] = await Promise.all([
    Promise.all(keys.map((key) => db.inquiry.count({ where: whereFor(key) }))),
    db.inquiry.findMany({
      where: whereFor(view),
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      include: { assignedTo: { select: { name: true } } },
    }),
  ]);
  const views = keys.map((key, i) => ({ key, label: VIEWS[key].label, count: counts[i] }));
  const total = counts[keys.indexOf(view)];

  return (
    <>
      <PageHeader eyebrow="Requests" title="Inquiries" intro="Messages and custom trip plans from the website." />
      <section aria-label="Inquiry list" className="panel overflow-hidden">
        <ListControls path="/admin/inquiries" views={views} view={view} q={q} />
        <DataTable
          caption="Inquiries"
          empty={q ? 'Nothing matches that search.' : 'No inquiries here.'}
          columns={[
            { key: 'who', label: 'Customer', phone: 'title' },
            { key: 'about', label: 'About', phone: 'wide' },
            { key: 'people', label: 'Travellers', from: 'xl' },
            { key: 'received', label: 'Received' },
            { key: 'assigned', label: 'Assigned to', from: 'lg' },
            { key: 'status', label: 'Status', phone: 'end', align: 'right' },
          ]}
          rows={rows.map((i) => ({
            id: i.id,
            href: `/admin/inquiries/${i.id}`,
            cells: {
              who: <TwoLines main={i.fullName} sub={<span className="tabular-nums">{i.reference}</span>} />,
              about: (
                <>
                  <span className="line-clamp-2 break-words text-sand">{i.subject || INQUIRY_TYPE_LABELS[i.type]}</span>
                  <span className="block text-xs text-mist">{INQUIRY_TYPE_LABELS[i.type]}</span>
                </>
              ),
              people: <span className="text-sand">{travellerText(i.adults, i.children) ?? <span className="text-mist">Not given</span>}</span>,
              received: <span className="text-xs text-mist">{formatDateTime(i.createdAt)}</span>,
              assigned: i.assignedTo ? <span className="text-sand">{i.assignedTo.name}</span> : <span className="text-xs text-mist">Nobody</span>,
              status: <StatusBadge label={INQUIRY_STATUS_LABELS[i.status]} tone={inquiryTone(i.status)} />,
            },
          }))}
        />
      </section>
      <Pager path="/admin/inquiries" view={view} q={q} page={page} pages={Math.ceil(total / PAGE_SIZE)} />
    </>
  );
}
