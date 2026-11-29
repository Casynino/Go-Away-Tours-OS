import type { PhotoName } from '@/lib/media';

// The four facts about how the company works. Each has a card on the home page and a page of its own
// (/how-we-work/<key>). Titles: messages/<language>/home.json (why.items); page text: how.json (topics).
export const HOW_TOPICS = [
  { key: 'moshi', photo: 'kili-forest', parts: ['kili-zebras', 'kili-giraffes', 'safari-vehicle-road'] },
  { key: 'order', photo: 'safari-vehicle-grass', parts: ['serengeti-acacia-sunset', 'ngorongoro-view', 'kili-camp-tent'] },
  { key: 'direct', photo: 'kili-hikers', parts: ['jeep-buffalo-herd', 'kili-trail', 'safari-vehicle-road'] },
  { key: 'comfort', photo: 'dhow-sunset', parts: ['zanzibar-hammock', 'zanzibar-beach-palms', 'elephants-sunset'] },
] as const satisfies readonly { key: string; photo: PhotoName; parts: readonly [PhotoName, PhotoName, PhotoName] }[];

export type HowTopic = (typeof HOW_TOPICS)[number];
export const PART_KEYS = ['a', 'b', 'c'] as const;
