// Small locator: the outline of Tanzania with one place marked and the others as faint dots.
// Usage: <LocatorMap current={destination} others={allDestinations} label={t('locator.label', { name })} />
// Drawn in the same projection as the big TanzaniaMap and styled by the same `.tz-map` rules.
// tone="night" (default) sits on a dark surface; tone="paper" is the light map for an ivory card.

import {
  ISLAND_PATHS,
  LAKE_NYASA_PATH,
  LAKE_TANGANYIKA_PATH,
  LAKE_VICTORIA_PATH,
  LAND_PATH,
  MAP_SIZE,
  SMALL_LAKE_PATHS,
  isOnMap,
  project,
} from '@/components/catalog/tanzania-geo';
import { cn } from '@/lib/cn';
import styles from './LocatorMap.module.css';

type Place = { slug: string; name: string; latitude: number | null; longitude: number | null };

type Props = {
  current: Place;
  others?: Place[];
  /** Accessible description of the drawing, already translated. */
  label: string;
  tone?: 'night' | 'paper';
  className?: string;
};

const FADE_VICTORIA = { from: project(0, -1.02).y, to: project(0, -0.5).y };
const FADE_NYASA = { from: project(0, -11.55).y, to: project(0, -12).y };

function point(place: Place): { x: number; y: number } | null {
  if (typeof place.latitude !== 'number' || typeof place.longitude !== 'number') return null;
  if (!isOnMap(place.longitude, place.latitude)) return null;
  return project(place.longitude, place.latitude);
}

export function LocatorMap({ current, others = [], label, tone = 'night', className }: Props) {
  const paper = tone === 'paper';
  const here = point(current);
  const dots = others
    .filter((place) => place.slug !== current.slug)
    .map((place) => ({ slug: place.slug, at: point(place) }))
    .filter((dot): dot is { slug: string; at: { x: number; y: number } } => dot.at !== null);

  return (
    <div className={cn('tz-map relative aspect-square w-full', paper && styles.paper, className)}>
      <svg viewBox={`0 0 ${MAP_SIZE} ${MAP_SIZE}`} role="img" aria-label={label} className="absolute inset-0 size-full">
        <defs>
          <linearGradient id="loc-fade-victoria" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1={FADE_VICTORIA.from} y2={FADE_VICTORIA.to}>
            <stop offset="0" className="tz-water-stop" />
            <stop offset="1" className="tz-water-stop" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="loc-fade-nyasa" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1={FADE_NYASA.from} y2={FADE_NYASA.to}>
            <stop offset="0" className="tz-water-stop" />
            <stop offset="1" className="tz-water-stop" stopOpacity="0" />
          </linearGradient>
        </defs>

        <path d={LAKE_VICTORIA_PATH} fill="url(#loc-fade-victoria)" />
        <path d={LAKE_TANGANYIKA_PATH} className="tz-water tz-shore" />
        <path d={LAKE_NYASA_PATH} fill="url(#loc-fade-nyasa)" />
        <path d={LAND_PATH} className="tz-land" />
        {SMALL_LAKE_PATHS.map((d) => (
          <path key={d} d={d} className="tz-pool" />
        ))}
        {ISLAND_PATHS.map((d) => (
          <path key={d} d={d} className="tz-land tz-island" />
        ))}
        <path d={LAND_PATH} className="tz-outline" />

        <g aria-hidden="true">
          {dots.map((dot) => (
            <circle key={dot.slug} cx={dot.at.x} cy={dot.at.y} r="6" className={paper ? 'fill-teal/45' : 'fill-mist/55'} />
          ))}
        </g>

        {here && (
          <g aria-hidden="true">
            {/* Cross-hairs, as when a position is read off a survey sheet */}
            <line x1="0" x2={MAP_SIZE} y1={here.y} y2={here.y} className={paper ? 'stroke-teal/40' : 'stroke-sun/45'} strokeWidth="1.5" strokeDasharray="4 9" />
            <line x1={here.x} x2={here.x} y1="0" y2={MAP_SIZE} className={paper ? 'stroke-teal/40' : 'stroke-sun/45'} strokeWidth="1.5" strokeDasharray="4 9" />
            <circle
              cx={here.x}
              cy={here.y}
              r="10"
              className={cn(
                'origin-center fill-none [transform-box:fill-box] motion-safe:animate-[tz-pulse_3.6s_var(--ease-out-soft)_infinite]',
                paper ? 'stroke-teal' : 'stroke-sun',
              )}
              strokeWidth="2"
            />
            <circle cx={here.x} cy={here.y} r="21" className={cn('fill-none', paper ? 'stroke-teal' : 'stroke-sun/60')} strokeWidth={paper ? 2.5 : 1.5} />
            <circle cx={here.x} cy={here.y} r="12" className={cn('fill-sun', paper ? 'stroke-paper' : 'stroke-night')} strokeWidth="4" />
          </g>
        )}
      </svg>
    </div>
  );
}
