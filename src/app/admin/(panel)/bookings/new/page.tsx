import type { Metadata } from 'next';
import { randomUUID } from 'node:crypto';
import { redirect } from 'next/navigation';
import { PageHeader } from '@/components/admin/PageHeader';
import { ManualBookingForm } from '@/components/admin/requests/ManualBookingForm';
import { BackLink } from '@/components/admin/requests/parts';
import { requireStaff } from '@/lib/auth';
import { db } from '@/lib/db';
import { formatDate } from '@/lib/format';
import { LOCALE_LABELS } from '@/lib/locales';
import { today } from '@/lib/money';
import { requestScope } from '@/lib/requests';
import { SITE_LOCALES } from '@/lib/settings';

export const metadata: Metadata = { title: 'Add booking' };

export default async function NewBookingPage() {
  const user = await requireStaff('dashboard.view');
  const scope = requestScope(user, 'booking');
  if (!scope) redirect('/admin?denied=1');

  const day = today();
  const trips = await db.tourPackage.findMany({
    where: { status: 'PUBLISHED', isBookable: true },
    orderBy: { title: 'asc' },
    select: {
      id: true,
      title: true,
      availability: { where: { isOpen: true, startDate: { gte: new Date(`${day}T00:00:00Z`) } }, orderBy: { startDate: 'asc' }, select: { id: true, startDate: true, spotsTotal: true, spotsBooked: true } },
    },
  });

  return (
    <>
      <BackLink href="/admin/bookings" label="All bookings" />
      <PageHeader
        eyebrow="Bookings"
        title="Add a booking"
        intro={scope.assignedToId ? 'For a customer who reached you by WhatsApp, phone or in person. It will be assigned to you.' : 'For a customer who reached you by WhatsApp, phone or in person.'}
      />
      <ManualBookingForm
        requestKey={randomUUID()}
        today={day}
        locales={SITE_LOCALES.map((code) => ({ value: code, label: LOCALE_LABELS[code] }))}
        trips={trips.map((t) => ({
          value: t.id,
          label: t.title,
          departures: t.availability.map((a) => ({
            value: a.id,
            label: `${formatDate(a.startDate, 'en')}${a.spotsTotal === null ? '' : ` · ${Math.max(a.spotsTotal - a.spotsBooked, 0)} seats free`}`,
          })),
        }))}
      />
    </>
  );
}
