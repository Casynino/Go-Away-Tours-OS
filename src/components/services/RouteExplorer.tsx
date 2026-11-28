'use client';
// Kilimanjaro route explorer: choose a route and a length, see its altitude profile day by day.
// The profile is drawn from the altitudes written in each package's itinerary (see climb-data.ts).
// Usage: <RouteExplorer climbs={[{ ...climb, durationLabel, difficultyLabel }]} locale={locale} labels={…} />

import { useState } from 'react';
import { ArrowRight, Footprints, Mountain, Tent } from 'lucide-react';
import { Link } from '@/i18n/navigation';
import { cn } from '@/lib/cn';
import { buttonClass } from '@/components/ui/Button';
import type { Climb } from './climb-data';

export type ExplorerClimb = Climb & { durationLabel: string; difficultyLabel: string | null };

export type RouteExplorerProps = {
  climbs: ExplorerClimb[];
  locale: string;
  labels: {
    routes: string;
    lengths: string;
    days: string;
    profile: string;
    /** "Day {n}" */
    day: string;
    /** "{from} to {to}" */
    leg: string;
    /** "Up {n} m" / "Down {n} m" */
    up: string;
    down: string;
    highPoint: string;
    walking: string;
    difficulty: string;
    highestNight: string;
    summitDay: string;
    forest: string;
    moorland: string;
    desert: string;
    arctic: string;
    approx: string;
    noProfile: string;
    itinerary: string;
    quote: string;
    scroll: string;
  };
};

// Chart geometry, in SVG units.
const W = 1000;
const H = 430;
const LEFT = 64;
const RIGHT = 850;
const TOP = 46;
const BOTTOM = 392;
const LOW = 1000;
const HIGH = 6100;

// The mountain's vegetation zones, with the approximate heights where one gives way to the next.
const ZONE_LINES = [2800, 4000, 5000] as const;
const ZONE_MIDS = [
  { key: 'forest', alt: 2050 },
  { key: 'moorland', alt: 3400 },
  { key: 'desert', alt: 4500 },
  { key: 'arctic', alt: 5500 },
] as const;

const fill = (template: string, values: Record<string, string>) => template.replace(/\{(\w+)\}/g, (_, key: string) => values[key] ?? '');

export function RouteExplorer({ climbs, locale, labels }: RouteExplorerProps) {
  // Start on the first route's longest version: more days is the kinder way to meet the altitude.
  const first = climbs.filter((climb) => climb.route === climbs[0]?.route).at(-1) ?? climbs[0];
  const [slug, setSlug] = useState(first?.slug ?? '');
  const [day, setDay] = useState(first?.summit?.day ?? 1);

  const climb = climbs.find((item) => item.slug === slug) ?? first;
  if (!climb) return null;

  const routes = [...new Set(climbs.map((item) => item.route))];
  const versions = climbs.filter((item) => item.route === climb.route);
  const number = new Intl.NumberFormat(locale);
  const metres = (alt: number) => `${number.format(alt)} m`;

  const choose = (next: ExplorerClimb) => {
    setSlug(next.slug);
    setDay(next.summit?.day ?? 1);
  };
  const chooseRoute = (route: string) => {
    const options = climbs.filter((item) => item.route === route);
    // Keep the same length when the new route has it, otherwise its longest.
    choose(options.find((item) => item.days === climb.days) ?? options[options.length - 1]);
  };

  const px = (x: number) => LEFT + (x / Math.max(climb.days, 1)) * (RIGHT - LEFT);
  const py = (alt: number) => BOTTOM - ((Math.min(Math.max(alt, LOW), HIGH) - LOW) / (HIGH - LOW)) * (BOTTOM - TOP);
  const hasProfile = climb.points.length > 0;
  const line = climb.points.map((point, i) => `${i === 0 ? 'M' : 'L'}${px(point.x).toFixed(1)} ${py(point.alt).toFixed(1)}`).join('');
  const area = hasProfile ? `${line}L${px(climb.points[climb.points.length - 1].x).toFixed(1)} ${BOTTOM}L${px(climb.points[0].x).toFixed(1)} ${BOTTOM}Z` : '';

  const today = climb.dayList.find((item) => item.day === day) ?? climb.dayList[0];
  const change = today?.from && today.to ? today.to.alt - today.from.alt : null;
  const showHigh = Boolean(today?.high && today.from && today.to && today.high.alt > Math.max(today.from.alt, today.to.alt));
  const dayEnd = climb.points.filter((point) => point.day === day && point.end).at(-1);
  const summitPoint = climb.summit ? climb.points.find((point) => point.alt === climb.summit?.alt) : undefined;
  const dayColumns = { gridTemplateColumns: `repeat(${climb.days}, minmax(0, 1fr))` };

  return (
    <div>
      {/* Route, then length. */}
      <div className="flex flex-col gap-5 border-b pb-6 hairline lg:flex-row lg:items-end lg:justify-between">
        <ul aria-label={labels.routes} className="-mx-4 flex snap-x gap-x-7 overflow-x-auto px-4 [scrollbar-width:none] lg:mx-0 lg:flex-wrap lg:px-0 [&::-webkit-scrollbar]:hidden">
          {routes.map((route) => {
            const on = route === climb.route;
            return (
              <li key={route} className="shrink-0 snap-start">
                <button
                  type="button"
                  aria-pressed={on}
                  onClick={() => chooseRoute(route)}
                  className={cn(
                    'relative min-h-12 font-display text-[clamp(1.7rem,3.6vw,2.6rem)] leading-none transition-colors duration-300',
                    on ? 'text-paper' : 'text-mist/60 hover:text-mist',
                  )}
                >
                  {route}
                  <span
                    aria-hidden
                    className={cn('absolute inset-x-0 -bottom-1 h-0.5 origin-left bg-sun transition-transform duration-500 ease-out-soft', on ? 'scale-x-100' : 'scale-x-0')}
                  />
                </button>
              </li>
            );
          })}
        </ul>
        <div className="flex items-center gap-3">
          <span className="text-sm text-mist">{labels.lengths}</span>
          <ul aria-label={labels.lengths} className="flex gap-2">
            {versions.map((version) => {
              const on = version.slug === climb.slug;
              return (
                <li key={version.slug}>
                  <button
                    type="button"
                    aria-pressed={on}
                    onClick={() => choose(version)}
                    className={cn(
                      'min-h-11 rounded-[10px] border px-4 text-[0.95rem] font-semibold transition-colors duration-300',
                      on ? 'border-sun bg-sun text-night' : 'border-mist/30 text-paper hover:border-mist/70',
                    )}
                  >
                    {version.durationLabel}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </div>

      <div className="mt-8 grid gap-x-12 gap-y-10 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-8">
          {hasProfile ? (
            <>
              <p className="mb-2 text-[0.8125rem] text-mist lg:hidden">{labels.scroll}</p>
              <div className="-mx-4 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:px-0 [&::-webkit-scrollbar]:hidden">
                {/* Wide enough below lg that the chart text stays readable; the visitor swipes along the route. */}
                <div className="min-w-[900px] lg:min-w-[640px]">
                  <div className="relative" style={{ aspectRatio: `${W} / ${H}` }}>
                    {/* The mountain's zones and the chosen day's column stay put… */}
                    <svg viewBox={`0 0 ${W} ${H}`} aria-hidden className="absolute inset-0 size-full">
                      {climb.dayList.map((item) => (
                        <rect
                          key={item.day}
                          x={px(item.day - 1)}
                          y={TOP - 20}
                          width={px(item.day) - px(item.day - 1)}
                          height={BOTTOM - TOP + 20}
                          onClick={() => setDay(item.day)}
                          className={cn('cursor-pointer transition-opacity duration-300', item.day === day ? 'fill-paper opacity-[0.07]' : 'fill-paper opacity-0 hover:opacity-[0.03]')}
                        />
                      ))}
                      {ZONE_LINES.map((alt) => (
                        <g key={alt}>
                          <line x1={LEFT} x2={W - 8} y1={py(alt)} y2={py(alt)} className="stroke-mist/25" strokeWidth="1" strokeDasharray="2 6" />
                          <text x={LEFT - 8} y={py(alt) + 4} textAnchor="end" className="fill-mist/80 text-[15px] tabular-nums">
                            {number.format(alt)}
                          </text>
                        </g>
                      ))}
                      {ZONE_MIDS.map((zone) => (
                        <text key={zone.key} x={RIGHT + 16} y={py(zone.alt) + 5} className="fill-mist/75 text-[14px]">
                          {labels[zone.key]}
                        </text>
                      ))}
                      <line x1={LEFT} x2={RIGHT} y1={BOTTOM} y2={BOTTOM} className="stroke-mist/40" strokeWidth="1" />
                    </svg>

                    {/* …and the route is drawn across them each time the choice changes. */}
                    <div key={climb.slug} className="pointer-events-none absolute inset-0 animate-[svc-wipe_1.5s_var(--ease-out-soft)_both]">
                      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${labels.profile}: ${climb.title}`} className="size-full">
                        <path d={area} className="fill-lagoon/20" />
                        <path d={line} className="stroke-sun" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" fill="none" />
                        {climb.points.map((point) => {
                          const on = point.day === day;
                          return (
                            <circle
                              key={`${point.day}-${point.name}-${point.x}`}
                              cx={px(point.x)}
                              cy={py(point.alt)}
                              r={point.end ? 6.5 : 4}
                              strokeWidth="2.5"
                              className={cn('transition-colors duration-300', on ? 'fill-sun stroke-night' : point.end ? 'fill-night stroke-paper' : 'fill-paper stroke-night')}
                            />
                          );
                        })}
                        {summitPoint && (
                          <g>
                            <path d={`M${px(summitPoint.x)} ${py(summitPoint.alt) - 10}v-16l13 5-13 5`} className="fill-sun stroke-sun" strokeWidth="1.5" strokeLinejoin="round" />
                            <text
                              x={px(summitPoint.x) - 12}
                              y={py(summitPoint.alt) - 14}
                              textAnchor="end"
                              className="fill-paper stroke-night font-display text-[19px]"
                              strokeWidth="5"
                              paintOrder="stroke"
                            >
                              {summitPoint.name} · {metres(summitPoint.alt)}
                            </text>
                          </g>
                        )}
                        {dayEnd && dayEnd !== summitPoint && (
                          <text
                            key={`${day}-${dayEnd.name}`}
                            x={Math.min(px(dayEnd.x) + 12, RIGHT - 4)}
                            y={py(dayEnd.alt) + (dayEnd.alt > 5200 ? 24 : -14)}
                            textAnchor={px(dayEnd.x) > RIGHT - 170 ? 'end' : 'start'}
                            className="rise-in fill-sun stroke-night text-[17px] font-semibold"
                            strokeWidth="5"
                            paintOrder="stroke"
                          >
                            {dayEnd.name} · {metres(dayEnd.alt)}
                          </text>
                        )}
                      </svg>
                    </div>
                  </div>

                  {/* One button per day, lined up under its column. */}
                  <div style={{ paddingLeft: `${(LEFT / W) * 100}%`, paddingRight: `${((W - RIGHT) / W) * 100}%` }}>
                    <ul aria-label={labels.days} className="grid" style={dayColumns}>
                      {climb.dayList.map((item) => {
                        const on = item.day === day;
                        return (
                          <li key={item.day}>
                            <button
                              type="button"
                              aria-pressed={on}
                              aria-label={fill(labels.day, { n: String(item.day) })}
                              onClick={() => setDay(item.day)}
                              className={cn(
                                'relative grid min-h-11 w-full place-items-center border-l text-[0.95rem] font-semibold tabular-nums transition-colors duration-300 hairline',
                                on ? 'text-sun' : 'text-mist hover:text-paper',
                              )}
                            >
                              <span aria-hidden className={cn('absolute inset-x-0 top-0 h-0.5 origin-left bg-sun transition-transform duration-500 ease-out-soft', on ? 'scale-x-100' : 'scale-x-0')} />
                              {item.day}
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                </div>
              </div>
            </>
          ) : (
            <p className="rounded-[14px] border p-5 text-mist hairline">{labels.noProfile}</p>
          )}

          {!hasProfile && (
            <ul aria-label={labels.days} className="mt-4 flex flex-wrap gap-2">
              {climb.dayList.map((item) => (
                <li key={item.day}>
                  <button
                    type="button"
                    aria-pressed={item.day === day}
                    onClick={() => setDay(item.day)}
                    className={cn(
                      'min-h-11 rounded-[10px] border px-4 text-[0.95rem] font-semibold transition-colors',
                      item.day === day ? 'border-sun text-sun' : 'border-mist/30 text-paper hover:border-mist/70',
                    )}
                  >
                    {fill(labels.day, { n: String(item.day) })}
                  </button>
                </li>
              ))}
            </ul>
          )}

          {today && (
            <div key={`${climb.slug}-${today.day}`} className="rise-in mt-6 grid gap-x-8 gap-y-3 border-t pt-6 hairline sm:grid-cols-[auto_1fr]" aria-live="polite">
              <p className="font-display text-[3.25rem] leading-none text-sun sm:w-24">
                <span className="sr-only">{fill(labels.day, { n: String(today.day) })}</span>
                <span aria-hidden>{String(today.day).padStart(2, '0')}</span>
              </p>
              <div>
                <h3 className="text-[1.45rem] leading-tight text-paper">{today.title}</h3>
                <ul className="mt-3 flex flex-wrap gap-x-6 gap-y-1.5 text-[0.95rem] text-sand">
                  {today.from && today.to && today.from.name !== today.to.name && (
                    <li>{fill(labels.leg, { from: `${today.from.name} (${metres(today.from.alt)})`, to: `${today.to.name} (${metres(today.to.alt)})` })}</li>
                  )}
                  {change !== null && change !== 0 && (
                    <li className="font-semibold text-paper">{fill(change > 0 ? labels.up : labels.down, { n: number.format(Math.abs(change)) })}</li>
                  )}
                  {showHigh && today.high && (
                    <li>
                      {labels.highPoint}: {today.high.name}, {metres(today.high.alt)}
                    </li>
                  )}
                </ul>
                {today.walk && (
                  <p className="mt-2 flex items-start gap-2 text-[0.95rem] text-mist">
                    <Footprints aria-hidden strokeWidth={1.5} className="mt-0.5 size-4 shrink-0" />
                    <span>
                      <span className="sr-only">{labels.walking}: </span>
                      {today.walk}
                    </span>
                  </p>
                )}
                {today.description && <p className="mt-3 line-clamp-4 max-w-[64ch] leading-relaxed text-sand/90">{today.description}</p>}
              </div>
            </div>
          )}
        </div>

        <aside key={climb.slug} className="rise-in lg:col-span-4">
          <p className="font-script text-[1.6rem] leading-none text-sun">{climb.route}</p>
          {climb.character && <p className="mt-3 text-[1.0625rem] leading-relaxed text-paper">{climb.character}</p>}
          {climb.summary && <p className="mt-3 leading-relaxed text-mist">{climb.summary}</p>}

          <dl className="mt-6 border-t hairline">
            {climb.difficultyLabel && (
              <div className="flex items-center justify-between gap-4 border-b py-3 hairline">
                <dt className="flex items-center gap-2.5 text-mist">
                  <Mountain aria-hidden strokeWidth={1.5} className="size-4" />
                  {labels.difficulty}
                </dt>
                <dd className="font-semibold text-paper">{climb.difficultyLabel}</dd>
              </div>
            )}
            {climb.highestNight !== null && (
              <div className="flex items-center justify-between gap-4 border-b py-3 hairline">
                <dt className="flex items-center gap-2.5 text-mist">
                  <Tent aria-hidden strokeWidth={1.5} className="size-4" />
                  {labels.highestNight}
                </dt>
                <dd className="font-semibold tabular-nums text-paper">{metres(climb.highestNight)}</dd>
              </div>
            )}
            {climb.summit && (
              <div className="flex items-center justify-between gap-4 border-b py-3 hairline">
                <dt className="text-mist">{labels.summitDay}</dt>
                <dd className="font-semibold text-paper">{fill(labels.day, { n: String(climb.summit.day) })}</dd>
              </div>
            )}
          </dl>
          {hasProfile && <p className="mt-3 text-[0.8125rem] leading-relaxed text-mist/80">{labels.approx}</p>}

          <div className="mt-6 flex flex-col gap-3">
            <Link
              href={`/tours/${climb.slug}`}
              className={buttonClass('primary', 'md', 'group/go justify-between gap-4 py-3')}
            >
              {labels.itinerary}
              <ArrowRight aria-hidden className="size-4 transition-transform duration-300 group-hover/go:translate-x-1" />
            </Link>
            <Link
              href={`/request-quote?tour=${encodeURIComponent(climb.slug)}`}
              className="flex min-h-12 items-center justify-center rounded-[10px] border border-mist/30 px-5 font-semibold text-paper transition-colors hover:border-mist/70 hover:bg-paper/5"
            >
              {labels.quote}
            </Link>
          </div>
        </aside>
      </div>
    </div>
  );
}
