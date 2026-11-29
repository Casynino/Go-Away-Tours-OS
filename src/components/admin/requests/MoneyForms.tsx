'use client';

import { useEffect, useRef, useState } from 'react';
import { Printer } from 'lucide-react';
import { addQuotation, cancelPayment, makeBooking, savePayment, updateQuotation } from '@/app/admin/(panel)/request-actions';
import { Button } from '@/components/ui/Button';
import { FormMessage, SubmitButton, TextField, useFormAction } from '@/components/ui/form';
import { PAYMENT_METHOD_LABELS } from '@/lib/request-status';

const LABEL = 'mb-1.5 block text-sm font-medium text-sand';
const SUMMARY = 'inline-flex min-h-11 cursor-pointer items-center text-sm font-semibold text-sun';

function useResetOnSuccess(ok: boolean | undefined, state: unknown) {
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (ok) ref.current?.reset();
  }, [ok, state]);
  return ref;
}

export function QuotationForm({ bookingId, currencies, currency }: { bookingId: string; currencies: string[]; currency: string }) {
  const { state, onSubmit, pending } = useFormAction(addQuotation);
  const ref = useResetOnSuccess(state.ok, state);
  return (
    <details className="mt-3">
      <summary className={SUMMARY}>Write a quotation</summary>
      <form ref={ref} onSubmit={onSubmit} className="mt-2 grid gap-4 sm:grid-cols-2" noValidate>
        <input type="hidden" name="bookingId" value={bookingId} />
        <TextField label="Total price" name="amount" inputMode="decimal" error={state.errors?.amount} />
        <div>
          <label htmlFor="currency" className={LABEL}>Currency</label>
          <select id="currency" name="currency" defaultValue={currency} className="field">
            {currencies.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <TextField label="Valid until (optional)" name="validUntil" type="date" error={state.errors?.validUntil} />
        <div className="sm:col-span-2">
          <label htmlFor="details" className={LABEL}>What the price includes (the customer sees this)</label>
          <textarea id="details" name="details" rows={4} maxLength={4000} className="field" />
        </div>
        <div className="flex flex-wrap items-center gap-4 sm:col-span-2">
          <SubmitButton pending={pending}>Save draft</SubmitButton>
          <FormMessage state={state} />
        </div>
      </form>
    </details>
  );
}

export function QuotationButtons({ bookingId, quotationId, status }: { bookingId: string; quotationId: string; status: string }) {
  const { state, onSubmit, pending } = useFormAction(updateQuotation);
  const [step, setStep] = useState('');
  const steps =
    status === 'DRAFT'
      ? [['EMAIL', 'Email to customer'], ['SENT', 'Mark as sent'], ['EXPIRED', 'Discard']]
      : status === 'SENT'
        ? [['ACCEPTED', 'Customer accepted'], ['DECLINED', 'Customer declined'], ['EMAIL', 'Email again'], ['EXPIRED', 'Withdraw']]
        : [];
  if (steps.length === 0) return <FormMessage state={state} className="mt-2" />;
  return (
    <form onSubmit={onSubmit} className="mt-3">
      <input type="hidden" name="bookingId" value={bookingId} />
      <input type="hidden" name="quotationId" value={quotationId} />
      <input type="hidden" name="step" value={step} />
      <div className="flex flex-wrap gap-2">
        {steps.map(([value, label]) => (
          <Button
            key={value}
            type="submit"
            size="sm"
            variant={value === 'ACCEPTED' ? 'primary' : value === 'EXPIRED' ? 'ghost' : 'secondary'}
            disabled={pending}
            // Written into the hidden field before the form is read.
            onClick={(e) => {
              const field = e.currentTarget.form?.elements.namedItem('step') as HTMLInputElement | null;
              if (field) field.value = value;
              setStep(value);
            }}
          >
            {label}
          </Button>
        ))}
      </div>
      <FormMessage state={state} className="mt-2" />
    </form>
  );
}

export function PaymentForm({ bookingId, currency, requestKey, today, canPay, canRefund }: { bookingId: string; currency: string; requestKey: string; today: string; canPay: boolean; canRefund: boolean }) {
  const { state, onSubmit, pending } = useFormAction(savePayment);
  const ref = useResetOnSuccess(state.ok, state);
  return (
    <details className="mt-3">
      <summary className={SUMMARY}>{canPay ? 'Record money' : 'Record a refund'}</summary>
      <form ref={ref} onSubmit={onSubmit} className="mt-2 grid gap-4 sm:grid-cols-2" noValidate>
        <input type="hidden" name="bookingId" value={bookingId} />
        <input type="hidden" name="requestKey" value={requestKey} />
        <div>
          <label htmlFor="kind" className={LABEL}>What happened?</label>
          <select id="kind" name="kind" className="field">
            {canPay && <option value="PAYMENT">We received money</option>}
            {canRefund && <option value="REFUND">We returned money (refund)</option>}
          </select>
        </div>
        <TextField label={`Amount (${currency})`} name="amount" id="pay-amount" inputMode="decimal" error={state.errors?.amount} />
        <div>
          <label htmlFor="method" className={LABEL}>How</label>
          <select id="method" name="method" className="field">
            {Object.entries(PAYMENT_METHOD_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </div>
        <TextField label="Date" name="paidOn" type="date" defaultValue={today} max={today} error={state.errors?.paidOn} />
        <TextField label="Transaction number (optional)" name="externalRef" maxLength={80} error={state.errors?.externalRef} />
        <TextField label="Note (optional)" name="note" id="pay-note" maxLength={500} error={state.errors?.note} />
        <div className="flex flex-wrap items-center gap-4 sm:col-span-2">
          <SubmitButton pending={pending}>Save</SubmitButton>
        </div>
      </form>
      <FormMessage state={state} className="mt-3" />
    </details>
  );
}

export function VoidPaymentForm({ bookingId, paymentId }: { bookingId: string; paymentId: string }) {
  const { state, onSubmit, pending } = useFormAction(cancelPayment);
  return (
    <details>
      <summary className="inline-flex min-h-9 cursor-pointer items-center text-xs text-mist hover:text-paper">Wrong entry?</summary>
      <form onSubmit={onSubmit} className="mt-1 flex flex-wrap items-end gap-2" noValidate>
        <input type="hidden" name="bookingId" value={bookingId} />
        <input type="hidden" name="paymentId" value={paymentId} />
        <TextField className="min-w-56 flex-1" label="Why is it wrong?" name="reason" id={`reason-${paymentId}`} maxLength={500} error={state.errors?.reason} />
        <SubmitButton pending={pending} variant="danger">Cancel entry</SubmitButton>
      </form>
      <FormMessage state={state} className="mt-2" />
    </details>
  );
}

export function MakeBookingForm({ inquiryId, trips, chosen }: { inquiryId: string; trips: { value: string; label: string }[]; chosen: string }) {
  const { state, onSubmit, pending } = useFormAction(makeBooking);
  return (
    <form onSubmit={onSubmit} className="grid gap-4" noValidate>
      <input type="hidden" name="inquiryId" value={inquiryId} />
      <div>
        <label htmlFor="packageId" className={LABEL}>Trip</label>
        <select id="packageId" name="packageId" defaultValue={chosen} className="field">
          <option value="" disabled>Choose a trip</option>
          {trips.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
        </select>
        {state.errors?.packageId && <p className="mt-1.5 text-sm text-danger-soft">{state.errors.packageId}</p>}
      </div>
      <FormMessage state={state} />
      <SubmitButton pending={pending} variant="secondary" className="justify-self-start">Create booking</SubmitButton>
    </form>
  );
}

export function PrintButton() {
  return (
    <Button onClick={() => window.print()}>
      <Printer aria-hidden className="size-4" /> Print or save as PDF
    </Button>
  );
}
