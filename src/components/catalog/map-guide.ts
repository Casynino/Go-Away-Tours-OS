import { getTranslations } from 'next-intl/server';
import { ROUTES } from '@/components/site/nav';
import { getMapPlaces } from '@/lib/catalog';
import { formatDuration } from '@/lib/format';
import type { MapGuide } from './TanzaniaMap';

/** The words and the trips the map shows under a chosen place. Only published trips are listed. */
export async function mapGuide(locale: string): Promise<MapGuide> {
  const [c, places] = await Promise.all([getTranslations('common'), getMapPlaces()]);
  return {
    labels: { hint: c('map.hint'), trips: c('map.trips'), see: c('map.see'), ask: c('map.ask') },
    places: Object.fromEntries(
      Object.entries(places).map(([slug, place]) => [
        slug,
        {
          attractions: place.attractions,
          trips: place.trips.map((trip) => ({ href: `${ROUTES.tours}/${trip.slug}`, title: trip.title, duration: formatDuration(trip.durationDays, trip.durationNights, locale) })),
        },
      ]),
    ),
  };
}
