// The interest chips of the trip planner. The keys are checked against the list the server accepts (INTERESTS in
// src/lib/enquiries.ts), so a chip can never send a value that is refused.

import type { InterestKey } from '@/lib/enquiries';

export const INTEREST_TILES = [
  { key: 'wildlife' },
  { key: 'migration' },
  { key: 'kilimanjaro' },
  { key: 'beach' },
  { key: 'culture' },
  { key: 'walking' },
  { key: 'photography' },
  { key: 'balloon' },
  { key: 'family' },
  { key: 'honeymoon' },
] as const satisfies readonly { key: InterestKey }[];
