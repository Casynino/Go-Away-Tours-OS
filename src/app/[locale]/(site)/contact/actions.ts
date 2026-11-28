'use server';

import type { FormState } from '@/components/ui/form';
import { runEnquiryAction, runEnquiryRedirect } from '@/lib/enquiries';

/** Contact form, sent with JavaScript: returns what the form shows. */
export async function sendContact(_prev: FormState, formData: FormData): Promise<FormState> {
  return runEnquiryAction('contact', formData);
}

/** Contact form as a plain post: saves, then returns to /contact with the outcome in the address. */
export async function sendContactPlain(formData: FormData): Promise<void> {
  await runEnquiryRedirect('contact', formData);
}
