'use client';
// Interactive map of Tanzania: a pin for each destination, and a detail card for the one in focus.
// Usage: <TanzaniaMap destinations={await listDestinations()} exploreLabel={t('explore')} mapLabel={t('mapLabel')} listLabel={t('places')} />
// tone="night" (default) sits on a night section; tone="paper" is a light expedition map for an ivory sheet.
// Destinations without coordinates still appear in the list, just without a pin.

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { ArrowRight, MapPin } from 'lucide-react';
import { Link } from '@/i18n/navigation';
import { cn } from '@/lib/cn';
import { Photo } from '@/components/media/Photo';
import { revealOnScroll } from '@/components/motion/observe';
import {
  HIGH_GROUND,
  ISLAND_PATHS,
  LAKE_NYASA_PATH,
  LAKE_TANGANYIKA_PATH,
  LAKE_VICTORIA_PATH,
  LAND_PATH,
  MAP_SIZE,
  MERIDIANS,
  PARALLELS,
  SCALE_200KM,
  SMALL_LAKE_PATHS,
  isOnMap,
  project,
} from './tanzania-geo';
import styles from './TanzaniaMap.module.css';

/** The fields the map reads. `DestinationCardData` from src/lib/catalog.ts fits this shape. */
export type MapDestination = {
  slug: string;
  name: string;
  summary: string | null;
  latitude: number | null;
  longitude: number | null;
  heroImageUrl: string | null;
  heroImageAlt: string | null;
  region?: string | null;
};

export type MapPlaceLabels = {
  victoria: string;
  tanganyika: string;
  nyasa: string;
  ocean: string;
  zanzibar: string;
  pemba: string;
  mafia: string;
};

export type TanzaniaMapProps = {
  destinations: MapDestination[];
  /** Already translated link text, e.g. "Explore". */
  exploreLabel: string;
  /** Accessible name of the map drawing. */
  mapLabel?: string;
  /** Accessible name of the list of places. */
  listLabel?: string;
  /** Names written on the map. Pass translations where they differ from English. */
  placeLabels?: Partial<MapPlaceLabels>;
  /**
   * night (default): pale ink on a dark section.
   * paper: an expedition map on ivory paper (warm land, teal ink), with an ivory place card. For sheets.
   */
  tone?: 'night' | 'paper';
  heading?: 'h2' | 'h3' | 'h4';
  className?: string;
};

const DEFAULT_PLACES: MapPlaceLabels = {
  victoria: 'Lake Victoria',
  tanganyika: 'Lake Tanganyika',
  nyasa: 'Lake Nyasa',
  ocean: 'Indian Ocean',
  zanzibar: 'Zanzibar',
  pemba: 'Pemba',
  mafia: 'Mafia',
};

const BORDER_1S = { from: project(31.8, -1), to: project(34.07, -1) };
const FADE_VICTORIA = { from: project(0, -1.02).y, to: project(0, -0.5).y };
const FADE_NYASA = { from: project(0, -11.55).y, to: project(0, -12).y };

function at(lon: number, lat: number, rotate = 0): { transform: string } {
  const { x, y } = project(lon, lat);
  return { transform: rotate ? `translate(${x} ${y}) rotate(${rotate})` : `translate(${x} ${y})` };
}

export function TanzaniaMap({
  destinations,
  exploreLabel,
  mapLabel = 'Map of Tanzania',
  listLabel = 'Destinations',
  placeLabels,
  tone = 'night',
  heading: Heading = 'h3',
  className,
}: TanzaniaMapProps) {
  const paper = tone === 'paper';
  const rootRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const places = { ...DEFAULT_PLACES, ...placeLabels };

  const pins = destinations
    .filter(
      (place): place is MapDestination & { latitude: number; longitude: number } =>
        typeof place.latitude === 'number' && typeof place.longitude === 'number' && isOnMap(place.longitude, place.latitude),
    )
    .map((place) => ({ place, ...project(place.longitude, place.latitude) }))
    // North to south, then west to east, so tabbing through the pins follows the map.
    .sort((a, b) => a.y - b.y || a.x - b.x);

  const [activeSlug, setActiveSlug] = useState<string | null>(pins[0]?.place.slug ?? destinations[0]?.slug ?? null);
  const active = destinations.find((place) => place.slug === activeSlug) ?? destinations[0] ?? null;

  // The outline draws itself the first time the map scrolls into view.
  useEffect(() => {
    if (!rootRef.current) return;
    return revealOnScroll(rootRef.current, 'data-map', '0px 0px -25% 0px');
  }, []);

  const select = (slug: string) => {
    setActiveSlug(slug);
    // On phones the list is a swipe row: bring the chosen name into view without moving the page.
    const list = listRef.current;
    if (!list || list.scrollWidth <= list.clientWidth) return;
    const chip = Array.from(list.querySelectorAll<HTMLElement>('[data-slug]')).find((node) => node.dataset.slug === slug);
    if (chip) list.scrollTo({ left: chip.offsetLeft - (list.clientWidth - chip.offsetWidth) / 2, behavior: 'smooth' });
  };

  return (
    <div
      ref={rootRef}
      data-tone={tone}
      className={cn('tz-map grid gap-4 lg:grid-cols-12 lg:items-center lg:gap-12', styles.root, paper && styles.paper, className)}
    >
      <div className={cn('lg:col-span-7', paper && styles.board)}>
        <div className="relative mx-auto aspect-square w-full max-w-[46rem]">
          <svg viewBox={`0 0 ${MAP_SIZE} ${MAP_SIZE}`} role="img" aria-label={mapLabel} className="absolute inset-0 size-full overflow-visible">
            <defs>
              <clipPath id="tz-land-clip">
                <path d={LAND_PATH} />
              </clipPath>
              <pattern id="tz-contour" width="140" height="46" patternUnits="userSpaceOnUse" patternTransform="rotate(-16)">
                <path d="M0 12C24 2 46 2 70 12S116 22 140 12" />
                <path d="M0 34C20 42 50 44 70 34S118 24 140 34" />
              </pattern>
              <linearGradient id="tz-fade-victoria" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1={FADE_VICTORIA.from} y2={FADE_VICTORIA.to}>
                <stop offset="0" className="tz-water-stop" />
                <stop offset="1" className="tz-water-stop" stopOpacity="0" />
              </linearGradient>
              <linearGradient id="tz-fade-nyasa" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1={FADE_NYASA.from} y2={FADE_NYASA.to}>
                <stop offset="0" className="tz-water-stop" />
                <stop offset="1" className="tz-water-stop" stopOpacity="0" />
              </linearGradient>
            </defs>

            {/* Graticule, as on a survey sheet */}
            <g className="tz-grid" aria-hidden="true">
              {MERIDIANS.map((line) => (
                <g key={line.label}>
                  <line x1={line.x} x2={line.x} y1="18" y2={MAP_SIZE - 36} />
                  <text x={line.x} y="12" textAnchor="middle">
                    {line.label}
                  </text>
                </g>
              ))}
              {PARALLELS.map((line) => (
                <g key={line.label}>
                  <line x1="26" x2={MAP_SIZE - 4} y1={line.y} y2={line.y} />
                  <text x="0" y={line.y + 3}>
                    {line.label}
                  </text>
                </g>
              ))}
            </g>

            <g className="tz-body">
              {/* The big lakes sit under the land, so only their open water shows */}
              <path d={LAKE_VICTORIA_PATH} fill="url(#tz-fade-victoria)" />
              <path d={LAKE_TANGANYIKA_PATH} className="tz-water tz-shore" />
              <path d={LAKE_NYASA_PATH} fill="url(#tz-fade-nyasa)" />

              <path d={LAND_PATH} className="tz-land" />
              <g clipPath="url(#tz-land-clip)" aria-hidden="true">
                <rect width={MAP_SIZE} height={MAP_SIZE} fill="url(#tz-contour)" className="tz-contour" />
                {HIGH_GROUND.map(([lon, lat, radius, tilt]) => (
                  <g key={`${lon}-${lat}`} {...at(lon, lat, tilt)} className="tz-rings">
                    <ellipse rx={radius} ry={radius * 0.72} />
                    <ellipse rx={radius * 0.64} ry={radius * 0.44} cx={radius * 0.06} />
                    <ellipse rx={radius * 0.3} ry={radius * 0.2} cx={radius * 0.1} cy={-radius * 0.03} />
                  </g>
                ))}
              </g>
              {SMALL_LAKE_PATHS.map((d) => (
                <path key={d} d={d} className="tz-pool" />
              ))}
              {ISLAND_PATHS.map((d) => (
                <path key={d} d={d} className="tz-land tz-island" />
              ))}
            </g>

            {/* The line the pen draws */}
            <path d={LAND_PATH} pathLength={1} className="tz-outline" />
            <line x1={BORDER_1S.from.x} y1={BORDER_1S.from.y} x2={BORDER_1S.to.x} y2={BORDER_1S.to.y} className="tz-border" />

            <g className="tz-names" aria-hidden="true">
              <text {...at(32.95, -1.55)} textAnchor="middle">
                {places.victoria}
              </text>
              <text {...at(29.6, -6.45, 67)} textAnchor="middle">
                {places.tanganyika}
              </text>
              <text {...at(34.3, -10.5, 80)} textAnchor="middle">
                {places.nyasa}
              </text>
              <text {...at(40.25, -9.45, -78)} textAnchor="middle" className="tz-ocean">
                {places.ocean}
              </text>
              <text {...at(39.72, -6.12)}>{places.zanzibar}</text>
              <text {...at(40.0, -5.15)}>{places.pemba}</text>
              <text {...at(40.02, -7.78)}>{places.mafia}</text>
            </g>

            {/* North arrow and scale bar */}
            <g className="tz-furniture" aria-hidden="true">
              <g transform={`translate(${MAP_SIZE - 62} 74)`}>
                <circle r="17" />
                <path d="M0 -24L5 4 0 0 -5 4Z" className="tz-north" />
                <text y="-30" textAnchor="middle">
                  N
                </text>
              </g>
              <g transform={`translate(30 ${MAP_SIZE - 22})`}>
                <path d={`M0 -5V0H${SCALE_200KM}V-5M${SCALE_200KM / 2} -3V0`} />
                <text x={SCALE_200KM + 8} y="3">
                  200 km
                </text>
              </g>
            </g>
          </svg>

          {pins.map(({ place, x, y }, index) => {
            const isActive = place.slug === active?.slug;
            return (
              <button
                key={place.slug}
                type="button"
                className="tz-pin"
                data-active={isActive}
                data-side={x > MAP_SIZE * 0.72 ? 'left' : x < MAP_SIZE * 0.2 ? 'right' : 'centre'}
                style={{ left: `${(x / MAP_SIZE) * 100}%`, top: `${(y / MAP_SIZE) * 100}%`, '--pin-i': index } as CSSProperties}
                aria-label={place.name}
                aria-pressed={isActive}
                onClick={() => select(place.slug)}
                onFocus={() => select(place.slug)}
                onPointerEnter={(event) => {
                  if (event.pointerType === 'mouse') select(place.slug);
                }}
              >
                <span className="tz-pin-pulse" aria-hidden="true" />
                <span className="tz-pin-dot" aria-hidden="true" />
                <span className="tz-pin-tag" aria-hidden="true">
                  {place.name}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {active && (
        <div className="flex min-w-0 flex-col gap-3 lg:col-span-5 lg:gap-0">
          {/* Phones: the place in focus as one compact card. Desktop: a photo with the story beside the map. */}
          <div aria-live="polite">
            <div
              key={active.slug}
              className={cn(
                'rise-in flex gap-3.5 rounded-[20px] border p-3 lg:block lg:rounded-none lg:border-0 lg:bg-transparent lg:p-0 lg:shadow-none',
                paper ? 'border-ink/8 bg-paper shadow-card' : 'bg-deep/95 hairline',
              )}
            >
              <div
                className={cn(
                  'relative aspect-square w-[6.25rem] shrink-0 overflow-hidden rounded-[14px] sm:w-32 lg:aspect-[3/2] lg:w-full lg:rounded-card',
                  paper ? 'bg-sand lg:shadow-card' : 'bg-forest',
                )}
              >
                {active.heroImageUrl ? (
                  <Photo src={active.heroImageUrl} alt={active.heroImageAlt ?? ''} fill quality={60} sizes="(min-width: 1024px) 36vw, 128px" />
                ) : (
                  <div className={cn('absolute inset-0', paper ? 'contour-lines' : 'contour-lines-light')} aria-hidden="true" />
                )}
              </div>
              <div className="flex min-w-0 flex-col lg:mt-6">
                {active.region && (
                  <p className={cn('flex items-center gap-1.5 text-[0.8125rem]', paper ? 'text-ink/65' : 'text-mist')}>
                    <MapPin className={cn('size-3.5 shrink-0', paper ? 'text-teal' : 'text-sun')} strokeWidth={1.75} aria-hidden="true" />
                    <span className="truncate">{active.region}</span>
                  </p>
                )}
                <Heading className={cn('mt-0.5 text-[1.3rem] leading-[1.1] lg:mt-1.5 lg:text-[2.4rem] lg:leading-[1.05]', paper ? 'text-ink' : 'text-paper')}>
                  {active.name}
                </Heading>
                {active.summary && (
                  <p
                    className={cn(
                      'mt-1 line-clamp-2 text-[0.875rem] leading-snug lg:mt-3 lg:line-clamp-none lg:max-w-[46ch] lg:text-base lg:leading-relaxed',
                      paper ? 'text-ink/70' : 'text-sand/90',
                    )}
                  >
                    {active.summary}
                  </p>
                )}
                <Link
                  href={`/destinations/${active.slug}`}
                  className={cn(
                    'group mt-auto inline-flex min-h-11 w-fit items-center gap-2 pt-1 text-[0.95rem] font-semibold lg:mt-5 lg:rounded-full lg:px-5 lg:pt-0 lg:transition-colors',
                    paper ? 'text-teal lg:bg-teal lg:text-paper lg:hover:bg-forest' : 'text-sun lg:bg-sun lg:text-night lg:hover:bg-sun-hover',
                  )}
                >
                  {exploreLabel}
                  <span className="sr-only">: {active.name}</span>
                  <ArrowRight className="size-4 transition-transform duration-500 ease-out-soft group-hover:translate-x-1" strokeWidth={1.75} aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>

          {/* Phones: a swipe row of chips, shown above the card. Desktop: a numbered list under the story. */}
          {destinations.length > 1 && (
            <ul
              ref={listRef}
              aria-label={listLabel}
              className={cn(
                styles.chips,
                'order-first -mx-4 px-4 lg:order-none lg:mx-0 lg:mt-8 lg:grid lg:grid-cols-2 lg:gap-x-8 lg:gap-y-0 lg:overflow-visible lg:border-t lg:px-0 lg:py-0',
                paper ? 'lg:border-ink/12' : 'lg:hairline',
              )}
            >
              {destinations.map((place, index) => {
                const isActive = place.slug === active.slug;
                return (
                  <li key={place.slug} className="shrink-0 lg:min-w-0">
                    <button
                      type="button"
                      data-slug={place.slug}
                      aria-pressed={isActive}
                      onClick={() => select(place.slug)}
                      className={cn(
                        styles.chip,
                        'lg:min-h-12 lg:w-full lg:gap-3 lg:whitespace-normal lg:!rounded-none lg:!border-x-0 lg:!border-t-0 lg:!bg-transparent lg:!px-0 lg:text-left lg:text-[0.95rem] lg:leading-snug',
                        paper
                          ? isActive
                            ? 'border-transparent bg-teal text-paper lg:border-ink/12 lg:text-ink'
                            : 'border-ink/12 bg-paper text-ink/80 hover:border-ink/30 lg:text-ink/65 lg:hover:text-ink'
                          : isActive
                            ? 'border-transparent bg-sun text-night lg:text-paper lg:hairline'
                            : 'bg-paper/5 text-mist hairline hover:text-paper',
                      )}
                    >
                      <span
                        className={cn(
                          'hidden w-6 font-display text-[0.95rem] lg:inline',
                          isActive ? (paper ? 'text-teal' : 'text-sun') : paper ? 'text-ink/40' : 'text-mist/60',
                        )}
                        aria-hidden="true"
                      >
                        {String(index + 1).padStart(2, '0')}
                      </span>
                      {place.name}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
