'use server';

import { BookingKind, BookingStatus, Currency, InquiryStatus, PaymentKind, PaymentMethod, QuotationStatus } from '@prisma/client';
import { revalidatePath } from 'next/cache';
import { redirect, RedirectType } from 'next/navigation';
import { z } from 'zod';
import type { FormState } from '@/components/ui/form';
import { requireStaff } from '@/lib/auth';
import { convertInquiry, createQuotation, emailQuotation, recordPayment, setQuotationStatus, today, voidPayment } from '@/lib/money';
import { LOG_CHANNELS, REQUEST_PATHS, type RequestKind } from '@/lib/request-status';
import { addRequestLog, assignRequest, changeBookingStatus, changeInquiryStatus, createManualBooking, type Outcome } from '@/lib/requests';
import { emailField, formErrors, PERSON_NAME } from '@/lib/validation';
import { SITE_LOCALES } from '@/lib/settings';

// Staff actions on booking requests and inquiries. Each one signs the person in again; what they may touch
// is checked in src/lib/requests.ts against the record itself.

const idField = z.string().min(1).max(40);
const kindField = z.enum(['booking', 'inquiry']);
const noteField = z
  .string()
  .trim()
  .max(2000, 'Keep the note under 2000 characters')
  .transform((value) => value || null);

const text = (fd: FormData, name: string) => {
  const value = fd.get(name);
  return typeof value === 'string' ? value : '';
};

const MISSING: FormState = { ok: false, message: 'Something was missing. Reload the page and try again.' };

function finish(kind: RequestKind, id: string, outcome: Outcome): FormState {
  if (outcome.ok) {
    revalidatePath(`${REQUEST_PATHS[kind]}/${id}`);
    revalidatePath(REQUEST_PATHS[kind]);
    revalidatePath('/admin');
  }
  return outcome;
}

export async function updateBookingStatus(_prev: FormState, fd: FormData): Promise<FormState> {
  const user = await requireStaff('dashboard.view');
  const parsed = z
    .object({ id: idField, from: z.enum(BookingStatus), to: z.enum(BookingStatus, 'Choose the new status'), note: noteField })
    .safeParse({ id: text(fd, 'id'), from: text(fd, 'from'), to: text(fd, 'to'), note: text(fd, 'note') });
  if (!parsed.success) return formErrors(parsed.error);
  const outcome = await changeBookingStatus(user, { ...parsed.data, customerAgreed: fd.get('customerAgreed') === 'on' });
  return finish('booking', parsed.data.id, outcome);
}

export async function updateInquiryStatus(_prev: FormState, fd: FormData): Promise<FormState> {
  const user = await requireStaff('dashboard.view');
  const parsed = z
    .object({ id: idField, from: z.enum(InquiryStatus), to: z.enum(InquiryStatus, 'Choose the new status'), note: noteField })
    .safeParse({ id: text(fd, 'id'), from: text(fd, 'from'), to: text(fd, 'to'), note: text(fd, 'note') });
  if (!parsed.success) return formErrors(parsed.error);
  return finish('inquiry', parsed.data.id, await changeInquiryStatus(user, parsed.data));
}

export async function updateAssignee(_prev: FormState, fd: FormData): Promise<FormState> {
  const user = await requireStaff('staff.assign');
  const parsed = z
    .object({ id: idField, kind: kindField, assigneeId: z.string().max(40) })
    .safeParse({ id: text(fd, 'id'), kind: text(fd, 'kind'), assigneeId: text(fd, 'assigneeId') });
  if (!parsed.success) return MISSING;
  const { id, kind, assigneeId } = parsed.data;
  return finish(kind, id, await assignRequest(user, kind, id, assigneeId || null));
}

export async function saveRequestLog(_prev: FormState, fd: FormData): Promise<FormState> {
  const user = await requireStaff('dashboard.view');
  const parsed = z
    .object({
      id: idField,
      kind: kindField,
      channel: z.enum(LOG_CHANNELS, 'Choose what this was'),
      direction: z.enum(['OUTBOUND', 'INBOUND']),
      body: z.string().trim().min(2, 'Write what happened').max(4000, 'Keep it under 4000 characters'),
    })
    .safeParse({ id: text(fd, 'id'), kind: text(fd, 'kind'), channel: text(fd, 'channel'), direction: text(fd, 'direction') || 'OUTBOUND', body: text(fd, 'body') });
  if (!parsed.success) return formErrors(parsed.error);
  const { id, kind, ...entry } = parsed.data;
  return finish(kind, id, await addRequestLog(user, kind, id, entry));
}

// ── Quotations and money (rules in src/lib/money.ts) ──

const optional = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Keep it under ${max} characters`)
    .transform((value) => value || null);

export async function addQuotation(_prev: FormState, fd: FormData): Promise<FormState> {
  const user = await requireStaff('dashboard.view');
  const parsed = z
    .object({
      bookingId: idField,
      amount: z.string().trim().min(1, 'Enter the price').max(20),
      currency: z.enum(Currency, 'Choose the currency'),
      validUntil: z.union([z.literal(''), z.iso.date('Enter a valid date')]).transform((value) => value || null),
      details: optional(4000),
    })
    .safeParse({ bookingId: text(fd, 'bookingId'), amount: text(fd, 'amount'), currency: text(fd, 'currency'), validUntil: text(fd, 'validUntil'), details: text(fd, 'details') });
  if (!parsed.success) return formErrors(parsed.error);
  return finish('booking', parsed.data.bookingId, await createQuotation(user, parsed.data));
}

export async function updateQuotation(_prev: FormState, fd: FormData): Promise<FormState> {
  const user = await requireStaff('dashboard.view');
  const parsed = z
    .object({ bookingId: idField, quotationId: idField, step: z.union([z.literal('EMAIL'), z.enum(QuotationStatus)]) })
    .safeParse({ bookingId: text(fd, 'bookingId'), quotationId: text(fd, 'quotationId'), step: text(fd, 'step') });
  if (!parsed.success) return MISSING;
  const { quotationId, step } = parsed.data;
  const outcome = step === 'EMAIL' ? await emailQuotation(user, quotationId) : await setQuotationStatus(user, quotationId, step);
  return finish('booking', parsed.data.bookingId, outcome);
}

export async function savePayment(_prev: FormState, fd: FormData): Promise<FormState> {
  const user = await requireStaff('payments.record');
  const parsed = z
    .object({
      bookingId: idField,
      kind: z.enum(PaymentKind),
      amount: z.string().trim().min(1, 'Enter the amount').max(20),
      method: z.enum(PaymentMethod, 'Choose how it was paid'),
      paidOn: z.iso.date('Enter the date'),
      externalRef: optional(80),
      note: optional(500),
      requestKey: z.uuid(),
    })
    .safeParse(Object.fromEntries(['bookingId', 'kind', 'amount', 'method', 'paidOn', 'externalRef', 'note', 'requestKey'].map((name) => [name, text(fd, name)])));
  if (!parsed.success) return formErrors(parsed.error);
  return finish('booking', parsed.data.bookingId, await recordPayment(user, parsed.data));
}

export async function cancelPayment(_prev: FormState, fd: FormData): Promise<FormState> {
  const user = await requireStaff('payments.record');
  const parsed = z
    .object({ bookingId: idField, paymentId: idField, reason: z.string().trim().min(3, 'Write why this entry is wrong').max(500) })
    .safeParse({ bookingId: text(fd, 'bookingId'), paymentId: text(fd, 'paymentId'), reason: text(fd, 'reason') });
  if (!parsed.success) return formErrors(parsed.error);
  return finish('booking', parsed.data.bookingId, await voidPayment(user, parsed.data.paymentId, parsed.data.reason));
}

export async function makeBooking(_prev: FormState, fd: FormData): Promise<FormState> {
  const user = await requireStaff('dashboard.view');
  const parsed = z.object({ inquiryId: idField, packageId: z.string().min(1, 'Choose the trip').max(40) }).safeParse({ inquiryId: text(fd, 'inquiryId'), packageId: text(fd, 'packageId') });
  if (!parsed.success) return formErrors(parsed.error);
  const outcome = await convertInquiry(user, parsed.data.inquiryId, parsed.data.packageId);
  if (!outcome.ok || !outcome.bookingId) return { ok: false, message: outcome.message };
  finish('inquiry', parsed.data.inquiryId, outcome);
  revalidatePath(REQUEST_PATHS.booking);
  redirect(`${REQUEST_PATHS.booking}/${outcome.bookingId}`);
}

const count = (min: number, max: number) =>
  z
    .string()
    .trim()
    .regex(/^\d{1,2}$/, 'Enter a number')
    .transform(Number)
    .refine((n) => n >= min && n <= max, `From ${min} to ${max}`);
const someDay = z.union([z.literal(''), z.iso.date('Enter a valid date')]).transform((value) => value || null);

const manualSchema = z.object({
  packageId: z.string().min(1, 'Choose the trip').max(40),
  availabilityId: z.string().max(40).transform((v) => v || null),
  fullName: z.string().trim().min(2, 'Enter the name').max(120).regex(PERSON_NAME, 'Letters only'),
  email: z.union([z.literal(''), emailField]).transform((v) => v || null),
  phone: z
    .string()
    .trim()
    .max(32)
    .regex(/^(\+?[0-9\s().\-/]{6,32})?$/, 'Enter a phone number')
    .transform((v) => v || null),
  country: optional(80),
  adults: count(1, 50),
  children: count(0, 30),
  travelStart: someDay,
  travelEnd: someDay,
  kind: z.enum(BookingKind),
  channel: z.enum(['WHATSAPP', 'PHONE', 'EMAIL', 'IN_PERSON']),
  requirements: optional(3000),
  locale: z.enum(SITE_LOCALES),
  requestKey: z.uuid(),
});

export async function addBooking(_prev: FormState, fd: FormData): Promise<FormState> {
  const user = await requireStaff('dashboard.view');
  const parsed = manualSchema.safeParse(Object.fromEntries(Object.keys(manualSchema.shape).map((name) => [name, text(fd, name)])));
  if (!parsed.success) return formErrors(parsed.error);
  const outcome = await createManualBooking(user, parsed.data, today());
  if (!outcome.ok || !outcome.bookingId) {
    return { ok: false, message: outcome.message, errors: outcome.field ? { [outcome.field]: outcome.message } : undefined };
  }
  revalidatePath(REQUEST_PATHS.booking);
  revalidatePath('/admin');
  // Back goes to the list, not to the filled form.
  redirect(`${REQUEST_PATHS.booking}/${outcome.bookingId}`, RedirectType.replace);
}
