import 'server-only';
import { db } from './db';
import type { BookingRow, PaymentRow } from './dashboard-figures';
import { can } from './permissions';
import { requestScope, type Actor } from './requests';

/**
 * The rows behind the overview. Requests are limited to the person's own scope, and payment rows are read
 * only for roles that may see reports, so nothing on the page can show more than the role allows.
 */
export async function overviewRows(actor: Actor) {
  const bookingScope = requestScope(actor, 'booking');
  const inquiryScope = requestScope(actor, 'inquiry');
  const seesMoney = can(actor.role, 'reports.view');

  const [bookings, inquiries, payments] = await Promise.all([
    bookingScope
      ? db.booking.findMany({
          where: bookingScope,
          select: {
            id: true, status: true, createdAt: true, confirmedAt: true, travelStart: true, travelEnd: true, adults: true, children: true,
            agreedAmount: true, agreedCurrency: true, amountPaid: true, assignedToId: true, packageTitle: true, package: { select: { serviceLine: true } },
          },
        })
      : [],
    inquiryScope ? db.inquiry.findMany({ where: inquiryScope, select: { createdAt: true, status: true, assignedToId: true } }) : [],
    seesMoney
      ? db.payment.findMany({
          where: { voidedAt: null },
          select: { kind: true, amount: true, currency: true, method: true, paidOn: true, booking: { select: { assignedToId: true, package: { select: { serviceLine: true } } } } },
        })
      : [],
  ]);

  return {
    seesRequests: bookingScope !== null,
    seesMoney,
    bookings: bookings.map(({ package: trip, ...b }): BookingRow => ({ ...b, serviceLine: trip?.serviceLine ?? null })),
    inquiries,
    payments: payments.map(({ booking, ...p }): PaymentRow => ({ ...p, assignedToId: booking.assignedToId, serviceLine: booking.package?.serviceLine ?? null })),
  };
}
