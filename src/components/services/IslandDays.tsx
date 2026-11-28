'use client';
// "Your days on the island": four moments of a Zanzibar day. Choosing one moves the sun along its arc,
// fades the photograph and changes the note.
// Usage: <IslandDays moments={[{ key, label, time, title, body, also, photo }]} labels={{ group, also }} />

import { useState, type ReactNode } from 'react';
import { cn } from '@/lib/cn';

export type IslandMoment = {
  key: string;
  /** Short name for the tab: "Dawn", "Sunset". */
  label: string;
  /** Clock time as written for the reader: "6:30". */
  time: string;
  title: string;
  body: string;
  also: string[];
  photo: ReactNode;
};

export type IslandDaysProps = {
  moments: IslandMoment[];
  labels: { group: string; also: string };
  children?: ReactNode;
};

// Sun position for up to four moments, in degrees either side of noon on the arc.
const ANGLES = [-74, -34, 26, 75] as const;
const CX = 500;
const CY = 560;
const R = 460;

const onArc = (angle: number) => {
  const rad = (angle * Math.PI) / 180;
  return { x: CX + R * Math.sin(rad), y: CY - R * Math.cos(rad) };
};

export function IslandDays({ moments, labels, children }: IslandDaysProps) {
  const list = moments.slice(0, ANGLES.length);
  const [active, setActive] = useState(0);
  if (list.length === 0) return null;
  const moment = list[active];

  return (
    <div className="relative isolate flex min-h-[max(86dvh,40rem)] flex-col justify-end overflow-hidden bg-night text-paper">
      {list.map((item, i) => (
        <div
          key={item.key}
          aria-hidden={i !== active}
          className={cn('absolute inset-0 -z-20 transition-opacity duration-[1400ms] ease-out-soft', i === active ? 'opacity-100' : 'opacity-0')}
        >
          {item.photo}
        </div>
      ))}
      <div aria-hidden className="absolute inset-0 -z-10 bg-linear-to-t from-night via-night/60 to-night/25" />

      {/* The sun's path over the island. */}
      <svg viewBox="0 0 1000 500" aria-hidden className="pointer-events-none absolute inset-x-0 top-16 -z-10 mx-auto h-auto w-full max-w-5xl lg:top-10">
        <path d={`M${onArc(-82).x} ${onArc(-82).y}A${R} ${R} 0 0 1 ${onArc(82).x} ${onArc(82).y}`} className="stroke-paper/45" strokeWidth="1.2" strokeDasharray="2 8" strokeLinecap="round" fill="none" />
        {list.map((item, i) => {
          const spot = onArc(ANGLES[i]);
          return <circle key={item.key} cx={spot.x} cy={spot.y} r="4" className="fill-paper/70" />;
        })}
        <g className="transition-transform duration-[1600ms] ease-out-soft" style={{ transform: `rotate(${ANGLES[active]}deg)`, transformOrigin: `${CX}px ${CY}px` }}>
          <circle cx={CX} cy={CY - R} r="30" className="fill-sun/25" />
          <circle cx={CX} cy={CY - R} r="15" className="fill-sun" />
        </g>
      </svg>

      <div className="mx-auto w-full max-w-7xl px-safe pb-8 pt-52 lg:px-10 lg:pb-12">
        {children}
        <div className="mt-8 grid items-end gap-x-10 gap-y-6 lg:grid-cols-12" aria-live="polite">
          <div key={moment.key} className="rise-in lg:col-span-7">
            <p className="font-display text-[clamp(3.5rem,10vw,7rem)] leading-[0.9] tabular-nums text-sun">{moment.time}</p>
            <h3 className="mt-3 text-[clamp(1.6rem,3vw,2.3rem)] leading-tight text-paper">{moment.title}</h3>
            <p className="mt-3 max-w-[54ch] text-[1.0625rem] leading-relaxed text-sand">{moment.body}</p>
          </div>
          {moment.also.length > 0 && (
            <div key={`also-${moment.key}`} className="rise-in lg:col-span-4 lg:col-start-9" style={{ animationDelay: '120ms' }}>
              <p className="text-sm text-mist">{labels.also}</p>
              <ul className="mt-2 border-t border-paper/25">
                {moment.also.map((line) => (
                  <li key={line} className="border-b border-paper/25 py-3 text-paper">
                    {line}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <ul aria-label={labels.group} className="mt-9 grid border-t border-paper/25" style={{ gridTemplateColumns: `repeat(${list.length}, minmax(0, 1fr))` }}>
          {list.map((item, i) => {
            const on = i === active;
            return (
              <li key={item.key}>
                <button
                  type="button"
                  aria-pressed={on}
                  onClick={() => setActive(i)}
                  className={cn(
                    'relative flex min-h-14 w-full min-w-0 flex-col items-start justify-center gap-0.5 pr-2 pt-3 text-left transition-colors duration-300',
                    on ? 'text-paper' : 'text-mist hover:text-paper',
                  )}
                >
                  <span aria-hidden className={cn('absolute inset-x-0 top-0 h-0.5 origin-left bg-sun transition-transform duration-700 ease-out-soft', on ? 'scale-x-100' : 'scale-x-0')} />
                  <span className={cn('text-[0.8125rem] tabular-nums', on ? 'text-sun' : 'text-mist/80')}>{item.time}</span>
                  <span className="w-full min-w-0 hyphens-auto break-words text-[0.8125rem] font-semibold leading-tight sm:text-base">{item.label}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
