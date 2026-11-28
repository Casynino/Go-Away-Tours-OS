'use client';
// Day-by-day itinerary as a timeline of native <details>, so every day opens with a tap, Enter or Space and
// still works with no JavaScript. The script adds "open all / close all".

import { useState } from 'react';
import { BedDouble, ChevronDown, Clock, Footprints, MapPin, Utensils } from 'lucide-react';
import type { ItineraryDayData } from '@/lib/catalog';
import { Photo } from '@/components/media/Photo';
import { cn } from '@/lib/cn';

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

type Props = { days: ItineraryDayData[]; labels: ItineraryLabels };

export function ItineraryTimeline({ days, labels }: Props) {
  const [open, setOpen] = useState<boolean[]>(() => days.map((_, i) => i === 0));
  const allOpen = open.every(Boolean);

  return (
    <div>
      {days.length > 1 && (
        <div className="mb-2 flex justify-end">
          <button
            type="button"
            onClick={() => setOpen(days.map(() => !allOpen))}
            aria-expanded={allOpen}
            className="inline-flex min-h-11 items-center gap-2 border-b border-teal/40 font-semibold text-teal transition-colors hover:border-teal focus-visible:outline-teal"
          >
            {allOpen ? labels.collapseAll : labels.expandAll}
          </button>
        </div>
      )}

      <ol className="relative">
        {/* The trail the day markers sit on. */}
        <span aria-hidden className="absolute bottom-6 left-[1.3125rem] top-6 w-px bg-teal/25 sm:left-[1.5625rem]" />

        {days.map((day, i) => {
          const isOpen = open[i] ?? false;
          const facts = [
            { icon: BedDouble, label: labels.accommodation, value: day.accommodation },
            { icon: Utensils, label: labels.meals, value: day.meals },
            { icon: Clock, label: labels.travelTime, value: day.travelTime },
          ].filter((fact): fact is typeof fact & { value: string } => Boolean(fact.value));

          return (
            <li key={day.dayNumber} className="relative pl-[3.75rem] sm:pl-[4.75rem]">
              <span
                aria-hidden
                className={cn(
                  'absolute left-0 top-[1.05rem] grid size-[2.625rem] place-items-center rounded-full border font-display text-[1.15rem] leading-none transition-colors duration-300 sm:size-[3.125rem] sm:text-[1.35rem]',
                  isOpen ? 'border-teal bg-teal text-paper' : 'border-teal/35 bg-sand text-teal',
                )}
              >
                {day.dayNumber}
              </span>

              <details
                open={isOpen}
                onToggle={(event) => {
                  const next = event.currentTarget.open;
                  setOpen((current) => (current[i] === next ? current : current.map((value, n) => (n === i ? next : value))));
                }}
                className="group border-b border-ink/12"
              >
                <summary className="grid cursor-pointer list-none grid-cols-[minmax(0,1fr)_auto] gap-x-4 rounded-[6px] py-5 focus-visible:outline-teal [&::-webkit-details-marker]:hidden">
                  <h3 className="text-[1.35rem] leading-[1.15] text-ink sm:text-[1.6rem]">
                    <span className="mb-0.5 block font-sans text-[0.8125rem] font-semibold leading-normal tracking-normal text-teal">{labels.days[i]}</span>
                    {day.title}
                  </h3>
                  <ChevronDown
                    aria-hidden
                    className="mt-2 size-5 shrink-0 text-teal transition-transform duration-300 group-open:rotate-180"
                    strokeWidth={1.5}
                  />
                  {day.locations.length > 0 && (
                    <span className="mt-1.5 truncate text-sm text-ink/60 group-open:hidden">{day.locations.join(' · ')}</span>
                  )}
                </summary>

                <div className="rise-in grid gap-x-8 gap-y-6 pb-8 lg:grid-cols-12">
                  <div className={cn(day.imageUrl ? 'lg:col-span-7' : 'lg:col-span-12')}>
                    {day.description && <p className="max-w-[68ch] text-[1.0625rem] leading-relaxed text-ink/85">{day.description}</p>}

                    {day.locations.length > 0 && (
                      <div className="mt-5">
                        <p className="flex items-center gap-2 text-[0.8125rem] font-semibold text-ink/65">
                          <MapPin aria-hidden className="size-4 text-teal" strokeWidth={1.5} />
                          {labels.locations}
                        </p>
                        <ol className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-[0.95rem] text-ink">
                          {day.locations.map((place, n) => (
                            <li key={`${place}-${n}`} className="flex items-center gap-2">
                              {n > 0 && <span aria-hidden className="h-px w-4 bg-teal/50" />}
                              {place}
                            </li>
                          ))}
                        </ol>
                      </div>
                    )}

                    {day.activities.length > 0 && (
                      <div className="mt-5">
                        <p className="flex items-center gap-2 text-[0.8125rem] font-semibold text-ink/65">
                          <Footprints aria-hidden className="size-4 text-teal" strokeWidth={1.5} />
                          {labels.activities}
                        </p>
                        <ul className="mt-2 grid gap-x-8 gap-y-1.5 text-[0.95rem] text-ink sm:grid-cols-2">
                          {day.activities.map((activity, n) => (
                            <li key={`${activity}-${n}`} className="flex gap-2.5">
                              <span aria-hidden className="mt-[0.7em] h-px w-3 shrink-0 bg-sun" />
                              {activity}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {facts.length > 0 && (
                      <dl className="mt-6 grid gap-x-6 gap-y-4 border-t border-ink/12 pt-5 sm:grid-cols-3">
                        {facts.map(({ icon: Icon, label, value }) => (
                          <div key={label}>
                            <dt className="flex items-center gap-2 text-[0.8125rem] font-semibold text-ink/65">
                              <Icon aria-hidden className="size-4 text-teal" strokeWidth={1.5} />
                              {label}
                            </dt>
                            <dd className="mt-1 text-[0.95rem] leading-snug text-ink">{value}</dd>
                          </div>
                        ))}
                      </dl>
                    )}
                  </div>

                  {day.imageUrl && (
                    <div className="relative aspect-[4/3] overflow-hidden rounded-[14px] lg:col-span-5 lg:aspect-[4/5]">
                      <Photo src={day.imageUrl} alt={day.imageAlt ?? ''} fill quality={60} sizes="(min-width: 1024px) 26vw, 82vw" />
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
