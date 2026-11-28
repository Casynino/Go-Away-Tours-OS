// A drawn sketch of the country around Moshi: the mountain, the town, the airport and the road from Arusha.
// Points are placed from real coordinates with one simple projection, so distances read true; it is an
// illustration, not a navigation map. Place it on a deep or night surface.

import { cn } from '@/lib/cn';
import styles from './enquiries.module.css';

const SCALE = 480; // viewBox units per degree
const WEST = 36.5;
const NORTH = -2.86;

function at(lon: number, lat: number) {
  return { x: Math.round((lon - WEST) * SCALE), y: Math.round((NORTH - lat) * SCALE) };
}

const KIBO = at(37.355, -3.07);
const MAWENZI = at(37.455, -3.095);
const MOSHI = at(37.34, -3.35);
const AIRPORT = at(37.07, -3.43);
const ARUSHA = at(36.68, -3.37);
const MERU = at(36.75, -3.24);

const RINGS = [1, 1.55, 2.2, 2.95, 3.8];

export type AreaSketchLabels = {
  /** Accessible description of the whole drawing. */
  label: string;
  mountain: string;
  town: string;
  airport: string;
  arusha: string;
  meru: string;
  /** One short handwritten phrase by the pin. */
  note: string;
};

export function AreaSketch({ labels, className }: { labels: AreaSketchLabels; className?: string }) {
  const road = `M${ARUSHA.x} ${ARUSHA.y} C${ARUSHA.x + 70} ${ARUSHA.y + 26} ${AIRPORT.x - 60} ${AIRPORT.y - 18} ${AIRPORT.x} ${AIRPORT.y - 14} S${MOSHI.x - 60} ${MOSHI.y + 22} ${MOSHI.x} ${MOSHI.y}`;

  return (
    <svg viewBox="0 0 580 360" role="img" aria-label={labels.label} className={cn('block h-auto w-full', className)}>
      {/* Contour rings for the two mountains. */}
      <g fill="none" className="stroke-mist/30" strokeWidth="1">
        {RINGS.map((s, i) => (
          <ellipse key={s} cx={KIBO.x + i * 5} cy={KIBO.y + i * 3} rx={26 * s} ry={15 * s} transform={`rotate(-14 ${KIBO.x} ${KIBO.y})`} />
        ))}
        {RINGS.slice(0, 3).map((s) => (
          <ellipse key={s} cx={MERU.x} cy={MERU.y} rx={15 * s} ry={11 * s} />
        ))}
      </g>

      {/* Summits. */}
      <g className="fill-paper">
        <path d={`M${KIBO.x - 9} ${KIBO.y + 6}l9-15 9 15z`} />
        <path d={`M${MAWENZI.x - 6} ${MAWENZI.y + 5}l6-10 6 10z`} className="fill-mist" />
        <path d={`M${MERU.x - 6} ${MERU.y + 5}l6-10 6 10z`} className="fill-mist" />
      </g>
      <text x={KIBO.x - 18} y={KIBO.y - 22} textAnchor="end" className="fill-paper font-display" fontSize="25">
        {labels.mountain}
      </text>
      <text x={MERU.x} y={MERU.y - 14} textAnchor="middle" className="fill-mist font-sans" fontSize="16">
        {labels.meru}
      </text>

      {/* The road from Arusha past the airport to Moshi. */}
      <path d={road} fill="none" className={cn('stroke-sun/80', styles.road)} strokeWidth="2" strokeLinecap="round" />

      <g className="font-sans" fontSize="17">
        <circle cx={ARUSHA.x} cy={ARUSHA.y} r="5" className="fill-night stroke-mist" strokeWidth="2" />
        <text x={ARUSHA.x} y={ARUSHA.y + 27} textAnchor="middle" className="fill-mist">
          {labels.arusha}
        </text>
        <circle cx={AIRPORT.x} cy={AIRPORT.y - 14} r="5" className="fill-night stroke-mist" strokeWidth="2" />
        <text x={AIRPORT.x} y={AIRPORT.y + 13} textAnchor="middle" className="fill-mist">
          {labels.airport}
        </text>
      </g>

      {/* Moshi. */}
      <g transform={`translate(${MOSHI.x} ${MOSHI.y})`}>
        <circle r="8" className="fill-sun [transform-box:fill-box] [transform-origin:center] motion-safe:animate-[tz-pulse_3.6s_ease-out_infinite]" />
        <circle r="7.5" className="fill-sun stroke-night" strokeWidth="2.5" />
        <text x="16" y="7" className="fill-paper font-sans font-semibold" fontSize="21">
          {labels.town}
        </text>
      </g>
      <g aria-hidden="true">
        <text
          x={MOSHI.x + 96}
          y={MOSHI.y + 52}
          textAnchor="middle"
          transform={`rotate(-4 ${MOSHI.x + 96} ${MOSHI.y + 52})`}
          className="fill-sun font-script"
          fontSize="28"
        >
          {labels.note}
        </text>
        <path
          d={`M${MOSHI.x + 54} ${MOSHI.y + 40}c-14-2-26-10-34-22m0 0 1 13m-1-13 12 4`}
          fill="none"
          className="stroke-sun"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
    </svg>
  );
}
