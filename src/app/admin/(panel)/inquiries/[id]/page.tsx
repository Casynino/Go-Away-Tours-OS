import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { PageHeader } from '@/components/admin/PageHeader';
import { MakeBookingForm } from '@/components/admin/requests/MoneyForms';
import { AssignForm, LogForm, StatusForm } from '@/components/admin/requests/RequestForms';
import { BackLink, Card, ContactCard, Facts, formatDateTime, logTitle, StatusBadge, Timeline, travellerText, Written, type TimelineEntry } from '@/components/admin/requests/parts';
import { inquiryTone } from '@/components/admin/requests/tones';
import { requireStaff } from '@/lib/auth';
import { db } from '@/lib/db';
import { ACCOMMODATION_TIER_LABELS, formatDateRange, formatPrice } from '@/lib/format';
import { LOCALE_LABELS } from '@/lib/locales';
import { can, ROLE_LABELS } from '@/lib/permissions';
import { INQUIRY_MOVES, INQUIRY_STATUS_LABELS, INQUIRY_TYPE_LABELS } from '@/lib/request-status';
import { listAssignees, requestScope } from '@/lib/requests';
import { getSettings } from '@/lib/settings';

export const metadata: Metadata = { title: 'Inquiry' };

export default async function InquiryPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireStaff('dashboard.view');
  const scope = requestScope(user, 'inquiry');
  if (!scope) redirect('/admin?denied=1');

  const { id } = await params;
  const inquiry = await db.inquiry.findFirst({
    where: { id, ...scope },
    include: {
      assignedTo: { select: { name: true } },
      package: { select: { id: true, title: true } },
      booking: { select: { id: true, reference: true } },
      communications: { include: { author: { select: { name: true } } } },
    },
  });
  // Someone else's request looks the same as one that does not exist.
  if (!inquiry) notFound();

  const canAssign = can(user.role, 'staff.assign');
  const canBook = !inquiry.bookingId && inquiry.status !== 'CLOSED' && requestScope(user, 'booking') !== null;
  const [settings, people, trips] = await Promise.all([
    getSettings(),
    canAssign ? listAssignees('inquiry') : [],
    canBook ? db.tourPackage.findMany({ where: { status: 'PUBLISHED', isBookable: true }, orderBy: { title: 'asc' }, select: { id: true, title: true } }) : [],
  ]);

  const history: TimelineEntry[] = [
    { id: 'received', at: inquiry.createdAt, title: 'Received from the website', body: null, by: null },
    ...inquiry.communications.map((c) => ({ id: c.id, at: c.createdAt, title: c.subject || logTitle(c.channel, c.direction), body: c.body, by: c.author?.name ?? null })),
  ];

  // The budget is what the customer typed, in their currency. It is never converted.
  const money = (value: { toString(): string } | null) => (value && inquiry.budgetCurrency ? formatPrice(value.toString(), inquiry.budgetCurrency, 'en') : null);
  const [low, high] = [money(inquiry.budgetMin), money(inquiry.budgetMax)];
  const budget = low && high ? `${low} to ${high}` : low ? `From ${low}` : high ? `Up to ${high}` : null;

  return (
    <>
      <BackLink href="/admin/inquiries" label="All inquiries" />
      <PageHeader
        eyebrow={`${INQUIRY_TYPE_LABELS[inquiry.type]} · ${inquiry.reference}`}
        title={inquiry.fullName}
        intro={`Received ${formatDateTime(inquiry.createdAt)}`}
        action={<StatusBadge label={INQUIRY_STATUS_LABELS[inquiry.status]} tone={inquiryTone(inquiry.status)} />}
      />

      <div className="grid grid-cols-1 items-start gap-3 lg:gap-5 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <div className="grid gap-3 max-lg:contents lg:order-last lg:gap-5">
          <ContactCard className="max-lg:order-2" name={inquiry.fullName} email={inquiry.email} phone={inquiry.phone} reference={inquiry.reference} company={settings.company.name} />
          <Card title="Status" className="max-lg:order-3">
            <StatusForm kind="inquiry" id={inquiry.id} from={inquiry.status} moves={INQUIRY_MOVES[inquiry.status].map((value) => ({ value, label: INQUIRY_STATUS_LABELS[value] }))} />
          </Card>
          {inquiry.booking && (
            <Card title="Booking" className="max-lg:order-4">
              <Link href={`/admin/bookings/${inquiry.booking.id}`} className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-sun">
                Open booking {inquiry.booking.reference}
              </Link>
            </Card>
          )}
          {canBook && (
            <Card title="Make it a booking" className="max-lg:order-4">
              <MakeBookingForm inquiryId={inquiry.id} trips={trips.map((t) => ({ value: t.id, label: t.title }))} chosen={inquiry.package?.id ?? ''} />
            </Card>
          )}
          <Card title="Who handles it" className="max-lg:order-5">
            {canAssign ? (
              <AssignForm kind="inquiry" id={inquiry.id} assigneeId={inquiry.assignedToId} people={people.map((p) => ({ value: p.id, label: `${p.name} (${ROLE_LABELS[p.role]})` }))} />
            ) : (
              <p className="text-sm text-sand">{inquiry.assignedTo?.name ?? 'Not assigned'}</p>
            )}
          </Card>
        </div>

        <div className="grid gap-3 max-lg:contents lg:gap-5">
          <Card title="The inquiry" className="max-lg:order-1">
            <Facts
              rows={[
                ['Subject', inquiry.subject],
                ['Trip', inquiry.package?.title],
                ['Places', inquiry.destinations.join(', ')],
                ['Interests', inquiry.interests.join(', ')],
                ['Travellers', travellerText(inquiry.adults, inquiry.children)],
                ['Travel dates', inquiry.travelStart ? formatDateRange(inquiry.travelStart, inquiry.travelEnd ?? inquiry.travelStart, 'en') : null],
                ['Flexible dates', inquiry.datesFlexible ? 'Yes' : null],
                ['Accommodation', inquiry.accommodationTier ? ACCOMMODATION_TIER_LABELS[inquiry.accommodationTier] : null],
                ['Budget per person', budget],
                ['Country', inquiry.country],
                ['Language used', LOCALE_LABELS[inquiry.locale as keyof typeof LOCALE_LABELS] ?? inquiry.locale],
              ]}
            />
            <Written label="What the customer wrote" text={inquiry.message} />
            <Written label="Special requirements" text={inquiry.specialRequirements} />
          </Card>
          <Card title="History" className="max-lg:order-6">
            <LogForm kind="inquiry" id={inquiry.id} />
            <Timeline entries={history} />
          </Card>
        </div>
      </div>
    </>
  );
}
