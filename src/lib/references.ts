import 'server-only';
import { randomInt } from 'node:crypto';

// Public references a customer can read out over the phone: GA-B-7K3Q9X.
// The alphabet leaves out 0/O, 1/I/L and U so nothing is misheard or misread.
const ALPHABET = '23456789ABCDEFGHJKMNPQRSTVWXYZ';
const CODE_LENGTH = 6;

export const REFERENCE_PREFIXES = {
  booking: 'GA-B',
  inquiry: 'GA-Q',
  quotation: 'GA-QT',
  payment: 'GA-R',
} as const;

export type ReferencePrefix = (typeof REFERENCE_PREFIXES)[keyof typeof REFERENCE_PREFIXES];

/** A new random reference such as "GA-B-7K3Q9X". Uniqueness is guaranteed by the database, see below. */
export function createReference(prefix: ReferencePrefix): string {
  let code = '';
  for (let i = 0; i < CODE_LENGTH; i += 1) code += ALPHABET[randomInt(ALPHABET.length)];
  return `${prefix}-${code}`;
}

function isUniqueViolation(error: unknown): boolean {
  return typeof error === 'object' && error !== null && 'code' in error && (error as { code: unknown }).code === 'P2002';
}

/**
 * Runs `create` with a fresh reference and tries again with a new one if the database reports that the
 * reference (or any other unique field in the same write) is already taken.
 *
 *   const booking = await withUniqueReference(REFERENCE_PREFIXES.booking, (reference) =>
 *     db.booking.create({ data: { reference, ... } }));
 *
 * `create` must be safe to call more than once: do the whole write in one statement or one transaction.
 */
export async function withUniqueReference<T>(
  prefix: ReferencePrefix,
  create: (reference: string) => Promise<T>,
  attempts = 5,
): Promise<T> {
  let lastError: unknown;
  for (let i = 0; i < attempts; i += 1) {
    try {
      return await create(createReference(prefix));
    } catch (error) {
      if (!isUniqueViolation(error)) throw error;
      lastError = error;
    }
  }
  throw lastError instanceof Error ? lastError : new Error('Could not create a unique reference.');
}
