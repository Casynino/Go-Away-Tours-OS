// What each request status is called and which moves staff may make by hand. Safe to import anywhere:
// the server enforces these lists, the forms only use them to offer the same choices.
import type { BookingStatus, CommChannel, InquiryStatus, InquiryType, PaymentMethod, QuotationStatus } from '@prisma/client';

export const BOOKING_STATUS_LABELS: Record<BookingStatus, string> = {
  NEW_INQUIRY: 'New request',
  QUOTATION_REQUESTED: 'Price requested',
  QUOTATION_SENT: 'Quotation sent',
  AWAITING_CONFIRMATION: 'Awaiting confirmation',
  CONFIRMED: 'Confirmed',
  DEPOSIT_PAID: 'Deposit paid',
  FULLY_PAID: 'Fully paid',
  COMPLETED: 'Completed',
  CANCELLED: 'Cancelled',
};

/**
 * A booking may only be called paid when the money itself is recorded (src/lib/money.ts): the two paid
 * statuses are offered here, and the server refuses them unless the recorded payments agree.
 */
export const BOOKING_MOVES: Record<BookingStatus, readonly BookingStatus[]> = {
  NEW_INQUIRY: ['QUOTATION_REQUESTED', 'QUOTATION_SENT', 'AWAITING_CONFIRMATION', 'CONFIRMED', 'CANCELLED'],
  QUOTATION_REQUESTED: ['QUOTATION_SENT', 'AWAITING_CONFIRMATION', 'CANCELLED'],
  QUOTATION_SENT: ['AWAITING_CONFIRMATION', 'CONFIRMED', 'CANCELLED'],
  AWAITING_CONFIRMATION: ['QUOTATION_SENT', 'CONFIRMED', 'CANCELLED'],
  CONFIRMED: ['DEPOSIT_PAID', 'FULLY_PAID', 'COMPLETED', 'CANCELLED'],
  DEPOSIT_PAID: ['FULLY_PAID', 'COMPLETED', 'CANCELLED'],
  FULLY_PAID: ['COMPLETED', 'CANCELLED'],
  COMPLETED: [],
  CANCELLED: ['NEW_INQUIRY'],
};

/** Statuses in which a booking occupies seats on its departure. */
export const SEAT_HOLDING: readonly BookingStatus[] = ['CONFIRMED', 'DEPOSIT_PAID', 'FULLY_PAID', 'COMPLETED'];

export const INQUIRY_STATUS_LABELS: Record<InquiryStatus, string> = {
  NEW: 'New',
  IN_PROGRESS: 'In progress',
  QUOTED: 'Quoted',
  AWAITING_CUSTOMER: 'Waiting for the customer',
  CONVERTED: 'Turned into a booking',
  CLOSED: 'Closed',
};

export const INQUIRY_TYPE_LABELS: Record<InquiryType, string> = { CUSTOM_TRIP: 'Custom trip plan', QUOTATION: 'Quotation', GENERAL: 'Message' };

/** CONVERTED needs a booking record behind it, so it is never picked by hand. */
export const INQUIRY_MOVES: Record<InquiryStatus, readonly InquiryStatus[]> = {
  NEW: ['IN_PROGRESS', 'QUOTED', 'AWAITING_CUSTOMER', 'CLOSED'],
  IN_PROGRESS: ['QUOTED', 'AWAITING_CUSTOMER', 'CLOSED'],
  QUOTED: ['IN_PROGRESS', 'AWAITING_CUSTOMER', 'CLOSED'],
  AWAITING_CUSTOMER: ['IN_PROGRESS', 'QUOTED', 'CLOSED'],
  CONVERTED: [],
  CLOSED: ['IN_PROGRESS'],
};

/** What staff can write down about a request. SYSTEM entries are made by the app only. */
export const LOG_CHANNELS = ['NOTE', 'EMAIL', 'PHONE', 'WHATSAPP', 'IN_PERSON'] as const satisfies readonly CommChannel[];

export const CHANNEL_LABELS: Record<CommChannel, string> = {
  NOTE: 'Team note',
  EMAIL: 'Email',
  PHONE: 'Phone call',
  WHATSAPP: 'WhatsApp',
  IN_PERSON: 'In person',
  SYSTEM: 'System',
};

export const QUOTATION_STATUS_LABELS: Record<QuotationStatus, string> = {
  DRAFT: 'Draft',
  SENT: 'Sent',
  ACCEPTED: 'Accepted',
  DECLINED: 'Declined',
  EXPIRED: 'Replaced or expired',
};

export const QUOTATION_MOVES: Record<QuotationStatus, readonly QuotationStatus[]> = {
  DRAFT: ['SENT', 'EXPIRED'],
  SENT: ['ACCEPTED', 'DECLINED', 'EXPIRED'],
  ACCEPTED: [],
  DECLINED: [],
  EXPIRED: [],
};

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  CASH: 'Cash',
  BANK_TRANSFER: 'Bank transfer',
  MOBILE_MONEY: 'Mobile money',
  CARD: 'Card',
  OTHER: 'Other',
};

export type RequestKind = 'booking' | 'inquiry';
export const REQUEST_PATHS: Record<RequestKind, string> = { booking: '/admin/bookings', inquiry: '/admin/inquiries' };
