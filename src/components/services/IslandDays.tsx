'use client';
// "Your days on the island": four moments of a Zanzibar day. Choosing one moves the sun along its arc over the
// photograph, fades to that hour's picture and changes the note.
// One glass panel: the photograph on the left (on top on phones), the four-stop timeline and the note beside it.
// Usage: <IslandDays moments={[{ key, label, time, title, body, also, photo }]} labels={{ group, also }} />

import { useState, type ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { H3, PhotoPill } from './ui';

export type IslandMoment = {
  key: string;
  /** Short name for the stop: "Dawn", "Sunset". */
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
};

// Sun position for up to four moments, in degrees either side of noon on the arc.
const ANGLES = [-58, -21, 21, 58] as const;
const CX = 500;
const CY = 620;
const R = 520;

const onArc = (angle: number) => {
  const rad = (angle * Math.PI) / 180;
  // Rounded, so the server and the browser print the same figure whatever their floating point does.
  return { x: Math.round((CX + R * Math.sin(rad)) * 10) / 10, y: Math.round((CY - R * Math.cos(rad)) * 10) / 10 };
};

const FROM = onArc(-68);
const TO = onArc(68);
const ARC = `M${FROM.x.toFixed(1)} ${FROM.y.toFixed(1)}A${R} ${R} 0 0 1 ${TO.x.toFixed(1)} ${TO.y.toFixed(1)}`;

export function IslandDays({ moments, labels }: IslandDaysProps) {
  const list = moments.slice(0, ANGLES.length);
  const [active, setActive] = useState(0);
  if (list.length === 0) return null;
  const moment = list[active];

  return (
    <div className="glass grid gap-4 p-3 sm:gap-6 sm:p-5 md:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
      {/* The photograph, with the sun's path drawn over its sky. */}
      <div className="relative isolate aspect-[16/10] overflow-hidden rounded-[10px] bg-deep md:aspect-auto md:min-h-[19rem]">
        {list.map((item, i) => (
          <div
            key={item.key}
            aria-hidden={i !== active}
            className={cn('absolute inset-0 -z-20 transition-opacity duration-[1200ms] ease-out-soft motion-reduce:transition-none', i === active ? 'opacity-100' : 'opacity-0')}
          >
            {item.photo}
          </div>
        ))}
        <span aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-t from-night/80 via-transparent to-night/35" />

        <svg viewBox="0 0 1000 420" aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-auto w-full">
          <path d={ARC} className="stroke-paper/70" strokeWidth="1.25" strokeDasharray="2 8" strokeLinecap="round" fill="none" vectorEffect="non-scaling-stroke" />
          {list.map((item, i) => {
            const spot = onArc(ANGLES[i]);
            return <circle key={item.key} cx={spot.x} cy={spot.y} r="5" className="fill-paper/80" />;
          })}
          <g
            className="transition-transform duration-[1400ms] ease-out-soft motion-reduce:transition-none"
            style={{ transform: `rotate(${ANGLES[active]}deg)`, transformOrigin: `${CX}px ${CY}px` }}
          >
            <circle cx={CX} cy={CY - R} r="17" className="fill-sun stroke-night/40" strokeWidth="2" />
          </g>
        </svg>

        <div key={moment.key} className="rise-in absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-3 sm:p-4">
          <p className="font-display text-[2.15rem] leading-[0.9] tabular-nums text-paper sm:text-[2.6rem]">{moment.time}</p>
          <PhotoPill>{moment.label}</PhotoPill>
        </div>
      </div>

      <div className="min-w-0 px-1 pb-1 sm:p-0" aria-live="polite">
        {/* The day as four stops on a line. */}
        <ul aria-label={labels.group} className="relative grid" style={{ gridTemplateColumns: `repeat(${list.length}, minmax(0, 1fr))` }}>
          <li aria-hidden className="pointer-events-none absolute inset-x-0 top-[0.8125rem] border-t border-white/15" />
          {list.map((item, i) => {
            const on = i === active;
            return (
              <li key={item.key}>
                <button
                  type="button"
                  aria-pressed={on}
                  onClick={() => setActive(i)}
                  className="group/stop relative flex min-h-[3.75rem] w-full flex-col items-start gap-2 pr-2 pt-2 text-left"
                >
                  <span
                    aria-hidden
                    className={cn(
                      'size-2.5 rounded-full ring-4 transition-colors duration-300',
                      on ? 'bg-sun ring-sun/25' : 'bg-mist/60 ring-deep group-hover/stop:bg-mist',
                    )}
                  />
                  <span className="flex min-w-0 max-w-full flex-col gap-1">
                    <span className={cn('text-[0.875rem] font-semibold tabular-nums leading-none transition-colors duration-300', on ? 'text-sun' : 'text-sand group-hover/stop:text-paper')}>
                      {item.time}
                    </span>
                    <span className={cn('truncate text-[0.75rem] leading-tight', on ? 'text-paper' : 'text-mist')}>{item.label}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>

        <div key={moment.key} className="rise-in mt-3 min-h-[15.5rem] sm:min-h-0">
          <h3 className={H3}>{moment.title}</h3>
          <p className="mt-1.5 max-w-[58ch] text-[0.9375rem] leading-relaxed text-sand/85">{moment.body}</p>
          {moment.also.length > 0 && (
            <div className="mt-3">
              <p className="text-[0.8125rem] font-medium text-sun">{labels.also}</p>
              <ul className="mt-1.5 border-t border-white/10">
                {moment.also.map((line) => (
                  <li key={line} className="flex items-center gap-3 border-b border-white/10 py-2 text-[0.875rem] leading-snug text-sand">
                    <span aria-hidden className="h-px w-3.5 shrink-0 bg-sun" />
                    {line}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
