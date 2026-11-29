import type { Metadata } from 'next';
import type { InquiryStatus, Prisma } from '@prisma/client';
import { redirect } from 'next/navigation';
import { PageHeader } from '@/components/admin/PageHeader';
import { ListControls, Pager, RequestList, travellerText } from '@/components/admin/requests/parts';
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
      <ListControls path="/admin/inquiries" views={views} view={view} q={q} />
      <RequestList
        path="/admin/inquiries"
        empty={q ? 'Nothing matches that search.' : 'No inquiries here.'}
        rows={rows.map((i) => ({
          id: i.id,
          name: i.fullName,
          reference: i.reference,
          about: i.subject || INQUIRY_TYPE_LABELS[i.type],
          facts: [INQUIRY_TYPE_LABELS[i.type], travellerText(i.adults, i.children)].filter(Boolean) as string[],
          assignee: i.assignedTo?.name ?? null,
          received: i.createdAt,
          badge: { label: INQUIRY_STATUS_LABELS[i.status], tone: inquiryTone(i.status) },
        }))}
      />
      <Pager path="/admin/inquiries" view={view} q={q} page={page} pages={Math.ceil(total / PAGE_SIZE)} />
    </>
  );
}
