'use server';

import type { FormState } from '@/components/ui/form';
import { runEnquiryAction, runEnquiryRedirect } from '@/lib/enquiries';

/** Booking or quotation request, sent with JavaScript: returns what the form shows. */
export async function sendRequest(_prev: FormState, formData: FormData): Promise<FormState> {
  return runEnquiryAction('quote', formData);
}

/** Booking or quotation request as a plain post: saves, then returns to /request-quote with the outcome in the address. */
export async function sendRequestPlain(formData: FormData): Promise<void> {
  await runEnquiryRedirect('quote', formData);
}
