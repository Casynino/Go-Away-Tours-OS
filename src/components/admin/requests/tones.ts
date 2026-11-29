import type { BookingStatus, InquiryStatus } from '@prisma/client';
import type { Tone } from './parts';

export function bookingTone(status: BookingStatus): Tone {
  if (status === 'NEW_INQUIRY' || status === 'QUOTATION_REQUESTED') return 'new';
  if (status === 'QUOTATION_SENT' || status === 'AWAITING_CONFIRMATION') return 'working';
  return status === 'CANCELLED' ? 'off' : 'good';
}

export function inquiryTone(status: InquiryStatus): Tone {
  if (status === 'NEW') return 'new';
  if (status === 'CONVERTED') return 'good';
  return status === 'CLOSED' ? 'off' : 'working';
}
