import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { Logo } from '@/components/brand/Logo';
import { PrintButton } from '@/components/admin/requests/MoneyForms';
import { BackLink } from '@/components/admin/requests/parts';
import { requireStaff } from '@/lib/auth';
import { db } from '@/lib/db';
import { formatDate } from '@/lib/format';
import { money } from '@/lib/money';
import { PAYMENT_METHOD_LABELS } from '@/lib/request-status';
import { requestScope } from '@/lib/requests';
import { getSettings } from '@/lib/settings';

export const metadata: Metadata = { title: 'Receipt' };

export default async function ReceiptPage({ params }: { params: Promise<{ id: string; paymentId: string }> }) {
  const user = await requireStaff('dashboard.view');
  const scope = requestScope(user, 'booking');
  if (!scope) redirect('/admin?denied=1');

  const { id, paymentId } = await params;
  const payment = await db.payment.findFirst({
    where: { id: paymentId, bookingId: id, booking: scope },
    include: { booking: { include: { payments: { where: { voidedAt: null } } } }, recordedBy: { select: { name: true } } },
  });
  if (!payment) notFound();
  const { company } = await getSettings();
  const booking = payment.booking;

  // Totals as they stood when this receipt was written, so a reprint reads the same.
  const upTo = booking.payments.filter((p) => p.createdAt <= payment.createdAt);
  const received = upTo.reduce((sum, p) => (p.kind === 'REFUND' ? sum.minus(p.amount) : sum.plus(p.amount)), payment.amount.minus(payment.amount));
  const refund = payment.kind === 'REFUND';

  const rows: Array<[string, string]> = [
    [refund ? 'Returned to' : 'Received from', booking.fullName],
    ['Booking', booking.reference],
    ['Trip', booking.packageTitle],
    ['Date', formatDate(payment.paidOn, 'en', 'long')],
    ['Method', PAYMENT_METHOD_LABELS[payment.method]],
    ...(payment.externalRef ? ([['Transaction number', payment.externalRef]] as Array<[string, string]>) : []),
  ];
  const totals: Array<[string, string]> =
    booking.agreedAmount && !payment.voidedAt
      ? [
          ['Agreed price', money(booking.agreedAmount, payment.currency)],
          ['Received so far', money(received, payment.currency)],
          ['Still owed', money(booking.agreedAmount.minus(received), payment.currency)],
        ]
      : [];

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <BackLink href={`/admin/bookings/${id}`} label={`Booking ${booking.reference}`} />
        <PrintButton />
      </div>
      <article className="mx-auto max-w-2xl rounded-[14px] bg-paper p-6 text-ink sm:p-10 print:max-w-none print:rounded-none print:p-0">
        <header className="flex flex-wrap items-start justify-between gap-4 border-b border-ink/15 pb-5">
          <div className="rounded-[10px] bg-teal p-3 [print-color-adjust:exact]">
            <Logo className="h-14 w-auto" />
          </div>
          <div className="text-right text-sm">
            <p className="font-semibold">{company.name}</p>
            {[company.address, company.phone, company.bookingEmail || company.email].filter(Boolean).map((line) => <p key={line} className="max-w-64 text-ink/70">{line}</p>)}
          </div>
        </header>

        <div className="mt-6 flex flex-wrap items-baseline justify-between gap-2">
          <h1 className="text-3xl !text-ink">{refund ? 'Refund receipt' : 'Payment receipt'}</h1>
          <p className="font-semibold tabular-nums">{payment.reference}</p>
        </div>
        {payment.voidedAt && (
          <p className="mt-4 rounded-[10px] border-2 border-[#b3361b] p-3 font-bold text-[#b3361b]">
            CANCELLED: this receipt is not valid. {payment.voidReason}
          </p>
        )}
        <p className="mt-6 text-4xl font-semibold tabular-nums">{money(payment.amount, payment.currency)}</p>

        <dl className="mt-6 divide-y divide-ink/10 border-y border-ink/10">
          {[...rows, ...totals].map(([label, value]) => (
            <div key={label} className="flex justify-between gap-6 py-2.5 text-sm">
              <dt className="text-ink/65">{label}</dt>
              <dd className="text-right font-medium">{value}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-6 text-sm text-ink/65">Recorded by {payment.recordedBy?.name ?? company.name} on {formatDate(payment.createdAt, 'en', 'long')}.</p>
      </article>
    </>
  );
}
