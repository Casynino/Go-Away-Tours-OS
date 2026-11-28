// The interest tiles of the trip planner and the photo each one shows. The keys are checked against the list
// the server accepts (INTERESTS in src/lib/enquiries.ts), so a tile can never send a value that is refused.

import type { InterestKey } from '@/lib/enquiries';
import type { PhotoName } from '@/lib/media';

export const INTEREST_TILES = [
  { key: 'wildlife', photo: 'lion-pride' },
  { key: 'migration', photo: 'wildebeest-crossing' },
  { key: 'kilimanjaro', photo: 'kili-hikers' },
  { key: 'beach', photo: 'zanzibar-beach-palms' },
  { key: 'culture', photo: 'stone-town-alley' },
  { key: 'walking', photo: 'kili-trail' },
  { key: 'photography', photo: 'leopard-tree' },
  { key: 'balloon', photo: 'serengeti-balloons' },
  { key: 'family', photo: 'kili-giraffes' },
  { key: 'honeymoon', photo: 'dhow-sunset' },
] as const satisfies readonly { key: InterestKey; photo: PhotoName }[];
