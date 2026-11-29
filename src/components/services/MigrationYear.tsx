'use client';
// "The Great Migration through the year": pick a month, a herd marker moves round a sketch of the Serengeti
// and the text says where the herds usually are. General guidance only; the rains set the real timing.
// One glass panel: the year as a strip of slim month chips, then the sketch beside the month's note.
// Usage: <MigrationYear months={[{ short, name, where, what }] (12)} labels={…} />

import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/cn';
import { STEP } from './ui';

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
  warm: 'bg-ember',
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
  const stripRef = useRef<HTMLUListElement>(null);
  const settled = useRef(false);

  // On a phone the year is a swipe strip: keep the chosen month in the middle of it. Only the strip scrolls,
  // never the page, and the first placement is instant.
  useEffect(() => {
    const strip = stripRef.current;
    const item = strip?.children[active];
    if (!strip || !(item instanceof HTMLElement)) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    strip.scrollTo({ left: item.offsetLeft - (strip.clientWidth - item.offsetWidth) / 2, behavior: settled.current && !reduce ? 'smooth' : 'auto' });
    settled.current = true;
  }, [active]);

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
    <div className="glass p-4 sm:p-5">
      {/* The year as one strip: a swipe row on phones, twelve columns from tablets up. The tick is the season. */}
      <ul
        ref={stripRef}
        aria-label={labels.group}
        className="-mx-4 flex snap-x gap-1 overflow-x-auto px-4 [scrollbar-width:none] md:mx-0 md:grid md:grid-cols-12 md:gap-1.5 md:overflow-visible md:px-0 [&::-webkit-scrollbar]:hidden"
      >
        {months.slice(0, count).map((item, i) => {
          const on = i === active;
          return (
            <li key={item.short} className="shrink-0 snap-center">
              <button
                type="button"
                aria-pressed={on}
                aria-label={item.name}
                onClick={() => setActive(i)}
                className="group/month flex min-h-11 w-[3.1rem] flex-col items-stretch justify-center gap-1.5 md:w-full"
              >
                <span
                  className={cn(
                    'grid h-8 place-items-center rounded-[8px] border text-[0.8125rem] font-semibold transition-colors duration-300',
                    on ? 'border-sun bg-sun text-night' : 'border-white/15 text-sand group-hover/month:border-white/35 group-hover/month:text-paper',
                  )}
                >
                  {item.short}
                </span>
                <span aria-hidden className={cn('h-[3px] rounded-full', SEASON_TONE[SEASONS[i]], !on && 'opacity-50')} />
              </button>
            </li>
          );
        })}
      </ul>

      <div className="mt-4 grid items-center gap-x-8 gap-y-4 md:grid-cols-[minmax(0,21rem)_minmax(0,1fr)] xl:grid-cols-[minmax(0,24rem)_minmax(0,1fr)_minmax(0,15rem)]">
        <figure className="mx-auto w-full max-w-[19rem] md:max-w-none">
          <svg viewBox="-70 0 520 470" role="img" aria-label={`${labels.map}: ${month.name}, ${month.where}`} className="h-auto w-full">
            {/* The ecosystem, as a loose outline. */}
            <path
              d="M150 40C210 20 290 40 300 110 310 170 330 250 320 330 312 400 270 440 215 430 170 422 180 360 150 320 120 285 50 290 40 240 32 200 90 190 120 150 140 120 110 60 150 40Z"
              className="fill-lagoon/15 stroke-mist/45"
              strokeWidth="1.2"
            />
            {/* Border and the two rivers. */}
            <path d="M96 62C150 40 240 30 322 66" className="stroke-mist/50" strokeWidth="1" strokeDasharray="3 5" fill="none" />
            <text x="330" y="60" className="fill-mist text-[19px]">{labels.border}</text>
            <path d="M128 104c22-12 40 8 62-2s40-16 62-6 30 4 40 0" className="stroke-lagoon" strokeWidth="2.2" strokeLinecap="round" fill="none" />
            <path d="M44 246c20-10 34 6 54-2s30-14 52-8" className="stroke-lagoon" strokeWidth="2.2" strokeLinecap="round" fill="none" />

            {/* The usual loop, and a tick for each month. */}
            <path d={LOOP} className="stroke-sun/55" strokeWidth="1.4" strokeDasharray="2 7" strokeLinecap="round" fill="none" />
            {SPOTS.slice(0, count).map(([sx, sy], i) => (
              <circle key={months[i].short} cx={sx} cy={sy} r={i === active ? 0 : 2.4} className="fill-paper/65" />
            ))}

            {zones.map((zone) => (
              <g key={zone.key}>
                <line x1={zone.x < 0 ? zone.x + 62 : zone.x - 6} y1={zone.y - 4} x2={zone.to[0]} y2={zone.to[1]} className="stroke-white/20" strokeWidth="1" />
                <text x={zone.x} y={zone.y} className="fill-paper font-display text-[24px] md:text-[22px]">{zone.title}</text>
                {/* Too small to read once the sketch is scaled to a phone; the text beside it names the place anyway. */}
                <text x={zone.x} y={zone.y + 19} className="hidden fill-mist text-[15.5px] md:block">{zone.hint}</text>
              </g>
            ))}

            {/* The herd. Moves with a CSS transform so the change of month is a journey, not a jump. */}
            <g className="transition-transform duration-[1100ms] ease-out-soft motion-reduce:transition-none" style={{ transform: `translate(${x}px, ${y}px)` }}>
              <circle r="27" className="fill-night/55 stroke-sun/80" strokeWidth="1" />
              {HERD.map(([dx, dy, r]) => (
                <circle key={`${dx}-${dy}`} cx={dx} cy={dy} r={r} className="fill-sun" />
              ))}
            </g>
          </svg>
          <figcaption className="text-center text-[0.75rem] text-mist/80">{labels.sketch}</figcaption>
        </figure>

        <div aria-live="polite">
          <div className="flex items-center justify-between gap-4">
            <p className="flex items-center gap-2 text-[0.8125rem] font-medium text-mist">
              <span aria-hidden className={cn('size-2 rounded-full', SEASON_TONE[season])} />
              {labels.seasons[season]}
            </p>
            <div className="flex gap-1.5">
              <button type="button" onClick={() => step(-1)} aria-label={labels.previous} className={STEP}>
                <ChevronLeft aria-hidden strokeWidth={1.75} className="size-4" />
              </button>
              <button type="button" onClick={() => step(1)} aria-label={labels.next} className={STEP}>
                <ChevronRight aria-hidden strokeWidth={1.75} className="size-4" />
              </button>
            </div>
          </div>
          <p key={active} className="rise-in mt-1 font-display text-[1.9rem] leading-none text-paper sm:text-[2.15rem]">
            {month.name}
          </p>
          <h3 key={`where-${active}`} className="rise-in mt-2 min-h-[2.5em] font-display text-[1.125rem] leading-[1.25] text-sun md:min-h-0 md:text-[1.25rem]">
            {month.where}
          </h3>
          <p key={`what-${active}`} className="rise-in mt-2 min-h-[8em] max-w-[58ch] text-[0.9375rem] leading-relaxed text-sand/90 md:min-h-[5em]" style={{ animationDelay: '80ms' }}>
            {month.what}
          </p>
        </div>

        {/* What the ticks under the months mean. */}
        <ul className="flex flex-wrap gap-x-4 gap-y-1.5 border-t border-white/10 pt-3 text-[0.8125rem] text-mist md:col-span-2 xl:col-span-1 xl:flex-col xl:gap-y-2.5 xl:self-stretch xl:border-l xl:border-t-0 xl:pl-6 xl:pt-0 xl:justify-center">
          {(['warm', 'longRains', 'dry', 'shortRains'] as const).map((key) => (
            <li key={key} className={cn('flex items-center gap-2', key === season && 'text-paper')}>
              <span aria-hidden className={cn('h-[3px] w-5 rounded-full', SEASON_TONE[key])} />
              {labels.seasons[key]}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
