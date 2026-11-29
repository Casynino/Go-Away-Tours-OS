import 'server-only';
import { Prisma, type BookingStatus, type Currency, type PaymentKind, type PaymentMethod, type QuotationStatus } from '@prisma/client';
import { db } from './db';
import { TIME_ZONE } from './format';
import { quotationEmail, sendEmail } from './notify';
import { can } from './permissions';
import { REFERENCE_PREFIXES, withUniqueReference } from './references';
import { BOOKING_STATUS_LABELS, QUOTATION_MOVES, QUOTATION_STATUS_LABELS } from './request-status';
import { lockBooking, requestScope, type Actor, type Outcome, type Tx } from './requests';
import { getSettings, type Settings } from './settings';

// Quotations and money. The rules:
// - Amounts stay in the currency they were agreed in. Nothing is converted.
// - Booking.amountPaid is always the sum of the payment rows that are not voided, less refunds.
// - A payment row is never edited or deleted. A mistake is voided, with a reason.
// - A booking never keeps a "paid" status that the money no longer supports.

const Decimal = Prisma.Decimal;
const NOT_FOUND: Outcome = { ok: false, message: 'That booking was not found, or it is not assigned to you.' };
const NOT_ALLOWED: Outcome = { ok: false, message: 'Your role cannot record or cancel payments.' };

export function money(amount: Prisma.Decimal | string | number, currency: Currency) {
  const value = new Decimal(amount);
  return `${currency} ${value.toNumber().toLocaleString('en-GB', { minimumFractionDigits: value.isInteger() ? 0 : 2, maximumFractionDigits: 2 })}`;
}

/** "1500", "1,500" or "1500.50" to an exact amount above zero; null for anything else. */
export function parseAmount(input: string): Prisma.Decimal | null {
  const text = input.replace(/\s/g, '');
  const plain = /^\d{1,3}(,\d{3})+(\.\d{1,2})?$/.test(text) ? text.replace(/,/g, '') : text;
  if (!/^\d{1,10}(\.\d{1,2})?$/.test(plain)) return null;
  const value = new Decimal(plain);
  return value.gt(0) ? value : null;
}

/** Today's date in Tanzania, as yyyy-mm-dd. */
export function today(now = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: TIME_ZONE }).format(now);
}

/** Money received less money returned, ignoring voided rows. */
async function netPaid(tx: Tx, bookingId: string) {
  const sums = await tx.payment.groupBy({ by: ['kind'], where: { bookingId, voidedAt: null }, _sum: { amount: true } });
  const of = (kind: PaymentKind) => sums.find((row) => row.kind === kind)?._sum.amount ?? new Decimal(0);
  return of('PAYMENT').minus(of('REFUND'));
}

/**
 * After money or the agreed price changes: saves the new total and, if the booking claims to be paid and no
 * longer is, steps it back. It never steps a booking forward: staff do that by hand.
 */
async function settle(tx: Tx, actor: Actor, bookingId: string, why: string) {
  const booking = await tx.booking.findUniqueOrThrow({ where: { id: bookingId }, select: { status: true, agreedAmount: true } });
  const paid = await netPaid(tx, bookingId);
  const covered = booking.agreedAmount !== null && paid.gte(booking.agreedAmount);
  let next: BookingStatus | null = null;
  if (booking.status === 'FULLY_PAID' && !covered) next = paid.gt(0) ? 'DEPOSIT_PAID' : 'CONFIRMED';
  if (booking.status === 'DEPOSIT_PAID' && paid.lte(0)) next = 'CONFIRMED';

  await tx.booking.update({ where: { id: bookingId }, data: { amountPaid: paid, ...(next ? { status: next } : {}) } });
  if (next) {
    await tx.bookingStatusHistory.create({
      data: { bookingId, fromStatus: booking.status, toStatus: next, note: `${why} The status is now "${BOOKING_STATUS_LABELS[next]}".`, changedById: actor.id },
    });
  }
  return paid;
}

const note = (tx: Tx, actor: Actor, bookingId: string, body: string) =>
  tx.communicationLog.create({ data: { bookingId, channel: 'SYSTEM', direction: 'INTERNAL', body, authorId: actor.id } });

const audit = (tx: Tx, actor: Actor, action: string, entity: string, entityId: string, meta: Prisma.InputJsonValue) =>
  tx.auditLog.create({ data: { userId: actor.id, action, entity, entityId, meta } });

// ── Quotations ──

export async function createQuotation(
  actor: Actor,
  input: { bookingId: string; amount: string; currency: Currency; validUntil: string | null; details: string | null },
  now = new Date(),
): Promise<Outcome> {
  const scope = requestScope(actor, 'booking');
  if (!scope) return NOT_FOUND;
  const amount = parseAmount(input.amount);
  if (!amount) return { ok: false, message: 'Enter the price as a number above zero, with a dot for decimals.' };
  if (input.validUntil && input.validUntil < today(now)) return { ok: false, message: 'The "valid until" date has already passed.' };

  const booking = await db.booking.findFirst({ where: { id: input.bookingId, ...scope }, select: { id: true, status: true } });
  if (!booking) return NOT_FOUND;
  if (booking.status === 'CANCELLED' || booking.status === 'COMPLETED') return { ok: false, message: 'This booking is finished, so no new quotation can be added.' };

  await withUniqueReference(REFERENCE_PREFIXES.quotation, (reference) =>
    db.$transaction(async (tx) => {
      const created = await tx.quotation.create({
        data: {
          reference,
          bookingId: booking.id,
          amount,
          currency: input.currency,
          validUntil: input.validUntil ? new Date(`${input.validUntil}T00:00:00Z`) : null,
          details: input.details,
          createdById: actor.id,
        },
      });
      await note(tx, actor, booking.id, `Quotation ${reference} written: ${money(amount, input.currency)}.`);
      await audit(tx, actor, 'quotation.create', 'Quotation', created.id, { amount: amount.toString(), currency: input.currency });
    }),
  );
  return { ok: true, message: 'Quotation saved as a draft.' };
}

export async function setQuotationStatus(actor: Actor, quotationId: string, to: QuotationStatus, now = new Date()): Promise<Outcome> {
  const scope = requestScope(actor, 'booking');
  if (!scope) return NOT_FOUND;
  const found = await db.quotation.findFirst({ where: { id: quotationId, booking: scope }, select: { bookingId: true } });
  if (!found?.bookingId) return NOT_FOUND;
  const bookingId = found.bookingId;

  return db.$transaction(async (tx) => {
    await lockBooking(tx, bookingId);
    const quote = await tx.quotation.findUniqueOrThrow({
      where: { id: quotationId },
      include: { booking: { select: { status: true, agreedCurrency: true } } },
    });
    if (!QUOTATION_MOVES[quote.status].includes(to)) {
      return { ok: false, message: `This quotation is "${QUOTATION_STATUS_LABELS[quote.status]}", so that is not possible.` };
    }

    if (to === 'ACCEPTED') {
      if (quote.booking!.status === 'CANCELLED') return { ok: false, message: 'The booking is cancelled.' };
      if (quote.validUntil && quote.validUntil.toISOString().slice(0, 10) < today(now)) {
        return { ok: false, message: 'This quotation has expired. Write a new one.' };
      }
      const paid = await netPaid(tx, bookingId);
      if (!paid.isZero() && quote.booking!.agreedCurrency !== quote.currency) {
        return { ok: false, message: `Money has already been received in ${quote.booking!.agreedCurrency}, so the price must stay in that currency.` };
      }
      if (paid.gt(quote.amount)) return { ok: false, message: 'More than this price has already been received. Record a refund first.' };
      await tx.quotation.updateMany({ where: { bookingId, status: 'ACCEPTED' }, data: { status: 'EXPIRED' } });
      await tx.booking.update({ where: { id: bookingId }, data: { agreedAmount: quote.amount, agreedCurrency: quote.currency } });
    }

    await tx.quotation.update({
      where: { id: quotationId },
      data: { status: to, ...(to === 'SENT' ? { sentAt: now } : {}), ...(to === 'ACCEPTED' || to === 'DECLINED' ? { respondedAt: now } : {}) },
    });
    if (to === 'ACCEPTED') await settle(tx, actor, bookingId, 'The agreed price changed.');
    await note(tx, actor, bookingId, `Quotation ${quote.reference} (${money(quote.amount, quote.currency)}) marked "${QUOTATION_STATUS_LABELS[to]}".`);
    await audit(tx, actor, 'quotation.status', 'Quotation', quotationId, { from: quote.status, to });
    return { ok: true, message: to === 'ACCEPTED' ? `The agreed price is now ${money(quote.amount, quote.currency)}.` : `Quotation marked "${QUOTATION_STATUS_LABELS[to]}".` };
  });
}

// ── Payments ──

export type PaymentInput = {
  bookingId: string;
  kind: PaymentKind;
  amount: string;
  method: PaymentMethod;
  paidOn: string;
  externalRef: string | null;
  note: string | null;
  /** One per filled form, so a double press records the money once. */
  requestKey: string;
};

export async function recordPayment(actor: Actor, input: PaymentInput, now = new Date()): Promise<Outcome> {
  const scope = requestScope(actor, 'booking');
  if (!can(actor.role, 'payments.record') || !scope) return NOT_ALLOWED;
  const amount = parseAmount(input.amount);
  if (!amount) return { ok: false, message: 'Enter the amount as a number above zero, with a dot for decimals.' };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.paidOn) || Number.isNaN(Date.parse(`${input.paidOn}T00:00:00Z`))) return { ok: false, message: 'Enter the date of the payment.' };
  if (input.paidOn > today(now)) return { ok: false, message: 'The payment date cannot be in the future.' };

  return withUniqueReference(REFERENCE_PREFIXES.payment, (reference) =>
    db.$transaction(async (tx) => {
      await lockBooking(tx, input.bookingId);
      const booking = await tx.booking.findFirst({
        where: { id: input.bookingId, ...scope },
        select: { status: true, agreedAmount: true, agreedCurrency: true },
      });
      if (!booking) return NOT_FOUND;
      const repeat = await tx.payment.findUnique({ where: { requestKey: input.requestKey }, select: { reference: true } });
      if (repeat) return { ok: true, message: `Already saved as receipt ${repeat.reference}.` };
      if (!booking.agreedAmount || !booking.agreedCurrency) return { ok: false, message: 'Agree a price first: accept a quotation.' };

      const paid = await netPaid(tx, input.bookingId);
      if (input.kind === 'PAYMENT') {
        if (booking.status === 'CANCELLED') return { ok: false, message: 'The booking is cancelled. Only a refund can be recorded.' };
        const balance = booking.agreedAmount.minus(paid);
        if (amount.gt(balance)) return { ok: false, message: `That is more than is still owed (${money(balance, booking.agreedCurrency)}).` };
      } else if (amount.gt(paid)) {
        return { ok: false, message: `Only ${money(paid, booking.agreedCurrency)} has been received.` };
      }

      const created = await tx.payment.create({
        data: {
          reference,
          requestKey: input.requestKey,
          bookingId: input.bookingId,
          kind: input.kind,
          amount,
          currency: booking.agreedCurrency,
          method: input.method,
          paidOn: new Date(`${input.paidOn}T00:00:00Z`),
          externalRef: input.externalRef,
          note: input.note,
          recordedById: actor.id,
        },
      });
      await settle(tx, actor, input.bookingId, `${input.kind === 'REFUND' ? 'Refund' : 'Payment'} ${reference} recorded.`);
      const verb = input.kind === 'REFUND' ? 'Refund returned' : 'Payment received';
      await note(tx, actor, input.bookingId, `${verb}: ${money(amount, booking.agreedCurrency)} (receipt ${reference}).`);
      await audit(tx, actor, 'payment.record', 'Payment', created.id, { kind: input.kind, amount: amount.toString(), currency: booking.agreedCurrency });
      return { ok: true, message: `Saved. Receipt ${reference}.` };
    }),
  );
}

export async function voidPayment(actor: Actor, paymentId: string, reason: string): Promise<Outcome> {
  const scope = requestScope(actor, 'booking');
  if (!can(actor.role, 'payments.record') || !scope) return NOT_ALLOWED;
  if (reason.trim().length < 3) return { ok: false, message: 'Write why this entry is wrong.' };
  const found = await db.payment.findFirst({ where: { id: paymentId, booking: scope }, select: { bookingId: true } });
  if (!found) return NOT_FOUND;

  return db.$transaction(async (tx) => {
    await lockBooking(tx, found.bookingId);
    const payment = await tx.payment.findUniqueOrThrow({ where: { id: paymentId } });
    if (payment.voidedAt) return { ok: false, message: 'This entry is already cancelled.' };
    const after = (await netPaid(tx, found.bookingId))[payment.kind === 'PAYMENT' ? 'minus' : 'plus'](payment.amount);
    if (after.lt(0)) return { ok: false, message: 'A refund depends on this payment. Cancel the refund entry first.' };
    const booking = await tx.booking.findUniqueOrThrow({ where: { id: found.bookingId }, select: { agreedAmount: true } });
    if (booking.agreedAmount && after.gt(booking.agreedAmount)) return { ok: false, message: 'Cancelling this refund would show more received than the agreed price.' };

    await tx.payment.update({ where: { id: paymentId }, data: { voidedAt: new Date(), voidedById: actor.id, voidReason: reason.trim() } });
    await settle(tx, actor, found.bookingId, `Entry ${payment.reference} was cancelled.`);
    await note(tx, actor, found.bookingId, `Receipt ${payment.reference} (${money(payment.amount, payment.currency)}) cancelled: ${reason.trim()}`);
    await audit(tx, actor, 'payment.void', 'Payment', paymentId, { reason: reason.trim() });
    return { ok: true, message: 'Entry cancelled. It stays in the history.' };
  });
}

// ── Turning an inquiry into a booking ──

export async function convertInquiry(actor: Actor, inquiryId: string, packageId: string): Promise<Outcome & { bookingId?: string }> {
  const inquiryScope = requestScope(actor, 'inquiry');
  const refused = { ok: false, message: 'That inquiry was not found, or it is not assigned to you.' };
  if (!inquiryScope || !requestScope(actor, 'booking')) return refused;
  const pkg = await db.tourPackage.findFirst({ where: { id: packageId, status: 'PUBLISHED', isBookable: true }, select: { id: true, title: true } });
  if (!pkg) return { ok: false, message: 'Choose a trip that is published and open for requests.' };

  return withUniqueReference(REFERENCE_PREFIXES.booking, (reference) =>
    db.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM "Inquiry" WHERE id = ${inquiryId} FOR UPDATE`;
      const inquiry = await tx.inquiry.findFirst({ where: { id: inquiryId, ...inquiryScope } });
      if (!inquiry) return refused;
      if (inquiry.bookingId) return { ok: false, message: 'This inquiry already has a booking.' };

      // The booking stays with the same staff member, so booking staff can keep working on it.
      const booking = await tx.booking.create({
        data: {
          reference,
          kind: 'QUOTATION_REQUEST',
          status: 'QUOTATION_REQUESTED',
          userId: inquiry.userId,
          packageId: pkg.id,
          packageTitle: pkg.title,
          fullName: inquiry.fullName,
          email: inquiry.email,
          phone: inquiry.phone,
          country: inquiry.country,
          adults: inquiry.adults ?? 1,
          children: inquiry.children ?? 0,
          travelStart: inquiry.travelStart,
          travelEnd: inquiry.travelEnd,
          datesFlexible: inquiry.datesFlexible,
          accommodationTier: inquiry.accommodationTier,
          requirements: [inquiry.message, inquiry.specialRequirements].filter(Boolean).join('\n\n') || null,
          assignedToId: inquiry.assignedToId,
          locale: inquiry.locale,
        },
      });
      await tx.inquiry.update({ where: { id: inquiryId }, data: { status: 'CONVERTED', bookingId: booking.id } });
      await tx.bookingStatusHistory.create({ data: { bookingId: booking.id, toStatus: 'QUOTATION_REQUESTED', changedById: actor.id, note: `Made from inquiry ${inquiry.reference}.` } });
      await note(tx, actor, booking.id, `Made from inquiry ${inquiry.reference}. Check the number of travellers and the dates.`);
      await tx.communicationLog.create({ data: { inquiryId, channel: 'SYSTEM', direction: 'INTERNAL', body: `Turned into booking ${reference}.`, authorId: actor.id } });
      await audit(tx, actor, 'inquiry.convert', 'Inquiry', inquiryId, { bookingId: booking.id });
      return { ok: true, message: `Booking ${reference} created.`, bookingId: booking.id };
    }),
  );
}

// ── Sending a quotation by email ──

/** Emails the quotation to the customer and marks it sent only when the email really went out. */
export async function emailQuotation(actor: Actor, quotationId: string, settings?: Settings): Promise<Outcome> {
  const scope = requestScope(actor, 'booking');
  if (!scope) return NOT_FOUND;
  const quote = await db.quotation.findFirst({
    where: { id: quotationId, booking: scope },
    include: { booking: { select: { id: true, reference: true, fullName: true, email: true, locale: true, packageTitle: true } } },
  });
  if (!quote?.booking) return NOT_FOUND;
  if (quote.status !== 'DRAFT' && quote.status !== 'SENT') return { ok: false, message: 'Only a draft or sent quotation can be emailed.' };
  const to = quote.booking.email;
  if (!to) return { ok: false, message: 'This customer gave no email. Send it by WhatsApp, then press "Mark as sent".' };

  const status = await sendEmail({
    ...quotationEmail(
      {
        locale: quote.booking.locale,
        fullName: quote.booking.fullName,
        bookingReference: quote.booking.reference,
        quotationReference: quote.reference,
        trip: quote.booking.packageTitle,
        price: money(quote.amount, quote.currency),
        validUntil: quote.validUntil ? quote.validUntil.toISOString().slice(0, 10) : null,
        details: quote.details,
      },
      settings ?? (await getSettings()),
    ),
    to,
  });
  if (status === 'SKIPPED') return { ok: false, message: 'Email is not connected yet, so nothing was sent. Send it by WhatsApp or your own email, then press "Mark as sent".' };
  if (status === 'FAILED') return { ok: false, message: 'The email could not be sent. Nothing changed. Please try again.' };

  if (quote.status === 'DRAFT') await setQuotationStatus(actor, quotationId, 'SENT');
  await note(db, actor, quote.booking.id, `Quotation ${quote.reference} emailed to ${to}.`);
  return { ok: true, message: 'Quotation emailed to the customer.' };
}
