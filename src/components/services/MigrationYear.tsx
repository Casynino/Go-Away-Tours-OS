'use client';
// "The Great Migration through the year": pick a month, a herd marker moves round a sketch of the Serengeti
// and the text says where the herds usually are. General guidance only; the rains set the real timing.
// Usage: <MigrationYear months={[{ short, name, where, what }] (12)} labels={…} />

import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/cn';

type Season = 'warm' | 'longRains' | 'dry' | 'shortRains';

export type MigrationMonth = { short: string; name: string; where: string; what: string };

export type MigrationYearProps = {
  months: MigrationMonth[];
  labels: {
    group: string;
    previous: string;
    next: string;
    map: string;
    sketch: string;
    north: string;
    northHint: string;
    west: string;
    westHint: string;
    centre: string;
    centreHint: string;
    south: string;
    southHint: string;
    border: string;
    seasons: Record<Season, string>;
  };
  /** Month shown first, 0 = January. */
  initial?: number;
};

// Where the marker sits each month, January first. A sketch of the usual clockwise loop, not a survey.
const SPOTS: ReadonlyArray<readonly [number, number]> = [
  [255, 380], [232, 398], [212, 366], [190, 310], [140, 262], [85, 238],
  [150, 160], [190, 92], [225, 74], [262, 102], [285, 210], [275, 320],
];

const SEASONS: readonly Season[] = ['warm', 'warm', 'longRains', 'longRains', 'longRains', 'dry', 'dry', 'dry', 'dry', 'dry', 'shortRains', 'shortRains'];

const SEASON_TONE: Record<Season, string> = {
  warm: 'bg-sand/60',
  longRains: 'bg-lagoon',
  dry: 'bg-sun',
  shortRains: 'bg-mist',
};

// Small offsets that make one marker read as a scattered herd.
const HERD: ReadonlyArray<readonly [number, number, number]> = [
  [0, 0, 4.2], [-11, 5, 3], [9, -7, 3.2], [12, 8, 2.6], [-8, -10, 2.6], [-17, -3, 2.1], [3, 14, 2.2], [19, -1, 2],
];

/** A closed smooth curve through the points (Catmull-Rom turned into cubic Béziers). */
function loopPath(points: ReadonlyArray<readonly [number, number]>): string {
  const n = points.length;
  const at = (i: number) => points[(i + n) % n];
  let d = `M${at(0)[0]} ${at(0)[1]}`;
  for (let i = 0; i < n; i += 1) {
    const [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += `C${c1[0].toFixed(1)} ${c1[1].toFixed(1)} ${c2[0].toFixed(1)} ${c2[1].toFixed(1)} ${p2[0]} ${p2[1]}`;
  }
  return `${d}Z`;
}

const LOOP = loopPath(SPOTS);

export function MigrationYear({ months, labels, initial = 6 }: MigrationYearProps) {
  const count = Math.min(months.length, SPOTS.length);
  const [active, setActive] = useState(initial < count ? initial : 0);
  if (count === 0) return null;

  const month = months[active];
  const [x, y] = SPOTS[active];
  const season = SEASONS[active];
  const step = (by: number) => setActive((current) => (current + by + count) % count);

  const zones = [
    { key: 'north', title: labels.north, hint: labels.northHint, x: -62, y: 78, to: [150, 88] },
    { key: 'west', title: labels.west, hint: labels.westHint, x: -62, y: 318, to: [62, 262] },
    { key: 'centre', title: labels.centre, hint: labels.centreHint, x: 338, y: 196, to: [240, 232] },
    { key: 'south', title: labels.south, hint: labels.southHint, x: 338, y: 392, to: [282, 392] },
  ] as const;

  return (
    <div>
      <div className="grid items-center gap-x-12 gap-y-8 lg:grid-cols-12">
        <figure className="mx-auto w-full max-w-md lg:col-span-5 lg:max-w-none">
          <svg viewBox="-70 0 520 470" role="img" aria-label={`${labels.map}: ${month.name}, ${month.where}`} className="h-auto w-full">
            {/* The ecosystem, as a loose outline. */}
            <path
              d="M150 40C210 20 290 40 300 110 310 170 330 250 320 330 312 400 270 440 215 430 170 422 180 360 150 320 120 285 50 290 40 240 32 200 90 190 120 150 140 120 110 60 150 40Z"
              className="fill-forest/70 stroke-mist/35"
              strokeWidth="1.2"
            />
            {/* Border and the two rivers. */}
            <path d="M96 62C150 40 240 30 322 66" className="stroke-mist/45" strokeWidth="1" strokeDasharray="3 5" fill="none" />
            <text x="330" y="60" className="fill-mist/70 text-[18px] sm:text-[13px]">{labels.border}</text>
            <path d="M128 104c22-12 40 8 62-2s40-16 62-6 30 4 40 0" className="stroke-lagoon" strokeWidth="2.2" strokeLinecap="round" fill="none" />
            <path d="M44 246c20-10 34 6 54-2s30-14 52-8" className="stroke-lagoon" strokeWidth="2.2" strokeLinecap="round" fill="none" />

            {/* The usual loop, and a tick for each month. */}
            <path d={LOOP} className="stroke-sun/45" strokeWidth="1.4" strokeDasharray="2 7" strokeLinecap="round" fill="none" />
            {SPOTS.slice(0, count).map(([sx, sy], i) => (
              <circle key={months[i].short} cx={sx} cy={sy} r={i === active ? 0 : 2.4} className="fill-paper/55" />
            ))}

            {zones.map((zone) => (
              <g key={zone.key}>
                <line x1={zone.x < 0 ? zone.x + 62 : zone.x - 6} y1={zone.y - 4} x2={zone.to[0]} y2={zone.to[1]} className="stroke-mist/30" strokeWidth="1" />
                <text x={zone.x} y={zone.y} className="fill-paper font-display text-[24px] sm:text-[19px]">{zone.title}</text>
                {/* Too small to read once the sketch is scaled to a phone: there the hints are listed under it. */}
                <text x={zone.x} y={zone.y + 18} className="hidden fill-mist text-[12.5px] sm:block">{zone.hint}</text>
              </g>
            ))}

            {/* The herd. Moves with a CSS transform so the change of month is a journey, not a jump. */}
            <g className="transition-transform duration-[1100ms] ease-out-soft" style={{ transform: `translate(${x}px, ${y}px)` }}>
              <circle r="27" className="fill-night/40 stroke-sun/60" strokeWidth="1" />
              {HERD.map(([dx, dy, r]) => (
                <circle key={`${dx}-${dy}`} cx={dx} cy={dy} r={r} className="fill-sun" />
              ))}
            </g>
          </svg>
          <figcaption className="mt-1 text-center font-script text-[1.35rem] leading-none text-sun/90 lg:text-left">{labels.sketch}</figcaption>
          <dl className="mt-5 grid grid-cols-2 gap-x-6 border-t border-mist/15 sm:hidden">
            {zones.map((zone) => (
              <div key={zone.key} className="border-b border-mist/15 py-2.5">
                <dt className="font-display text-[1.05rem] leading-tight text-paper">{zone.title}</dt>
                <dd className="text-[0.8125rem] text-mist">{zone.hint}</dd>
              </div>
            ))}
          </dl>
        </figure>

        <div className="lg:col-span-7" aria-live="polite">
          <p className="flex items-center gap-3 text-[0.8125rem] font-semibold text-sand">
            <span aria-hidden className={cn('size-2.5 rounded-full', SEASON_TONE[season])} />
            {labels.seasons[season]}
          </p>
          <p key={active} className="rise-in mt-2 font-display text-[clamp(3.25rem,9vw,6.5rem)] leading-[0.95] text-paper">
            {month.name}
          </p>
          <h3 key={`where-${active}`} className="rise-in mt-4 text-[clamp(1.35rem,2.4vw,1.85rem)] leading-tight text-sun">
            {month.where}
          </h3>
          <p key={`what-${active}`} className="rise-in mt-3 max-w-[56ch] text-[1.0625rem] leading-relaxed text-sand" style={{ animationDelay: '80ms' }}>
            {month.what}
          </p>
          <div className="mt-6 flex gap-2">
            <button
              type="button"
              onClick={() => step(-1)}
              aria-label={labels.previous}
              className="group/btn grid size-11 place-items-center rounded-[10px] border border-mist/30 text-paper transition-colors hover:border-mist/70 hover:bg-paper/5"
            >
              <ChevronLeft aria-hidden strokeWidth={1.5} className="size-5 transition-transform duration-300 group-hover/btn:-translate-x-0.5" />
            </button>
            <button
              type="button"
              onClick={() => step(1)}
              aria-label={labels.next}
              className="group/btn grid size-11 place-items-center rounded-[10px] border border-mist/30 text-paper transition-colors hover:border-mist/70 hover:bg-paper/5"
            >
              <ChevronRight aria-hidden strokeWidth={1.5} className="size-5 transition-transform duration-300 group-hover/btn:translate-x-0.5" />
            </button>
          </div>
        </div>
      </div>

      {/* The year as one strip. The coloured tick is the season. */}
      <ul
        aria-label={labels.group}
        className="-mx-4 mt-10 flex snap-x overflow-x-auto border-t px-4 hairline [scrollbar-width:none] md:mx-0 md:grid md:grid-cols-12 md:overflow-visible md:px-0 [&::-webkit-scrollbar]:hidden"
      >
        {months.slice(0, count).map((item, i) => {
          const on = i === active;
          return (
            <li key={item.short} className="shrink-0 snap-start">
              <button
                type="button"
                aria-pressed={on}
                aria-label={item.name}
                onClick={() => setActive(i)}
                className={cn(
                  'relative flex min-h-14 w-16 flex-col items-center justify-center gap-1.5 pt-3 text-sm font-semibold transition-colors duration-300 md:w-full',
                  on ? 'text-sun' : 'text-mist hover:text-paper',
                )}
              >
                <span
                  aria-hidden
                  className={cn('absolute inset-x-0 top-0 h-0.5 origin-left bg-sun transition-transform duration-500 ease-out-soft', on ? 'scale-x-100' : 'scale-x-0')}
                />
                <span aria-hidden className={cn('h-1 w-6 rounded-full', SEASON_TONE[SEASONS[i]], !on && 'opacity-60')} />
                {item.short}
              </button>
            </li>
          );
        })}
      </ul>
      <ul className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-[0.8125rem] text-mist">
        {(['warm', 'longRains', 'dry', 'shortRains'] as const).map((key) => (
          <li key={key} className="flex items-center gap-2">
            <span aria-hidden className={cn('h-1 w-6 rounded-full', SEASON_TONE[key])} />
            {labels.seasons[key]}
          </li>
        ))}
      </ul>
    </div>
  );
}
