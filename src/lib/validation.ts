import { z } from 'zod';
import type { FormState } from '@/components/ui/form';

export const emailField = z.email('Enter a valid email address').trim().toLowerCase().max(200);
export const passwordField = z
  .string()
  .min(10, 'Use at least 10 characters')
  .max(200, 'That password is too long');

/**
 * A person's name: letters in any script, then letters, spaces, apostrophes, full stops, commas and hyphens.
 * No digits, "/", ":" or "@", so a name can never carry a web address into an email we send.
 */
export const PERSON_NAME = /^[\p{L}\p{M}][\p{L}\p{M}'’ .,\-]*$/u;

/** Turns a failed zod parse into the shape forms display. */
export function formErrors(error: z.ZodError, message = 'Please check the highlighted fields.'): FormState {
  const errors: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? 'form');
    if (!errors[key]) errors[key] = issue.message;
  }
  return { ok: false, message, errors };
}
