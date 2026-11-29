'use client';
// Interactive map of Tanzania: a pin for each destination, and a detail card for the one in focus.
// Usage: <TanzaniaMap destinations={await listDestinations()} exploreLabel={t('explore')} mapLabel={t('mapLabel')} listLabel={t('places')} />
// tone="night" (default) sits on a night section; tone="paper" is a light expedition map for an ivory sheet.
// Destinations without coordinates still appear in the list, just without a pin.

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { ArrowRight } from 'lucide-react';
import { Link } from '@/i18n/navigation';
import { cn } from '@/lib/cn';
import { Photo } from '@/components/media/Photo';
import { revealOnScroll } from '@/components/motion/observe';
import { ROUTES } from '@/components/site/nav';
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

/** What to show under the place in focus, already translated and formatted. */
export type MapGuide = {
  labels: { hint: string; trips: string; see: string; ask: string };
  places: Record<string, { attractions: string[]; trips: Array<{ href: string; title: string; duration: string }> }>;
};

export type TanzaniaMapProps = {
  /** With this, the map says it can be tapped and lists what to do at the chosen place. */
  guide?: MapGuide;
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
  guide,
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

  const panelRef = useRef<HTMLDivElement>(null);
  const here = active ? guide?.places[active.slug] : undefined;

  // After a tap on a phone the answer sits below the map: bring it up far enough to be seen, keeping the map near.
  const reveal = () => {
    if (!guide || window.matchMedia('(min-width: 768px)').matches) return;
    requestAnimationFrame(() => {
      const top = panelRef.current?.getBoundingClientRect().top;
      if (top === undefined || top <= window.innerHeight * 0.55) return;
      const smooth = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      window.scrollBy({ top: top - window.innerHeight * 0.4, behavior: smooth ? 'smooth' : 'auto' });
    });
  };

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
      className={cn('tz-map grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:items-center md:gap-8 lg:gap-12', styles.root, paper && styles.paper, className)}
    >
      <div className={cn(paper && styles.board)}>
        {guide && <p className="mb-2 text-center text-sm font-medium text-sun">{guide.labels.hint}</p>}
        {/* The map fills its half: nearly edge to edge on phones, large beside the place on wider screens. */}
        <div className={cn('relative mx-auto aspect-square w-full', guide ? 'max-md:-mx-2 max-md:w-[calc(100%+1rem)] max-md:max-w-[34rem] md:max-w-[42rem]' : 'max-w-[25rem]')}>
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
                onClick={() => {
                  select(place.slug);
                  reveal();
                }}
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
        <div ref={panelRef} className="min-w-0">
          {/* The place in focus: one photograph with its name on it. No paragraph: the page it links to tells the story. */}
          <div aria-live="polite">
            <Link
              key={active.slug}
              href={`/destinations/${active.slug}`}
              className={cn('rise-in group relative isolate flex aspect-[16/9] w-full flex-col justify-end overflow-hidden rounded-[14px] p-4 text-paper ring-1 ring-white/10 sm:p-5', guide && 'md:aspect-[16/8]')}
            >
              {active.heroImageUrl ? (
                <Photo
                  src={active.heroImageUrl}
                  alt={active.heroImageAlt ?? ''}
                  fill
                  quality={60}
                  sizes="(min-width: 768px) 40rem, 100vw"
                  className="-z-20 object-cover transition-transform duration-700 group-hover:scale-[1.04]"
                />
              ) : (
                <span aria-hidden className="absolute inset-0 -z-20 bg-forest" />
              )}
              <span aria-hidden className="absolute inset-0 -z-10 bg-linear-to-t from-night/90 via-night/20 to-transparent" />
              {active.region && <span className="truncate text-[0.75rem] font-medium text-sun">{active.region}</span>}
              <span className="mt-0.5 flex items-end justify-between gap-4">
                <Heading className="min-w-0 font-display text-[1.35rem] leading-[1.1] text-paper sm:text-[1.6rem]">{active.name}</Heading>
                <span className="inline-flex shrink-0 items-center gap-1.5 text-[0.875rem] font-semibold">
                  {exploreLabel}
                  <ArrowRight className="size-4 transition-transform duration-500 ease-out-soft group-hover:translate-x-1" strokeWidth={1.75} aria-hidden="true" />
                </span>
              </span>
            </Link>
          </div>

          {/* Every place takes exactly the same room, with three trips or none, so nothing moves when one is tapped. */}
          {guide && (
            <div className="mt-3">
              <p className="line-clamp-2 h-[2.8rem] text-sm leading-[1.4rem] text-paper/85">{here?.attractions.slice(0, 5).join(' · ')}</p>
              <p className="mt-3 text-[0.75rem] font-semibold uppercase leading-5 tracking-[0.12em] text-sun">{guide.labels.trips}</p>
              <ul className="mt-1 h-[10.5rem] overflow-hidden">
                {here?.trips.slice(0, 3).map((trip) => (
                  <li key={trip.href} className="h-14 border-b border-white/12">
                    <Link href={trip.href} className="group flex h-full items-center gap-3">
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[0.9375rem] font-semibold leading-snug text-paper">{trip.title}</span>
                        <span className="block truncate text-xs text-mist">{trip.duration}</span>
                      </span>
                      <ArrowRight className="size-4 shrink-0 text-sun transition-transform group-hover:translate-x-1" strokeWidth={1.75} aria-hidden="true" />
                    </Link>
                  </li>
                ))}
                {(here?.trips.length ?? 0) < 3 && (
                  <li className="h-14">
                    <Link href={ROUTES.plan} className="group flex h-full items-center gap-3 text-sm font-semibold text-sun">
                      <span className="min-w-0 flex-1">{guide.labels.ask}</span>
                      <ArrowRight className="size-4 shrink-0 transition-transform group-hover:translate-x-1" strokeWidth={1.75} aria-hidden="true" />
                    </Link>
                  </li>
                )}
              </ul>
              <div className="h-11">
                {here && here.trips.length > 3 && (
                  <Link href={`/destinations/${active.slug}`} className="inline-flex h-full items-center text-sm font-semibold text-sun">
                    {guide.labels.see}
                  </Link>
                )}
              </div>
            </div>
          )}

          {/* The other places as plain names: one swipe row on phones, a few short lines from tablets up. */}
          {destinations.length > 1 && (
            <ul
              ref={listRef}
              aria-label={listLabel}
              className="mt-2 flex gap-x-5 overflow-x-auto [scrollbar-width:none] md:mt-4 md:flex-wrap md:overflow-visible [&::-webkit-scrollbar]:hidden"
            >
              {destinations.map((place) => {
                const isActive = place.slug === active.slug;
                return (
                  <li key={place.slug} className="shrink-0">
                    <button
                      type="button"
                      data-slug={place.slug}
                      aria-pressed={isActive}
                      onClick={() => select(place.slug)}
                      onPointerEnter={(event) => {
                        if (event.pointerType === 'mouse') select(place.slug);
                      }}
                      className={cn(
                        'inline-flex min-h-11 items-center whitespace-nowrap text-[0.875rem] font-medium underline decoration-transparent decoration-[1.5px] underline-offset-[7px] transition-colors md:min-h-9',
                        isActive ? 'text-sun !decoration-sun/70' : 'text-mist hover:text-paper',
                      )}
                    >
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
