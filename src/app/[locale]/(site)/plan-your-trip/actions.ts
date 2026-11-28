'use server';

import type { FormState } from '@/components/ui/form';
import { runEnquiryAction, runEnquiryRedirect } from '@/lib/enquiries';

/** Trip planner, sent with JavaScript: returns what the form shows. */
export async function sendTripPlan(_prev: FormState, formData: FormData): Promise<FormState> {
  return runEnquiryAction('planner', formData);
}

/** Trip planner as a plain post: saves, then returns to /plan-your-trip with the outcome in the address. */
export async function sendTripPlanPlain(formData: FormData): Promise<void> {
  await runEnquiryRedirect('planner', formData);
}
