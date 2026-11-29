import type { Metadata } from 'next';
import type { BookingStatus, Prisma } from '@prisma/client';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Plus } from 'lucide-react';
import { PageHeader } from '@/components/admin/PageHeader';
import { ListControls, Pager, RequestList, travellerText } from '@/components/admin/requests/parts';
import { listQuery, PAGE_SIZE } from '@/components/admin/requests/query';
import { buttonClass } from '@/components/ui/Button';
import { bookingTone } from '@/components/admin/requests/tones';
import { requireStaff } from '@/lib/auth';
import { db } from '@/lib/db';
import { formatDateRange } from '@/lib/format';
import { money } from '@/lib/money';
import { can } from '@/lib/permissions';
import { BOOKING_STATUS_LABELS } from '@/lib/request-status';
import { requestScope } from '@/lib/requests';

export const metadata: Metadata = { title: 'Bookings' };

const OPEN: BookingStatus[] = ['NEW_INQUIRY', 'QUOTATION_REQUESTED', 'QUOTATION_SENT', 'AWAITING_CONFIRMATION'];
const VIEWS = {
  open: { label: 'Open', where: { status: { in: OPEN } } },
  unassigned: { label: 'Unassigned', where: { status: { in: OPEN }, assignedToId: null } },
  confirmed: { label: 'Confirmed', where: { status: { in: ['CONFIRMED', 'DEPOSIT_PAID', 'FULLY_PAID'] } } },
  done: { label: 'Finished', where: { status: { in: ['COMPLETED', 'CANCELLED'] } } },
  all: { label: 'All', where: {} },
} satisfies Record<string, { label: string; where: Prisma.BookingWhereInput }>;
type View = keyof typeof VIEWS;

export default async function BookingsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const user = await requireStaff('dashboard.view');
  const scope = requestScope(user, 'booking');
  if (!scope) redirect('/admin?denied=1');

  const keys = (Object.keys(VIEWS) as View[]).filter((key) => key !== 'unassigned' || can(user.role, 'staff.assign'));
  const { view, q, page } = listQuery(await searchParams, keys);
  const search: Prisma.BookingWhereInput = q
    ? { OR: (['reference', 'fullName', 'email', 'packageTitle'] as const).map((field) => ({ [field]: { contains: q, mode: 'insensitive' as const } })) }
    : {};
  // The scope is always one of the AND parts, so no view or search can widen it.
  const whereFor = (key: View): Prisma.BookingWhereInput => ({ AND: [scope, VIEWS[key].where, search] });

  const [counts, rows] = await Promise.all([
    Promise.all(keys.map((key) => db.booking.count({ where: whereFor(key) }))),
    db.booking.findMany({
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
      <PageHeader
        eyebrow="Requests"
        title="Bookings"
        intro="Booking and price requests. Nothing is confirmed until you confirm it."
        action={
          <Link href="/admin/bookings/new" className={buttonClass('primary')}>
            <Plus aria-hidden className="size-4" /> Add booking
          </Link>
        }
      />
      <ListControls path="/admin/bookings" views={views} view={view} q={q} />
      <RequestList
        path="/admin/bookings"
        empty={q ? 'Nothing matches that search.' : 'No booking requests here.'}
        rows={rows.map((b) => ({
          id: b.id,
          name: b.fullName,
          reference: b.reference,
          about: b.packageTitle,
          facts: [travellerText(b.adults, b.children), b.travelStart ? formatDateRange(b.travelStart, b.travelEnd ?? b.travelStart, 'en') : 'Dates not given'].filter(Boolean) as string[],
          assignee: b.assignedTo?.name ?? null,
          received: b.createdAt,
          badge: { label: BOOKING_STATUS_LABELS[b.status], tone: bookingTone(b.status) },
          money:
            b.agreedAmount && b.agreedCurrency
              ? { text: `${money(b.amountPaid, b.agreedCurrency)} of ${money(b.agreedAmount, b.agreedCurrency)}`, share: b.agreedAmount.gt(0) ? Math.min(100, b.amountPaid.div(b.agreedAmount).times(100).toNumber()) : 0 }
              : null,
        }))}
      />
      <Pager path="/admin/bookings" view={view} q={q} page={page} pages={Math.ceil(total / PAGE_SIZE)} />
    </>
  );
}
