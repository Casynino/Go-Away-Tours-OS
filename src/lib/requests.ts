import 'server-only';
import type { BookingKind, BookingStatus, CommChannel, CommDirection, InquiryStatus, Prisma, Role } from '@prisma/client';
import { db } from './db';
import { can, STAFF_ROLES, type Permission } from './permissions';
import { REFERENCE_PREFIXES, withUniqueReference } from './references';
import { BOOKING_MOVES, BOOKING_STATUS_LABELS, CHANNEL_LABELS, INQUIRY_MOVES, INQUIRY_STATUS_LABELS, SEAT_HOLDING, type RequestKind } from './request-status';

// Everything staff do to a booking request or an inquiry. Each function takes the signed-in staff member and
// checks for itself what they may see and change, so no page or action can reach a record by id alone.
// Money is recorded in src/lib/money.ts; here it is only read, to stop a booking being called paid when it is not.

export type Actor = { id: string; name: string; role: Role };

/** `message` is shown to the staff member as it is. */
export type Outcome = { ok: boolean; message: string };

const NEEDS: Record<RequestKind, { all: Permission; own: Permission }> = {
  booking: { all: 'bookings.manage', own: 'bookings.assigned' },
  inquiry: { all: 'inquiries.manage', own: 'inquiries.assigned' },
};

/**
 * The records this role may touch, as a database filter: all of them, only their own, or null for none.
 * Always combine it with the record id.
 */
export function requestScope(actor: Actor, kind: RequestKind): { assignedToId?: string } | null {
  if (can(actor.role, NEEDS[kind].all)) return {};
  if (can(actor.role, NEEDS[kind].own)) return { assignedToId: actor.id };
  return null;
}

/** Staff who can be given this kind of request. */
export async function listAssignees(kind: RequestKind) {
  const roles = STAFF_ROLES.filter((role) => can(role, NEEDS[kind].all) || can(role, NEEDS[kind].own));
  return db.user.findMany({
    where: { isActive: true, role: { in: roles } },
    orderBy: { name: 'asc' },
    select: { id: true, name: true, role: true },
  });
}

const NOT_FOUND: Outcome = { ok: false, message: 'That request was not found, or it is not assigned to you.' };
const STALE: Outcome = { ok: false, message: 'Someone else changed this request. Reload the page and try again.' };

/** Thrown inside a transaction to undo it and show the reason. */
class Refused extends Error {}

export type Tx = Prisma.TransactionClient;

/** Holds the booking row until the transaction ends, so a status change and a payment cannot cross each other. */
export async function lockBooking(tx: Tx, id: string) {
  await tx.$queryRaw`SELECT id FROM "Booking" WHERE id = ${id} FOR UPDATE`;
}

/** Why the recorded money does not allow this paid status, or null when it does. */
export function paidStatusProblem(to: BookingStatus, paid: Prisma.Decimal, agreed: Prisma.Decimal | null): string | null {
  if (to !== 'DEPOSIT_PAID' && to !== 'FULLY_PAID') return null;
  if (!agreed) return 'There is no agreed price yet.';
  if (to === 'DEPOSIT_PAID') {
    if (paid.lte(0)) return 'No payment has been recorded yet.';
    return paid.gte(agreed) ? 'The full price has been received. Choose "Fully paid".' : null;
  }
  return paid.lt(agreed) ? 'The recorded payments do not cover the full price yet.' : null;
}

async function record(tx: Tx, actor: Actor, action: string, entity: 'Booking' | 'Inquiry', entityId: string, meta: Prisma.InputJsonValue) {
  await tx.auditLog.create({ data: { userId: actor.id, action, entity, entityId, meta } });
}

// ── Booking status ──

/** Takes seats on a departure only if that many are still free. */
async function takeSeats(tx: Tx, availabilityId: string, packageId: string, seats: number) {
  const slot = await tx.packageAvailability.findUnique({
    where: { id: availabilityId },
    select: { packageId: true, isOpen: true, spotsTotal: true },
  });
  if (!slot || slot.packageId !== packageId || !slot.isOpen) throw new Refused('That departure is closed, so this booking cannot be confirmed on it.');
  // The condition is part of the update, so two people confirming at once cannot oversell.
  const updated = await tx.packageAvailability.updateMany({
    where: { id: availabilityId, isOpen: true, ...(slot.spotsTotal === null ? {} : { spotsBooked: { lte: slot.spotsTotal - seats } }) },
    data: { spotsBooked: { increment: seats } },
  });
  if (updated.count !== 1) throw new Refused(`That departure does not have ${seats} free ${seats === 1 ? 'seat' : 'seats'}.`);
}

async function releaseSeats(tx: Tx, availabilityId: string, seats: number) {
  await tx.packageAvailability.updateMany({
    where: { id: availabilityId, spotsBooked: { gte: seats } },
    data: { spotsBooked: { decrement: seats } },
  });
}

export type BookingChange = {
  id: string;
  /** The status the staff member was looking at. A change made meanwhile is never overwritten. */
  from: BookingStatus;
  to: BookingStatus;
  note: string | null;
  /** Ticked by the staff member: the customer has agreed. Required to confirm. */
  customerAgreed: boolean;
};

export async function changeBookingStatus(actor: Actor, change: BookingChange): Promise<Outcome> {
  const scope = requestScope(actor, 'booking');
  if (!scope) return NOT_FOUND;
  const { id, from, to, note } = change;

  try {
    return await db.$transaction(async (tx) => {
      await lockBooking(tx, id);
      const booking = await tx.booking.findFirst({
        where: { id, ...scope },
        select: {
          status: true,
          adults: true,
          children: true,
          packageId: true,
          availabilityId: true,
          amountPaid: true,
          agreedAmount: true,
          package: { select: { status: true, isBookable: true } },
        },
      });
      if (!booking) return NOT_FOUND;
      if (booking.status !== from) return STALE;
      if (!BOOKING_MOVES[from].includes(to)) {
        return { ok: false, message: `A booking cannot go from "${BOOKING_STATUS_LABELS[from]}" to "${BOOKING_STATUS_LABELS[to]}".` };
      }
      if (to === 'CANCELLED' && !note) return { ok: false, message: 'Write why the booking is being cancelled.' };
      if (to === 'CONFIRMED') {
        if (!change.customerAgreed) return { ok: false, message: 'Tick the box to say the customer has agreed.' };
        if (!booking.packageId || !booking.package) return { ok: false, message: 'This request has no trip chosen, so it cannot be confirmed.' };
        if (booking.package.status !== 'PUBLISHED' || !booking.package.isBookable) {
          return { ok: false, message: 'This trip is not available at the moment, so the booking cannot be confirmed.' };
        }
      }

      if ((to === 'DEPOSIT_PAID' || to === 'FULLY_PAID') && !can(actor.role, 'payments.record')) {
        return { ok: false, message: 'Your role cannot mark a booking as paid.' };
      }
      const moneyProblem = paidStatusProblem(to, booking.amountPaid, booking.agreedAmount);
      if (moneyProblem) return { ok: false, message: moneyProblem };

      const updated = await tx.booking.updateMany({
        where: { id, status: from, ...scope },
        data: {
          status: to,
          ...(to === 'CONFIRMED' ? { confirmedAt: new Date() } : {}),
          ...(to === 'CANCELLED' ? { cancelledAt: new Date(), cancelReason: note } : {}),
          // Reopening starts the request again.
          ...(from === 'CANCELLED' ? { cancelledAt: null, cancelReason: null, confirmedAt: null } : {}),
        },
      });
      if (updated.count !== 1) return STALE;

      const seats = booking.adults + booking.children;
      const held = SEAT_HOLDING.includes(from);
      const holds = SEAT_HOLDING.includes(to);
      if (booking.availabilityId && !held && holds) await takeSeats(tx, booking.availabilityId, booking.packageId!, seats);
      if (booking.availabilityId && held && !holds) await releaseSeats(tx, booking.availabilityId, seats);

      await tx.bookingStatusHistory.create({ data: { bookingId: id, fromStatus: from, toStatus: to, note, changedById: actor.id } });
      await record(tx, actor, 'booking.status', 'Booking', id, { from, to });
      return { ok: true, message: `Status is now "${BOOKING_STATUS_LABELS[to]}".` };
    });
  } catch (error) {
    if (error instanceof Refused) return { ok: false, message: error.message };
    throw error;
  }
}

// ── Inquiry status ──

export async function changeInquiryStatus(
  actor: Actor,
  change: { id: string; from: InquiryStatus; to: InquiryStatus; note: string | null },
): Promise<Outcome> {
  const scope = requestScope(actor, 'inquiry');
  if (!scope) return NOT_FOUND;
  const { id, from, to, note } = change;

  return db.$transaction(async (tx) => {
    const inquiry = await tx.inquiry.findFirst({ where: { id, ...scope }, select: { status: true } });
    if (!inquiry) return NOT_FOUND;
    if (inquiry.status !== from) return STALE;
    if (!INQUIRY_MOVES[from].includes(to)) {
      return { ok: false, message: `An inquiry cannot go from "${INQUIRY_STATUS_LABELS[from]}" to "${INQUIRY_STATUS_LABELS[to]}".` };
    }
    const updated = await tx.inquiry.updateMany({ where: { id, status: from, ...scope }, data: { status: to } });
    if (updated.count !== 1) return STALE;

    const line = `Status changed from "${INQUIRY_STATUS_LABELS[from]}" to "${INQUIRY_STATUS_LABELS[to]}".`;
    await tx.communicationLog.create({
      data: { inquiryId: id, channel: 'SYSTEM', direction: 'INTERNAL', body: note ? `${line}\n${note}` : line, authorId: actor.id },
    });
    await record(tx, actor, 'inquiry.status', 'Inquiry', id, { from, to });
    return { ok: true, message: `Status is now "${INQUIRY_STATUS_LABELS[to]}".` };
  });
}

// ── Assigning ──

export async function assignRequest(actor: Actor, kind: RequestKind, id: string, assigneeId: string | null): Promise<Outcome> {
  const scope = requestScope(actor, kind);
  if (!scope || !can(actor.role, 'staff.assign')) return { ok: false, message: 'Your role cannot assign requests.' };

  let assignee: { id: string; name: string } | null = null;
  if (assigneeId) {
    assignee = (await listAssignees(kind)).find((person) => person.id === assigneeId) ?? null;
    if (!assignee) return { ok: false, message: 'That person cannot take this request.' };
  }

  return db.$transaction(async (tx) => {
    const where = { id, ...scope };
    const select = { assignedToId: true } as const;
    const current = kind === 'booking' ? await tx.booking.findFirst({ where, select }) : await tx.inquiry.findFirst({ where, select });
    if (!current) return NOT_FOUND;
    if (current.assignedToId === (assignee?.id ?? null)) return { ok: true, message: 'No change.' };

    const data = { assignedToId: assignee?.id ?? null };
    if (kind === 'booking') await tx.booking.update({ where: { id }, data });
    else await tx.inquiry.update({ where: { id }, data });

    const line = assignee ? `Assigned to ${assignee.name}.` : 'No longer assigned to anyone.';
    await tx.communicationLog.create({
      data: { ...(kind === 'booking' ? { bookingId: id } : { inquiryId: id }), channel: 'SYSTEM', direction: 'INTERNAL', body: line, authorId: actor.id },
    });
    await record(tx, actor, `${kind}.assign`, kind === 'booking' ? 'Booking' : 'Inquiry', id, { assigneeId: assignee?.id ?? null });
    return { ok: true, message: line };
  });
}

// ── Notes and conversations ──

/** Writes down a note or a conversation with the customer. It records; it sends nothing. */
export async function addRequestLog(
  actor: Actor,
  kind: RequestKind,
  id: string,
  entry: { channel: Exclude<CommChannel, 'SYSTEM'>; direction: CommDirection; body: string },
): Promise<Outcome> {
  const scope = requestScope(actor, kind);
  if (!scope) return NOT_FOUND;
  const where = { id, ...scope };
  const select = { userId: true } as const;
  const found = kind === 'booking' ? await db.booking.findFirst({ where, select }) : await db.inquiry.findFirst({ where, select });
  if (!found) return NOT_FOUND;

  await db.communicationLog.create({
    data: {
      ...(kind === 'booking' ? { bookingId: id } : { inquiryId: id }),
      customerId: found.userId,
      channel: entry.channel,
      // A team note is always internal; a conversation goes one way or the other.
      direction: entry.channel === 'NOTE' ? 'INTERNAL' : entry.direction === 'INBOUND' ? 'INBOUND' : 'OUTBOUND',
      body: entry.body,
      authorId: actor.id,
    },
  });
  return { ok: true, message: 'Saved.' };
}

// ── Adding a booking by hand ──

export type ManualBooking = {
  packageId: string;
  /** A set departure of that trip. Its dates replace anything typed. */
  availabilityId: string | null;
  fullName: string;
  email: string | null;
  phone: string | null;
  country: string | null;
  adults: number;
  children: number;
  travelStart: string | null;
  travelEnd: string | null;
  kind: BookingKind;
  /** How the customer reached us. */
  channel: 'WHATSAPP' | 'PHONE' | 'EMAIL' | 'IN_PERSON';
  requirements: string | null;
  locale: string;
  /** One per filled form, so a double press makes one booking. */
  requestKey: string;
};

const day = (value: string) => new Date(`${value}T00:00:00Z`);

/**
 * A booking written down by staff, for a customer who did not use the website. Like a website request it
 * starts unconfirmed, holds no seats and records no money. Booking Staff keep the ones they add.
 */
export async function createManualBooking(actor: Actor, input: ManualBooking, today: string): Promise<Outcome & { bookingId?: string; field?: string }> {
  const scope = requestScope(actor, 'booking');
  if (!scope) return { ok: false, message: 'Your role cannot add bookings.' };
  if (!input.email && !input.phone) return { ok: false, field: 'phone', message: 'Give a phone number or an email, so the customer can be reached.' };
  if (!input.availabilityId) {
    if (input.travelStart && input.travelStart < today) return { ok: false, field: 'travelStart', message: 'That date has passed.' };
    if (input.travelEnd && !input.travelStart) return { ok: false, field: 'travelStart', message: 'Give the start date too.' };
    if (input.travelEnd && input.travelEnd < input.travelStart!) return { ok: false, field: 'travelEnd', message: 'The end is before the start.' };
  }

  return withUniqueReference(REFERENCE_PREFIXES.booking, (reference) =>
    db.$transaction(async (tx) => {
      // The same filled form arriving twice waits here, then finds the first one.
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${input.requestKey}))`;
      const earlier = await tx.auditLog.findFirst({
        where: { action: 'booking.create', userId: actor.id, meta: { path: ['requestKey'], equals: input.requestKey } },
        select: { entityId: true },
      });
      if (earlier?.entityId) return { ok: true, message: 'Already added.', bookingId: earlier.entityId };

      const pkg = await tx.tourPackage.findFirst({ where: { id: input.packageId, status: 'PUBLISHED', isBookable: true }, select: { id: true, title: true } });
      if (!pkg) return { ok: false, field: 'packageId', message: 'Choose a trip that is published and open for requests.' };
      let slot: { id: string; startDate: Date; endDate: Date } | null = null;
      if (input.availabilityId) {
        slot = await tx.packageAvailability.findFirst({
          where: { id: input.availabilityId, packageId: pkg.id, isOpen: true, startDate: { gte: day(today) } },
          select: { id: true, startDate: true, endDate: true },
        });
        if (!slot) return { ok: false, field: 'availabilityId', message: 'That departure does not belong to this trip, or is closed.' };
      }

      const status: BookingStatus = input.kind === 'QUOTATION_REQUEST' ? 'QUOTATION_REQUESTED' : 'NEW_INQUIRY';
      const booking = await tx.booking.create({
        data: {
          reference,
          kind: input.kind,
          status,
          packageId: pkg.id,
          packageTitle: pkg.title,
          availabilityId: slot?.id ?? null,
          fullName: input.fullName,
          email: input.email,
          phone: input.phone,
          country: input.country,
          adults: input.adults,
          children: input.children,
          travelStart: slot?.startDate ?? (input.travelStart ? day(input.travelStart) : null),
          travelEnd: slot?.endDate ?? (input.travelEnd ? day(input.travelEnd) : null),
          requirements: input.requirements,
          locale: input.locale,
          assignedToId: scope.assignedToId ?? null,
        },
        select: { id: true },
      });
      const how = `Added by ${actor.name}. The customer reached us by ${CHANNEL_LABELS[input.channel].toLowerCase()}.`;
      await tx.bookingStatusHistory.create({ data: { bookingId: booking.id, toStatus: status, changedById: actor.id, note: how } });
      await tx.communicationLog.create({ data: { bookingId: booking.id, channel: 'SYSTEM', direction: 'INTERNAL', body: how, authorId: actor.id } });
      await record(tx, actor, 'booking.create', 'Booking', booking.id, { requestKey: input.requestKey, channel: input.channel });
      return { ok: true, message: `Booking ${reference} added.`, bookingId: booking.id };
    }),
  );
}
