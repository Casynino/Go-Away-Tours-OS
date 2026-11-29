import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { PageHeader } from '@/components/admin/PageHeader';
import { MoneyCard } from '@/components/admin/requests/MoneyCard';
import { AssignForm, LogForm, StatusForm } from '@/components/admin/requests/RequestForms';
import { BackLink, Card, ContactCard, Facts, formatDateTime, logTitle, StatusBadge, Timeline, travellerText, Written, type TimelineEntry } from '@/components/admin/requests/parts';
import { bookingTone } from '@/components/admin/requests/tones';
import { requireStaff } from '@/lib/auth';
import { db } from '@/lib/db';
import { ACCOMMODATION_TIER_LABELS, formatDate, formatDateRange, TRAVEL_STYLE_LABELS } from '@/lib/format';
import { LOCALE_LABELS } from '@/lib/locales';
import { can, ROLE_LABELS } from '@/lib/permissions';
import { BOOKING_MOVES, BOOKING_STATUS_LABELS } from '@/lib/request-status';
import { listAssignees, requestScope } from '@/lib/requests';
import { getSettings } from '@/lib/settings';

export const metadata: Metadata = { title: 'Booking request' };

export default async function BookingPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireStaff('dashboard.view');
  const scope = requestScope(user, 'booking');
  if (!scope) redirect('/admin?denied=1');

  const { id } = await params;
  const booking = await db.booking.findFirst({
    where: { id, ...scope },
    include: {
      assignedTo: { select: { name: true } },
      availability: { select: { startDate: true, endDate: true, spotsTotal: true, spotsBooked: true, isOpen: true } },
      statusHistory: { include: { changedBy: { select: { name: true } } } },
      payments: { orderBy: { createdAt: 'asc' }, include: { recordedBy: { select: { name: true } } } },
      quotations: { orderBy: { createdAt: 'desc' } },
      communications: { include: { author: { select: { name: true } } } },
    },
  });
  // Someone else's request looks the same as one that does not exist.
  if (!booking) notFound();

  const canAssign = can(user.role, 'staff.assign');
  const [settings, people] = await Promise.all([getSettings(), canAssign ? listAssignees('booking') : []]);

  const history: TimelineEntry[] = [
    // The first row of the status history repeats the "request received" entry below.
    ...booking.statusHistory
      .filter((h) => h.fromStatus !== null)
      .map((h) => ({ id: h.id, at: h.createdAt, title: `${BOOKING_STATUS_LABELS[h.fromStatus!]} to ${BOOKING_STATUS_LABELS[h.toStatus]}`, body: h.note, by: h.changedBy?.name ?? null })),
    ...booking.communications.map((c) => ({ id: c.id, at: c.createdAt, title: c.subject || logTitle(c.channel, c.direction), body: c.body, by: c.author?.name ?? null })),
  ];

  const slot = booking.availability;

  return (
    <>
      <BackLink href="/admin/bookings" label="All bookings" />
      <PageHeader
        eyebrow={`${booking.kind === 'QUOTATION_REQUEST' ? 'Price request' : 'Booking request'} · ${booking.reference}`}
        title={booking.fullName}
        intro={`Received ${formatDateTime(booking.createdAt)}`}
        action={<StatusBadge label={BOOKING_STATUS_LABELS[booking.status]} tone={bookingTone(booking.status)} />}
      />

      <div className="grid grid-cols-1 items-start gap-3 lg:gap-5 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <div className="grid gap-3 max-lg:contents lg:order-last lg:gap-5">
          <ContactCard className="max-lg:order-2" name={booking.fullName} email={booking.email} phone={booking.phone} reference={booking.reference} company={settings.company.name} />
          <Card title="Status" className="max-lg:order-3">
            <StatusForm kind="booking" id={booking.id} from={booking.status} moves={BOOKING_MOVES[booking.status].filter((to) => can(user.role, 'payments.record') || (to !== 'DEPOSIT_PAID' && to !== 'FULLY_PAID')).map((value) => ({ value, label: BOOKING_STATUS_LABELS[value] }))} />
            <p className="mt-4 border-t hairline pt-3 text-xs text-mist">A booking can be marked paid only when the payments are recorded below.</p>
          </Card>
          <Card title="Who handles it" className="max-lg:order-5">
            {canAssign ? (
              <AssignForm kind="booking" id={booking.id} assigneeId={booking.assignedToId} people={people.map((p) => ({ value: p.id, label: `${p.name} (${ROLE_LABELS[p.role]})` }))} />
            ) : (
              <p className="text-sm text-sand">{booking.assignedTo?.name ?? 'Not assigned'}</p>
            )}
          </Card>
        </div>

        <div className="grid gap-3 max-lg:contents lg:gap-5">
          <Card title="The request" className="max-lg:order-1">
            <Facts
              rows={[
                ['Trip', booking.packageTitle],
                ['Travellers', travellerText(booking.adults, booking.children)],
                ['Travel dates', booking.travelStart ? formatDateRange(booking.travelStart, booking.travelEnd ?? booking.travelStart, 'en') : 'Not given'],
                ['Flexible dates', booking.datesFlexible ? 'Yes' : null],
                ['Departure', slot ? `${formatDate(slot.startDate, 'en')}${slot.spotsTotal === null ? '' : ` · ${slot.spotsBooked} of ${slot.spotsTotal} seats booked`}${slot.isOpen ? '' : ' · closed'}` : null],
                ['Travel style', booking.travelStyle ? TRAVEL_STYLE_LABELS[booking.travelStyle] : null],
                ['Accommodation', booking.accommodationTier ? ACCOMMODATION_TIER_LABELS[booking.accommodationTier] : null],
                ['Country', booking.country],
                ['Language used', LOCALE_LABELS[booking.locale as keyof typeof LOCALE_LABELS] ?? booking.locale],
                ['Confirmed on', booking.confirmedAt ? formatDateTime(booking.confirmedAt) : null],
                ['Cancelled on', booking.cancelledAt ? formatDateTime(booking.cancelledAt) : null],
              ]}
            />
            <Written label="What the customer wrote" text={booking.requirements} />
            <Written label="Reason for cancelling" text={booking.cancelReason} />
          </Card>
          <MoneyCard className="max-lg:order-4" booking={booking} currencies={settings.commerce.enabledCurrencies} defaultCurrency={settings.commerce.defaultCurrency} canRecord={can(user.role, 'payments.record')} />
          <Card title="History" className="max-lg:order-6">
            <LogForm kind="booking" id={booking.id} />
            <Timeline entries={history} />
          </Card>
        </div>
      </div>
    </>
  );
}
