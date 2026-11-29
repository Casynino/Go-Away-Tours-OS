'use client';
// Day-by-day itinerary as a dot-and-line timeline. Each day is a small glass card built on a native <details>,
// so it opens with a tap, Enter or Space and still works with no JavaScript. The script adds "open all / close all".

import { useState, type ReactNode } from 'react';
import { BedDouble, ChevronDown, Clock, MapPin, Utensils } from 'lucide-react';
import type { ItineraryDayData } from '@/lib/catalog';
import { Photo } from '@/components/media/Photo';
import { cn } from '@/lib/cn';
import styles from './tours.module.css';
import { QUIET } from './ui';

export type ItineraryLabels = {
  /** "Day {day}" with the number already filled in, one per day in order. */
  days: string[];
  expandAll: string;
  collapseAll: string;
  activities: string;
  locations: string;
  accommodation: string;
  meals: string;
  travelTime: string;
};

type Props = {
  days: ItineraryDayData[];
  labels: ItineraryLabels;
  /** The section's heading; "open all days" sits on its row, at the right. */
  heading: ReactNode;
};

export function ItineraryTimeline({ days, labels, heading }: Props) {
  const [open, setOpen] = useState<boolean[]>(() => days.map((_, i) => i === 0));
  const allOpen = open.every(Boolean);

  return (
    <div>
      <div className="flex items-end justify-between gap-4">
        <div className="min-w-0">{heading}</div>
        {days.length > 1 && (
          <button type="button" onClick={() => setOpen(days.map(() => !allOpen))} aria-expanded={allOpen} className={cn(QUIET, '-mb-2 shrink-0 on-world')}>
            {allOpen ? labels.collapseAll : labels.expandAll}
          </button>
        )}
      </div>

      <ol className="mt-4 space-y-2">
        {days.map((day, i) => {
          const isOpen = open[i] ?? false;
          const last = i === days.length - 1;
          const facts = [
            { icon: BedDouble, label: labels.accommodation, value: day.accommodation },
            { icon: Utensils, label: labels.meals, value: day.meals },
            { icon: Clock, label: labels.travelTime, value: day.travelTime },
          ].filter((fact): fact is typeof fact & { value: string } => Boolean(fact.value));

          return (
            <li key={day.dayNumber} className="relative pl-6 sm:pl-8">
              {/* The trail: a dot for the day and a line down to the next one. */}
              {!last && <span aria-hidden className="absolute -bottom-[1.6rem] left-[4.5px] top-[1.9rem] w-px bg-mist/25" />}
              <span
                aria-hidden
                className={cn(
                  'absolute left-0 top-[1.3rem] size-[10px] rounded-full border-2 transition-colors duration-300',
                  isOpen ? 'border-sun bg-sun' : 'border-sun/70 bg-night',
                )}
              />

              <details
                open={isOpen}
                onToggle={(event) => {
                  const next = event.currentTarget.open;
                  setOpen((current) => (current[i] === next ? current : current.map((value, n) => (n === i ? next : value))));
                }}
                className="glass group"
              >
                <summary className="grid min-h-14 cursor-pointer list-none grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 rounded-[14px] px-4 py-3 [&::-webkit-details-marker]:hidden">
                  <h3 className="font-display text-[1.0625rem] leading-[1.2] text-paper sm:text-[1.125rem]">
                    <span className="mb-0.5 block font-sans text-[0.75rem] font-semibold leading-5 tracking-normal text-sun">{labels.days[i]}</span>
                    {day.title}
                  </h3>
                  <ChevronDown aria-hidden className="size-4 shrink-0 text-mist transition-transform duration-300 group-open:rotate-180 group-open:text-sun" strokeWidth={1.75} />
                  {day.locations.length > 0 && (
                    <span className="col-span-2 mt-1 truncate text-[0.8125rem] text-mist group-open:hidden">{day.locations.join(' · ')}</span>
                  )}
                </summary>

                <div className={cn(styles.dayBody, 'grid gap-x-5 gap-y-4 border-t border-white/10 px-4 pb-4 pt-3.5', day.imageUrl && 'sm:grid-cols-[minmax(0,1fr)_11rem] xl:grid-cols-[minmax(0,1fr)_14rem]')}>
                  <div className="min-w-0">
                    {day.description && <p className="max-w-[70ch] text-[0.9063rem] leading-relaxed text-sand/90">{day.description}</p>}

                    {day.locations.length > 0 && (
                      <div className="mt-3 flex gap-2 text-[0.8438rem] text-sand/85">
                        <MapPin aria-hidden className="mt-[0.2rem] size-4 shrink-0 text-sun" strokeWidth={1.75} />
                        <div className="min-w-0">
                          <p className="sr-only">{labels.locations}</p>
                          <ol className="flex flex-wrap items-center gap-x-2 gap-y-0.5 leading-relaxed">
                            {day.locations.map((place, n) => (
                              <li key={`${place}-${n}`} className="flex items-center gap-2">
                                {n > 0 && <span aria-hidden className="h-px w-3 bg-sun/60" />}
                                {place}
                              </li>
                            ))}
                          </ol>
                        </div>
                      </div>
                    )}

                    {day.activities.length > 0 && (
                      <div className="mt-3.5">
                        <p className="text-[0.75rem] font-semibold text-mist">{labels.activities}</p>
                        <ul className="mt-1.5 grid gap-x-6 gap-y-1.5 text-[0.875rem] leading-snug text-sand/90 sm:grid-cols-2">
                          {day.activities.map((activity, n) => (
                            <li key={`${activity}-${n}`} className="flex gap-2.5">
                              <span aria-hidden className="mt-[0.62em] h-px w-3 shrink-0 bg-sun" />
                              {activity}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {facts.length > 0 && (
                      <dl className="mt-4 grid gap-x-5 gap-y-2.5 border-t border-white/10 pt-3 sm:grid-cols-3">
                        {facts.map(({ icon: Icon, label, value }) => (
                          <div key={label} className="flex gap-2">
                            <Icon aria-hidden className="mt-[0.15rem] size-4 shrink-0 text-sun" strokeWidth={1.75} />
                            <div className="min-w-0">
                              <dt className="text-[0.75rem] leading-5 text-mist">{label}</dt>
                              <dd className="text-[0.8438rem] leading-snug text-paper">{value}</dd>
                            </div>
                          </div>
                        ))}
                      </dl>
                    )}
                  </div>

                  {day.imageUrl && (
                    <div className="relative aspect-[16/9] overflow-hidden rounded-[10px] sm:aspect-[4/3] sm:self-start">
                      <Photo src={day.imageUrl} alt={day.imageAlt ?? ''} fill quality={60} sizes="(min-width: 640px) 14rem, 82vw" className="object-cover" />
                    </div>
                  )}
                </div>
              </details>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
