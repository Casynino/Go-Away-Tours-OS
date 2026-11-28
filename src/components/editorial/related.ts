// Finds the destinations a guide talks about, so the article can link to the trips that go there.
// There is no guide-to-destination relation in the database, so this reads the text: a place counts when its
// name (without generic words such as "National Park" or "Mount") appears in the title, excerpt or body.
// Usage: const places = mentionedDestinations(guide, await listDestinations(), 3);

import type { DestinationCardData, GuideDetail } from '@/lib/catalog';

const GENERIC = new Set([
  'national', 'park', 'mount', 'mt', 'lake', 'crater', 'conservation', 'area', 'island', 'islands', 'game', 'reserve', 'the', 'of', 'and',
]);

const plain = (text: string) =>
  text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

/** "Serengeti National Park" gives "serengeti"; "Stone Town" stays "stone town". */
function coreName(name: string): string {
  const words = plain(name).split(' ');
  const core = words.filter((word) => !GENERIC.has(word));
  return (core.length > 0 ? core : words).join(' ');
}

function count(haystack: string, needle: string): number {
  if (needle.length < 4) return 0;
  return ` ${haystack} `.split(` ${needle} `).length - 1;
}

export function mentionedDestinations(
  guide: Pick<GuideDetail, 'title' | 'excerpt' | 'body'>,
  destinations: DestinationCardData[],
  limit: number,
): DestinationCardData[] {
  const title = plain(guide.title);
  const text = plain(`${guide.excerpt ?? ''} ${guide.body}`);
  return destinations
    .map((place) => {
      const core = coreName(place.name);
      // A place named in the title is what the guide is about; one named in passing counts for less.
      return { place, score: count(title, core) * 10 + count(text, core) };
    })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((entry) => entry.place);
}
