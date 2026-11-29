// A small drawn locator: the outline of Tanzania with one pin on Moshi. Uses the same geometry and projection as
// TanzaniaMap, so the pin sits where the town really is. tone="paper" (default) is ink on warm paper for a sheet;
// tone="night" is the pale-on-teal version for a dark surface. The svg fills its parent and keeps the north-east
// (where Moshi is) in view when the box is wider than it is tall.
import {
  ISLAND_PATHS,
  LAKE_NYASA_PATH,
  LAKE_TANGANYIKA_PATH,
  LAKE_VICTORIA_PATH,
  LAND_PATH,
  MAP_SIZE,
  SMALL_LAKE_PATHS,
  project,
} from '@/components/catalog/tanzania-geo';
import { cn } from '@/lib/cn';

// Moshi town centre.
const MOSHI = project(37.34, -3.35);

const INK = {
  paper: {
    water: 'fill-[color-mix(in_oklab,var(--color-mist)_62%,var(--color-paper))]',
    land: 'fill-[color-mix(in_oklab,var(--color-sand)_86%,var(--color-sun))] stroke-teal/75',
    island: 'fill-[color-mix(in_oklab,var(--color-sand)_86%,var(--color-sun))] stroke-teal/60',
    note: 'fill-teal stroke-teal',
    ring: 'stroke-paper',
    town: 'fill-ink',
  },
  night: {
    water: 'fill-lagoon/30',
    land: 'fill-forest stroke-mist/70',
    island: 'fill-forest stroke-mist/60',
    note: 'fill-sun stroke-sun',
    ring: 'stroke-night',
    town: 'fill-paper',
  },
} as const;

type Props = { label: string; townLabel: string; note: string; tone?: keyof typeof INK; className?: string };

export function MoshiLocator({ label, townLabel, note, tone = 'paper', className }: Props) {
  const { x, y } = MOSHI;
  const ink = INK[tone];
  return (
    <svg
      viewBox={`0 0 ${MAP_SIZE} ${MAP_SIZE}`}
      preserveAspectRatio="xMaxYMin slice"
      role="img"
      aria-label={label}
      className={cn('block size-full', className)}
    >
      <g className={ink.water}>
        <path d={LAKE_VICTORIA_PATH} />
        <path d={LAKE_TANGANYIKA_PATH} />
        <path d={LAKE_NYASA_PATH} />
      </g>
      <path d={LAND_PATH} className={ink.land} strokeWidth="1.5" strokeLinejoin="round" />
      {SMALL_LAKE_PATHS.map((d) => (
        <path key={d} d={d} className={ink.water} />
      ))}
      {ISLAND_PATHS.map((d) => (
        <path key={d} d={d} className={ink.island} strokeWidth="1.1" />
      ))}

      {/* The handwritten note and its arrow sit north-east of the pin, outside the border. */}
      <g aria-hidden="true" className={ink.note}>
        <text
          x={x + 62}
          y={y - 84}
          textAnchor="middle"
          transform={`rotate(-5 ${x + 62} ${y - 84})`}
          className="font-script"
          stroke="none"
          fontSize="38"
        >
          {note}
        </text>
        <path
          d={`M${x + 70} ${y - 68}c4 22-12 40-46 52m0 0 15-1m-15 1 7-13`}
          fill="none"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>

      <g transform={`translate(${x} ${y})`}>
        <circle
          r="8"
          className="fill-sun [transform-box:fill-box] [transform-origin:center] motion-safe:animate-[tz-pulse_3.6s_ease-out_infinite]"
        />
        <circle r="7.5" className={cn('fill-sun', ink.ring)} strokeWidth="3" />
        <text x="-18" y="8" textAnchor="end" className={cn('font-sans font-semibold', ink.town)} fontSize="24">
          {townLabel}
        </text>
      </g>
    </svg>
  );
}
