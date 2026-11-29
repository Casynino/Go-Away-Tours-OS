'use client';
// Day-by-day itinerary as a dot-and-line timeline of native <details>, so every day opens with a tap, Enter
// or Space and still works with no JavaScript. The script adds "open all / close all".

import { useState, type ReactNode } from 'react';
import { BedDouble, ChevronDown, Clock, MapPin, Utensils } from 'lucide-react';
import type { ItineraryDayData } from '@/lib/catalog';
import { Photo } from '@/components/media/Photo';
import { cn } from '@/lib/cn';
import styles from './tours.module.css';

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
          <button
            type="button"
            onClick={() => setOpen(days.map(() => !allOpen))}
            aria-expanded={allOpen}
            className="-mb-2 inline-flex min-h-11 shrink-0 items-center text-[0.9rem] font-semibold text-teal underline decoration-teal/30 underline-offset-4 transition-colors hover:decoration-teal focus-visible:outline-teal"
          >
            {allOpen ? labels.collapseAll : labels.expandAll}
          </button>
        )}
      </div>

      <ol className="mt-3 md:mt-5">
        {days.map((day, i) => {
          const isOpen = open[i] ?? false;
          const last = i === days.length - 1;
          const facts = [
            { icon: BedDouble, label: labels.accommodation, value: day.accommodation },
            { icon: Utensils, label: labels.meals, value: day.meals },
            { icon: Clock, label: labels.travelTime, value: day.travelTime },
          ].filter((fact): fact is typeof fact & { value: string } => Boolean(fact.value));

          return (
            <li key={day.dayNumber} className="relative pl-7 md:pl-10">
              {/* The trail: a dot for the day and a line down to the next one. */}
              {!last && <span aria-hidden className="absolute -bottom-[1.05rem] left-[5px] top-[2.3rem] w-px bg-teal/25 md:left-[6px]" />}
              <span
                aria-hidden
                className={cn(
                  'absolute left-0 top-[1.3rem] size-[11px] rounded-full border-2 transition-colors duration-300 md:size-[13px]',
                  isOpen ? 'border-teal bg-teal' : 'border-teal/50 bg-paper',
                )}
              />

              <details
                open={isOpen}
                onToggle={(event) => {
                  const next = event.currentTarget.open;
                  setOpen((current) => (current[i] === next ? current : current.map((value, n) => (n === i ? next : value))));
                }}
                className={cn('group', !last && 'border-b border-ink/8')}
              >
                <summary className="grid cursor-pointer list-none grid-cols-[minmax(0,1fr)_auto] items-start gap-x-3 rounded-[8px] py-4 focus-visible:outline-teal [&::-webkit-details-marker]:hidden">
                  <h3 className="text-[1.2rem] leading-[1.18] text-ink md:text-[1.4rem]">
                    <span className="mb-1 block font-sans text-[0.8125rem] font-semibold leading-5 tracking-normal text-teal">{labels.days[i]}</span>
                    {day.title}
                  </h3>
                  <ChevronDown
                    aria-hidden
                    className="mt-[1.65rem] size-[1.125rem] shrink-0 text-ink/45 transition-transform duration-300 group-open:rotate-180 group-open:text-teal"
                    strokeWidth={1.75}
                  />
                  {day.locations.length > 0 && (
                    <span className="col-span-2 mt-1 truncate pr-8 text-[0.875rem] text-ink/60 group-open:hidden">{day.locations.join(' · ')}</span>
                  )}
                </summary>

                <div className={cn(styles.dayBody, 'grid gap-x-8 gap-y-5 pb-6 md:grid-cols-12')}>
                  <div className={cn(day.imageUrl ? 'md:col-span-7' : 'md:col-span-12')}>
                    {day.description && <p className="max-w-[66ch] leading-relaxed text-ink/80">{day.description}</p>}

                    {day.locations.length > 0 && (
                      <div className="mt-4 flex gap-2.5 text-[0.9rem] text-ink/75">
                        <MapPin aria-hidden className="mt-[0.2rem] size-4 shrink-0 text-teal" strokeWidth={1.75} />
                        <div className="min-w-0">
                          <p className="sr-only">{labels.locations}</p>
                          <ol className="flex flex-wrap items-center gap-x-2 gap-y-0.5 leading-relaxed">
                            {day.locations.map((place, n) => (
                              <li key={`${place}-${n}`} className="flex items-center gap-2">
                                {n > 0 && <span aria-hidden className="h-px w-3.5 bg-teal/45" />}
                                {place}
                              </li>
                            ))}
                          </ol>
                        </div>
                      </div>
                    )}

                    {day.activities.length > 0 && (
                      <div className="mt-4">
                        <p className="text-[0.8125rem] font-semibold text-ink/60">{labels.activities}</p>
                        <ul className="mt-1.5 grid gap-x-8 gap-y-1.5 text-[0.95rem] leading-snug text-ink/85 sm:grid-cols-2">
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
                      <dl className="mt-5 grid gap-x-6 gap-y-3 rounded-[16px] bg-sand/75 px-4 py-3.5 sm:grid-cols-3">
                        {facts.map(({ icon: Icon, label, value }) => (
                          <div key={label} className="flex gap-2.5">
                            <Icon aria-hidden className="mt-[0.15rem] size-4 shrink-0 text-teal" strokeWidth={1.75} />
                            <div className="min-w-0">
                              <dt className="text-[0.78rem] leading-5 text-ink/60">{label}</dt>
                              <dd className="text-[0.925rem] leading-snug text-ink">{value}</dd>
                            </div>
                          </div>
                        ))}
                      </dl>
                    )}
                  </div>

                  {day.imageUrl && (
                    <div className="relative aspect-[16/10] overflow-hidden rounded-[18px] md:col-span-5 md:aspect-[4/5]">
                      <Photo src={day.imageUrl} alt={day.imageAlt ?? ''} fill quality={60} sizes="(min-width: 768px) 26vw, 82vw" />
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
