import Link from 'next/link';
import { randomUUID } from 'node:crypto';
import type { Booking, Currency, Payment, Quotation } from '@prisma/client';
import { cn } from '@/lib/cn';
import { formatDate } from '@/lib/format';
import { money, today } from '@/lib/money';
import { PAYMENT_METHOD_LABELS, QUOTATION_STATUS_LABELS } from '@/lib/request-status';
import { PaymentForm, QuotationButtons, QuotationForm, VoidPaymentForm } from './MoneyForms';
import { Card, StatusBadge, type Tone } from './parts';

type Props = {
  booking: Booking & { quotations: Quotation[]; payments: Array<Payment & { recordedBy: { name: string } | null }> };
  currencies: Currency[];
  defaultCurrency: Currency;
  canRecord: boolean;
  className?: string;
};

const QUOTE_TONES: Record<Quotation['status'], Tone> = { DRAFT: 'new', SENT: 'working', ACCEPTED: 'good', DECLINED: 'off', EXPIRED: 'off' };

export function MoneyCard({ booking, currencies, defaultCurrency, canRecord, className }: Props) {
  const { agreedAmount: agreed, agreedCurrency: currency, amountPaid: paid } = booking;
  const balance = agreed ? agreed.minus(paid) : null;
  const finished = booking.status === 'CANCELLED' || booking.status === 'COMPLETED';
  const canPay = booking.status !== 'CANCELLED' && Boolean(balance?.gt(0));
  const canRefund = paid.gt(0);

  return (
    <Card title="Price and payments" className={className}>
      {agreed && currency ? (
        <dl className="grid grid-cols-3 gap-3 text-center">
          {[
            ['Agreed price', money(agreed, currency)],
            ['Received', money(paid, currency)],
            ['Still owed', booking.status === 'CANCELLED' ? 'Cancelled' : money(balance!, currency)],
          ].map(([label, value]) => (
            <div key={label} className="rounded-[10px] border hairline px-2 py-3">
              <dt className="text-xs text-mist">{label}</dt>
              <dd className="mt-1 break-words font-semibold tabular-nums text-paper">{value}</dd>
            </div>
          ))}
        </dl>
      ) : (
        <p className="text-sm text-mist">No price agreed yet. Write a quotation, send it, then press &quot;Customer accepted&quot;.</p>
      )}

      <h3 className="mt-6 text-sm font-semibold text-sand">Quotations</h3>
      {booking.quotations.length === 0 && <p className="mt-1 text-sm text-mist">None yet.</p>}
      <ul className="divide-y divide-mist/10">
        {booking.quotations.map((q) => (
          <li key={q.id} className="py-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm text-paper">
                <span className="font-semibold tabular-nums">{money(q.amount, q.currency)}</span>
                <span className="ml-2 text-xs text-mist">{q.reference}{q.validUntil ? ` · valid until ${formatDate(q.validUntil, 'en')}` : ''}</span>
              </p>
              <StatusBadge label={QUOTATION_STATUS_LABELS[q.status]} tone={QUOTE_TONES[q.status]} />
            </div>
            {q.details && <p className="mt-1 whitespace-pre-wrap break-words text-sm text-mist">{q.details}</p>}
            <QuotationButtons bookingId={booking.id} quotationId={q.id} status={q.status} />
          </li>
        ))}
      </ul>
      {!finished && <QuotationForm bookingId={booking.id} currencies={currencies} currency={currency ?? defaultCurrency} />}

      <h3 className="mt-6 border-t hairline pt-5 text-sm font-semibold text-sand">Payments</h3>
      {booking.payments.length === 0 && <p className="mt-1 text-sm text-mist">No money recorded.</p>}
      <ul className="divide-y divide-mist/10">
        {booking.payments.map((p) => (
          <li key={p.id} className="py-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className={cn('text-sm tabular-nums text-paper', p.voidedAt && 'text-mist line-through')}>
                <span className="font-semibold">{p.kind === 'REFUND' ? '− ' : ''}{money(p.amount, p.currency)}</span>
                <span className="ml-2 text-xs text-mist">{p.kind === 'REFUND' ? 'Refund' : 'Payment'} · {PAYMENT_METHOD_LABELS[p.method]} · {formatDate(p.paidOn, 'en')}</span>
              </p>
              <Link href={`/admin/bookings/${booking.id}/receipts/${p.id}`} className="inline-flex min-h-9 items-center text-xs font-semibold text-sun">Receipt {p.reference}</Link>
            </div>
            <p className="text-xs text-mist">
              {p.recordedBy ? `Recorded by ${p.recordedBy.name}` : ''}{p.externalRef ? ` · Transaction ${p.externalRef}` : ''}{p.note ? ` · ${p.note}` : ''}
            </p>
            {p.voidedAt ? <p className="text-xs text-danger-soft">Cancelled: {p.voidReason}</p> : canRecord && <VoidPaymentForm bookingId={booking.id} paymentId={p.id} />}
          </li>
        ))}
      </ul>
      {canRecord && currency && (canPay || canRefund) && (
        // A new key after each save, so the same form cannot record money twice.
        <PaymentForm bookingId={booking.id} currency={currency} requestKey={randomUUID()} today={today()} canPay={canPay} canRefund={canRefund} />
      )}
      {!canRecord && <p className="mt-3 text-xs text-mist">A manager records the money.</p>}
    </Card>
  );
}
