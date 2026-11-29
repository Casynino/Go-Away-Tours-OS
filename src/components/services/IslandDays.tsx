'use client';
// "Your days on the island": four moments of a Zanzibar day. Choosing one moves the sun along its arc over the
// photograph, fades to that hour's picture and changes the note.
// Phones: heading, photograph, a four-stop timeline for the thumb, then the note. Wide screens: photograph left, the rest right.
// Usage: <IslandDays moments={[{ key, label, time, title, body, also, photo }]} labels={{ group, also }}>{heading}</IslandDays>

import { useState, type ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { Scrim } from '@/components/media/Scrim';
import { PhotoPill } from './ui';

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
  /** The section heading. */
  children?: ReactNode;
};

// Sun position for up to four moments, in degrees either side of noon on the arc.
const ANGLES = [-66, -26, 24, 66] as const;
const CX = 500;
const CY = 620;
const R = 520;

const onArc = (angle: number) => {
  const rad = (angle * Math.PI) / 180;
  return { x: CX + R * Math.sin(rad), y: CY - R * Math.cos(rad) };
};

const FROM = onArc(-76);
const TO = onArc(76);
const ARC = `M${FROM.x.toFixed(1)} ${FROM.y.toFixed(1)}A${R} ${R} 0 0 1 ${TO.x.toFixed(1)} ${TO.y.toFixed(1)}`;

export function IslandDays({ moments, labels, children }: IslandDaysProps) {
  const list = moments.slice(0, ANGLES.length);
  const [active, setActive] = useState(0);
  if (list.length === 0) return null;
  const moment = list[active];

  return (
    <div className="grid gap-x-12 gap-y-4 lg:grid-cols-12 lg:gap-y-7">
      <div className="lg:col-span-5 lg:col-start-8 lg:self-end">{children}</div>

      {/* The photograph, with the sun's path drawn over its sky. */}
      <div className="relative isolate aspect-[4/3] overflow-hidden rounded-[20px] bg-deep shadow-card sm:aspect-[16/9] sm:rounded-card lg:col-span-7 lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:aspect-auto lg:min-h-[34rem]">
        {list.map((item, i) => (
          <div
            key={item.key}
            aria-hidden={i !== active}
            className={cn('absolute inset-0 -z-20 transition-opacity duration-[1200ms] ease-out-soft', i === active ? 'opacity-100' : 'opacity-0')}
          >
            {item.photo}
          </div>
        ))}
        <Scrim kind="head" className="-z-10 h-[46%]" />
        <Scrim kind="foot" className="-z-10 h-[52%]" />

        <svg viewBox="0 0 1000 420" aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-auto w-full">
          <path d={ARC} className="stroke-paper/70" strokeWidth="1.5" strokeDasharray="2 9" strokeLinecap="round" fill="none" vectorEffect="non-scaling-stroke" />
          {list.map((item, i) => {
            const spot = onArc(ANGLES[i]);
            return <circle key={item.key} cx={spot.x} cy={spot.y} r="5" className="fill-paper/80" />;
          })}
          <g
            className="transition-transform duration-[1400ms] ease-out-soft motion-reduce:transition-none"
            style={{ transform: `rotate(${ANGLES[active]}deg)`, transformOrigin: `${CX}px ${CY}px` }}
          >
            <circle cx={CX} cy={CY - R} r="34" className="fill-sun/30" />
            <circle cx={CX} cy={CY - R} r="17" className="fill-sun" />
          </g>
        </svg>

        <div key={moment.key} className="rise-in absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 p-4 sm:p-6 lg:p-8">
          <p className="font-display text-[clamp(3.25rem,11vw,6rem)] leading-[0.85] tabular-nums text-paper">{moment.time}</p>
          <PhotoPill className="mb-1">{moment.label}</PhotoPill>
        </div>
      </div>

      <div className="lg:col-span-5 lg:col-start-8 lg:self-start" aria-live="polite">
        {/* The day as four stops on a line. */}
        <ul aria-label={labels.group} className="relative grid" style={{ gridTemplateColumns: `repeat(${list.length}, minmax(0, 1fr))` }}>
          <li aria-hidden className="pointer-events-none absolute inset-x-0 top-[1.0625rem] h-px bg-ink/15" />
          {list.map((item, i) => {
            const on = i === active;
            return (
              <li key={item.key}>
                <button
                  type="button"
                  aria-pressed={on}
                  onClick={() => setActive(i)}
                  className="group/stop relative flex min-h-[4.25rem] w-full flex-col items-start gap-2 pr-2 pt-3 text-left"
                >
                  <span
                    aria-hidden
                    className={cn(
                      'size-2.5 rounded-full outline outline-4 transition-colors duration-300',
                      on ? 'bg-sun outline-sun/30' : 'bg-ink/30 outline-paper group-hover/stop:bg-ink/60',
                    )}
                  />
                  <span className="flex min-w-0 max-w-full flex-col gap-0.5">
                    <span
                      className={cn(
                        'text-[0.94rem] font-semibold tabular-nums leading-none transition-colors duration-300',
                        on ? 'text-ink' : 'text-ink/55 group-hover/stop:text-ink',
                      )}
                    >
                      {item.time}
                    </span>
                    <span className={cn('truncate text-[0.8125rem] leading-tight max-sm:sr-only', on ? 'text-teal' : 'text-ink/55')}>{item.label}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>

        <div key={moment.key} className="rise-in mt-2 sm:mt-4">
          <h3 className="text-[1.375rem] leading-tight text-ink md:text-[1.75rem]">{moment.title}</h3>
          <p className="mt-2 max-w-[54ch] leading-relaxed text-ink/75">{moment.body}</p>
          {moment.also.length > 0 && (
            <div className="mt-4">
              <p className="text-[0.8125rem] font-semibold text-ink/60">{labels.also}</p>
              <ul className="mt-1.5 border-t border-ink/10">
                {moment.also.map((line) => (
                  <li key={line} className="flex items-center gap-3 border-b border-ink/10 py-2.5 text-[0.94rem] leading-snug text-ink">
                    <span aria-hidden className="h-px w-4 shrink-0 bg-sun" />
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
