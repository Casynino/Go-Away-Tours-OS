'use client';
// Kilimanjaro route explorer: choose a route and a length, see its altitude profile day by day.
// The profile is drawn from the altitudes written in each package's itinerary (see climb-data.ts).
// Phones get their own compact drawing of the chart, so nothing scrolls sideways and the figures stay readable at 360px.
// On the dark world: the chart is a glass panel with a light route line, sun for the chosen day and the summit.
// Usage: <RouteExplorer climbs={[{ ...climb, durationLabel, difficultyLabel }]} locale={locale} labels={…} />

import { useState, type ReactNode } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight, Footprints } from 'lucide-react';
import { Link } from '@/i18n/navigation';
import { cn } from '@/lib/cn';
import type { Climb } from './climb-data';
import { BTN, CHIP_ROW, H3, QUIET, STEP, chipClass } from './ui';

export type ExplorerClimb = Climb & { durationLabel: string; difficultyLabel: string | null };

export type RouteExplorerProps = {
  climbs: ExplorerClimb[];
  locale: string;
  /** Shown under the route's summary, in the side column on wide screens (routes climbed on request, for example). */
  extra?: ReactNode;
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
    previous: string;
    next: string;
  };
};

// Chart geometry in SVG units. Three drawings of the same data: one for phones, one from tablets up, and a
// longer, flatter one for very wide screens so the chart grows sideways without growing tall.
type Geo = { w: number; h: number; left: number; right: number; top: number; bottom: number; wide: boolean };
const WIDE: Geo = { w: 880, h: 350, left: 60, right: 722, top: 46, bottom: 322, wide: true };
const XWIDE: Geo = { w: 1100, h: 336, left: 60, right: 940, top: 46, bottom: 308, wide: true };
const PHONE: Geo = { w: 360, h: 226, left: 38, right: 350, top: 36, bottom: 206, wide: false };
const LOW = 1000;
const HIGH = 6100;

// The mountain's vegetation zones, with the approximate heights where one gives way to the next.
const ZONE_LINES = [2800, 4000, 5000] as const;
const ZONE_MIDS = [
  { key: 'forest', alt: 1900 },
  { key: 'moorland', alt: 3400 },
  { key: 'desert', alt: 4500 },
  { key: 'arctic', alt: 5500 },
] as const;
type ZoneKey = (typeof ZONE_MIDS)[number]['key'];

const zoneOf = (alt: number): ZoneKey => (alt < ZONE_LINES[0] ? 'forest' : alt < ZONE_LINES[1] ? 'moorland' : alt < ZONE_LINES[2] ? 'desert' : 'arctic');

const fill = (template: string, values: Record<string, string>) => template.replace(/\{(\w+)\}/g, (_, key: string) => values[key] ?? '');

type ProfileProps = {
  geo: Geo;
  climb: ExplorerClimb;
  day: number;
  onDay: (day: number) => void;
  zones: Record<ZoneKey, string>;
  title: string;
  format: (value: number) => string;
  className?: string;
};

/** The altitude chart: the zones and the chosen day's column stay put, the route is drawn across them. */
function Profile({ geo, climb, day, onDay, zones, title, format, className }: ProfileProps) {
  const { w, h, left, right, top, bottom, wide } = geo;
  const px = (x: number) => left + (x / Math.max(climb.days, 1)) * (right - left);
  const py = (alt: number) => bottom - ((Math.min(Math.max(alt, LOW), HIGH) - LOW) / (HIGH - LOW)) * (bottom - top);
  const metres = (alt: number) => `${format(alt)} m`;

  const first = climb.points[0];
  const last = climb.points[climb.points.length - 1];
  const line = climb.points.map((point, i) => `${i === 0 ? 'M' : 'L'}${px(point.x).toFixed(1)} ${py(point.alt).toFixed(1)}`).join('');
  const area = `${line}L${px(last.x).toFixed(1)} ${bottom}L${px(first.x).toFixed(1)} ${bottom}Z`;

  const summit = climb.summit ? climb.points.find((point) => point.alt === climb.summit?.alt) : undefined;
  const dayEnd = climb.points.filter((point) => point.day === day && point.end).at(-1);
  const pad = wide ? 12 : 8;

  // The chosen day's camp is labelled where the route line is not: under the line on the side it came from,
  // or above it when that would leave the plot.
  const endIndex = dayEnd ? climb.points.indexOf(dayEnd) : -1;
  const before = endIndex > 0 ? climb.points[endIndex - 1] : undefined;
  const endText = dayEnd ? `${dayEnd.name} · ${metres(dayEnd.alt)}` : '';
  const endWidth = endText.length * (wide ? 8.5 : 6.1);
  const tag = (() => {
    if (!dayEnd) return null;
    const x = px(dayEnd.x);
    const y = py(dayEnd.alt);
    const below = y + (wide ? 22 : 16);
    const above = y - (wide ? 13 : 9);
    const roomBelow = below < bottom - 3;
    const descending = Boolean(before && before.alt > dayEnd.alt);
    if (descending) {
      const fitsLeft = x - pad - endWidth > left;
      return fitsLeft ? { x: x - pad, y: roomBelow ? below : above, anchor: 'end' as const } : { x: x + pad, y: above, anchor: 'start' as const };
    }
    const fitsRight = x + pad + endWidth < right;
    return fitsRight ? { x: x + pad, y: roomBelow ? below : above, anchor: 'start' as const } : { x: x - pad, y: above, anchor: 'end' as const };
  })();

  return (
    <div className={cn('relative', className)} style={{ aspectRatio: `${w} / ${h}` }}>
      <svg viewBox={`0 0 ${w} ${h}`} aria-hidden className="absolute inset-0 size-full">
        {climb.dayList.map((item) => (
          <rect
            key={item.day}
            x={px(item.day - 1)}
            y={top - (wide ? 22 : 16)}
            width={px(item.day) - px(item.day - 1)}
            height={bottom - top + (wide ? 22 : 16)}
            onClick={() => onDay(item.day)}
            className={cn('cursor-pointer transition-opacity duration-300', item.day === day ? 'fill-sun opacity-[0.16]' : 'fill-paper opacity-0 hover:opacity-[0.06]')}
          />
        ))}
        {ZONE_LINES.map((alt) => (
          <g key={alt}>
            <line x1={left} x2={wide ? w - 8 : right} y1={py(alt)} y2={py(alt)} className="stroke-white/15" strokeWidth="1" strokeDasharray="2 5" />
            <text x={left - (wide ? 9 : 6)} y={py(alt) + 4} textAnchor="end" className={cn('fill-mist tabular-nums', wide ? 'text-[15px]' : 'text-[10.5px]')}>
              {format(alt)}
            </text>
          </g>
        ))}
        {wide &&
          ZONE_MIDS.map((zone) => (
            <text key={zone.key} x={right + 14} y={py(zone.alt) + 5} className="fill-mist/85 text-[14.5px]">
              {zones[zone.key]}
            </text>
          ))}
        <line x1={left} x2={right} y1={bottom} y2={bottom} className="stroke-white/25" strokeWidth="1" />
      </svg>

      <div key={climb.slug} className="pointer-events-none absolute inset-0 animate-[svc-wipe_1.4s_var(--ease-out-soft)_both] motion-reduce:animate-none">
        <svg viewBox={`0 0 ${w} ${h}`} role="img" aria-label={title} className="size-full">
          <path d={area} className="fill-paper/[0.07]" />
          <path d={line} className="stroke-paper" strokeWidth={wide ? 2.6 : 2.2} strokeLinejoin="round" strokeLinecap="round" fill="none" />
          {climb.points.map((point) => {
            const on = point.day === day;
            return (
              <circle
                key={`${point.day}-${point.name}-${point.x}`}
                cx={px(point.x)}
                cy={py(point.alt)}
                r={point.end ? (wide ? 5.5 : 4.2) : wide ? 3.2 : 2.6}
                strokeWidth={wide ? 2.2 : 1.8}
                className={cn('transition-colors duration-300', on ? 'fill-sun stroke-night' : point.end ? 'fill-night stroke-paper' : 'fill-paper stroke-night')}
              />
            );
          })}
          {summit && (
            <g>
              <path
                d={wide ? `M${px(summit.x)} ${py(summit.alt) - 9}v-15l12 4.5-12 4.5` : `M${px(summit.x)} ${py(summit.alt) - 7}v-11l9 3.5-9 3.5`}
                className="fill-sun stroke-night"
                strokeWidth={wide ? 1.4 : 1.1}
                strokeLinejoin="round"
              />
              <text
                x={px(summit.x) - pad}
                y={py(summit.alt) - (wide ? 12 : 9)}
                textAnchor="end"
                className={cn('fill-paper stroke-night font-display', wide ? 'text-[18px]' : 'text-[12.5px]')}
                strokeWidth={wide ? 5 : 4}
                paintOrder="stroke"
              >
                {summit.name} · {metres(summit.alt)}
              </text>
            </g>
          )}
          {dayEnd && tag && dayEnd !== summit && (
            <text
              key={`${day}-${dayEnd.name}`}
              x={tag.x}
              y={tag.y}
              textAnchor={tag.anchor}
              className={cn('rise-in fill-sun stroke-night font-semibold', wide ? 'text-[15.5px]' : 'text-[11px]')}
              strokeWidth={wide ? 5 : 4}
              paintOrder="stroke"
            >
              {endText}
            </text>
          )}
        </svg>
      </div>
    </div>
  );
}

export function RouteExplorer({ climbs, locale, extra, labels }: RouteExplorerProps) {
  // Start on the first route's longest version: more days is the kinder way to meet the altitude.
  const first = climbs.filter((climb) => climb.route === climbs[0]?.route).at(-1) ?? climbs[0];
  const [slug, setSlug] = useState(first?.slug ?? '');
  const [day, setDay] = useState(first?.summit?.day ?? 1);

  const climb = climbs.find((item) => item.slug === slug) ?? first;
  if (!climb) return null;

  const routes = [...new Set(climbs.map((item) => item.route))];
  const versions = climbs.filter((item) => item.route === climb.route);
  const number = new Intl.NumberFormat(locale);
  const format = (value: number) => number.format(value);
  const metres = (alt: number) => `${format(alt)} m`;

  const choose = (next: ExplorerClimb) => {
    setSlug(next.slug);
    setDay(next.summit?.day ?? 1);
  };
  const chooseRoute = (route: string) => {
    const options = climbs.filter((item) => item.route === route);
    // Keep the same length when the new route has it, otherwise its longest.
    choose(options.find((item) => item.days === climb.days) ?? options[options.length - 1]);
  };

  const hasProfile = climb.points.length > 0;
  const today = climb.dayList.find((item) => item.day === day) ?? climb.dayList[0];
  const lastDay = climb.dayList.length;
  const change = today?.from && today.to ? today.to.alt - today.from.alt : null;
  const showHigh = Boolean(today?.high && today.from && today.to && today.high.alt > Math.max(today.from.alt, today.to.alt));
  const zones: Record<ZoneKey, string> = { forest: labels.forest, moorland: labels.moorland, desert: labels.desert, arctic: labels.arctic };
  const dayColumns = { gridTemplateColumns: `repeat(${climb.days}, minmax(0, 1fr))` };
  const profileTitle = `${labels.profile}: ${climb.title}`;

  const dayButtons = (geo: Geo, className: string) => (
    <div className={className} style={{ paddingLeft: `${(geo.left / geo.w) * 100}%`, paddingRight: `${((geo.w - geo.right) / geo.w) * 100}%` }}>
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
                className="group/day grid min-h-11 w-full place-items-center"
              >
                <span
                  className={cn(
                    'grid size-7 place-items-center rounded-[8px] text-[0.8125rem] font-semibold tabular-nums transition-colors duration-300',
                    on ? 'bg-sun text-night' : 'text-mist group-hover/day:bg-mist/15 group-hover/day:text-paper',
                  )}
                >
                  {item.day}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );

  return (
    <div>
      {/* Route, then length: two rows of slim chips on phones, one row from tablets up. */}
      <div className="flex flex-col gap-x-8 md:flex-row md:items-center md:justify-between">
        <ul aria-label={labels.routes} className={CHIP_ROW}>
          {routes.map((route) => {
            const on = route === climb.route;
            return (
              <li key={route} className="shrink-0 snap-start">
                <button type="button" aria-pressed={on} onClick={() => chooseRoute(route)} className={chipClass(on)}>
                  {route}
                </button>
              </li>
            );
          })}
        </ul>
        <div className="flex shrink-0 items-center gap-2.5">
          <span className="text-[0.8125rem] font-medium text-mist on-world">{labels.lengths}</span>
          <ul aria-label={labels.lengths} className="flex gap-1.5 py-1.5">
            {versions.map((version) => {
              const on = version.slug === climb.slug;
              return (
                <li key={version.slug}>
                  <button type="button" aria-pressed={on} onClick={() => choose(version)} className={chipClass(on)}>
                    {version.durationLabel}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </div>

      {/* Chart, the chosen day, the route in brief. Stacked on phones; from lg the chart and the day sit beside a side column. */}
      <div className="mt-2 grid gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,19rem)] lg:items-start 2xl:grid-cols-[minmax(0,1fr)_minmax(0,22rem)]">
        <div className="grid min-w-0 content-start gap-3">
          <div className="min-w-0">
            {hasProfile ? (
              <div className="glass overflow-hidden">
                <p className="flex items-baseline justify-between gap-4 px-4 pt-3 text-[0.75rem] text-mist md:px-5 md:pt-4">
                  <span className="text-[0.8125rem] font-medium text-sun">{labels.profile}</span>
                  <span>m</span>
                </p>
                <Profile geo={PHONE} climb={climb} day={day} onDay={setDay} zones={zones} title={profileTitle} format={format} className="md:hidden" />
                <Profile geo={WIDE} climb={climb} day={day} onDay={setDay} zones={zones} title={profileTitle} format={format} className="max-md:hidden 2xl:hidden" />
                <Profile geo={XWIDE} climb={climb} day={day} onDay={setDay} zones={zones} title={profileTitle} format={format} className="max-2xl:hidden" />
                {/* One button per day, lined up under its column. */}
                {dayButtons(PHONE, 'pb-1 md:hidden')}
                {dayButtons(WIDE, 'pb-1.5 max-md:hidden 2xl:hidden')}
                {dayButtons(XWIDE, 'pb-1.5 max-2xl:hidden')}
              </div>
            ) : (
              <>
                <p className="glass p-4 text-[0.9375rem] leading-relaxed text-sand/85">{labels.noProfile}</p>
                <ul aria-label={labels.days} className={cn(CHIP_ROW, 'mt-2')}>
                  {climb.dayList.map((item) => (
                    <li key={item.day} className="shrink-0 snap-start">
                      <button type="button" aria-pressed={item.day === day} onClick={() => setDay(item.day)} className={chipClass(item.day === day)}>
                        {fill(labels.day, { n: String(item.day) })}
                      </button>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>

          {today && (
            <div className="glass p-4 sm:p-5" aria-live="polite">
              <div className="flex items-center justify-between gap-4">
                <p className="flex items-baseline gap-1.5 text-[0.8125rem] font-medium text-sun">
                  {fill(labels.day, { n: String(today.day) })}
                  <span aria-hidden className="tabular-nums text-mist/70">
                    / {lastDay}
                  </span>
                </p>
                <div className="flex gap-1.5">
                  <button type="button" onClick={() => setDay(today.day - 1)} disabled={today.day <= 1} aria-label={labels.previous} className={STEP}>
                    <ChevronLeft aria-hidden strokeWidth={1.75} className="size-4" />
                  </button>
                  <button type="button" onClick={() => setDay(today.day + 1)} disabled={today.day >= lastDay} aria-label={labels.next} className={STEP}>
                    <ChevronRight aria-hidden strokeWidth={1.75} className="size-4" />
                  </button>
                </div>
              </div>
              <div key={`${climb.slug}-${today.day}`} className="rise-in mt-1.5 grid gap-x-8 gap-y-3 lg:grid-cols-2">
                <div>
                  <h3 className={H3}>{today.title}</h3>
                  {today.from && today.to && today.from.name !== today.to.name && (
                    <p className="mt-1.5 text-[0.875rem] leading-snug text-sand/85">
                      {fill(labels.leg, { from: `${today.from.name} (${metres(today.from.alt)})`, to: `${today.to.name} (${metres(today.to.alt)})` })}
                    </p>
                  )}
                  <ul className="mt-2.5 flex flex-wrap gap-1.5 text-[0.75rem] font-semibold">
                    {change !== null && change !== 0 && (
                      <li className="rounded-[6px] bg-sun/15 px-2 py-1 tabular-nums text-sun">{fill(change > 0 ? labels.up : labels.down, { n: format(Math.abs(change)) })}</li>
                    )}
                    {showHigh && today.high && (
                      <li className="rounded-[6px] bg-mist/15 px-2 py-1 tabular-nums text-paper">
                        {labels.highPoint}: {today.high.name}, {metres(today.high.alt)}
                      </li>
                    )}
                    {today.to && <li className="rounded-[6px] border border-white/15 px-2 py-1 font-medium text-mist">{zones[zoneOf(today.to.alt)]}</li>}
                  </ul>
                </div>
                <div>
                  {today.walk && (
                    <p className="flex items-start gap-2 text-[0.875rem] text-sand/90">
                      <Footprints aria-hidden strokeWidth={1.5} className="mt-0.5 size-4 shrink-0 text-sun" />
                      <span>
                        <span className="sr-only">{labels.walking}: </span>
                        {today.walk}
                      </span>
                    </p>
                  )}
                  {today.description && <p className={cn('line-clamp-3 max-w-[64ch] text-[0.9063rem] leading-relaxed text-sand/85 md:line-clamp-none', today.walk && 'mt-2')}>{today.description}</p>}
                </div>
              </div>
            </div>
          )}

        </div>

        {/* The route in a few lines, and the two ways on from here. */}
        <div className="grid content-start gap-3">
          <aside key={climb.slug} className="rise-in glass p-4 sm:p-5 md:max-lg:grid md:max-lg:grid-cols-2 md:max-lg:items-start md:max-lg:gap-x-8">
            <div>
              <p className={H3}>{climb.route}</p>
              {climb.character && <p className="mt-1.5 text-[0.9063rem] leading-relaxed text-sand/90">{climb.character}</p>}
              {climb.summary && <p className="mt-2 text-[0.8438rem] leading-relaxed text-mist max-md:hidden">{climb.summary}</p>}
            </div>

            <div>
              <dl className="mt-3 border-t border-white/10 text-[0.875rem] md:max-lg:mt-0">
                {climb.difficultyLabel && (
                  <div className="flex min-h-10 items-center justify-between gap-4 border-b border-white/10 py-1.5">
                    <dt className="text-mist">{labels.difficulty}</dt>
                    <dd className="font-semibold text-paper">{climb.difficultyLabel}</dd>
                  </div>
                )}
                {climb.highestNight !== null && (
                  <div className="flex min-h-10 items-center justify-between gap-4 border-b border-white/10 py-1.5">
                    <dt className="text-mist">{labels.highestNight}</dt>
                    <dd className="font-semibold tabular-nums text-paper">{metres(climb.highestNight)}</dd>
                  </div>
                )}
                {climb.summit && (
                  <div className="flex min-h-10 items-center justify-between gap-4 border-b border-white/10 py-1.5">
                    <dt className="text-mist">{labels.summitDay}</dt>
                    <dd className="font-semibold text-paper">{fill(labels.day, { n: String(climb.summit.day) })}</dd>
                  </div>
                )}
              </dl>

              <div className="mt-4 flex flex-col items-start gap-x-5 gap-y-1 sm:flex-row sm:flex-wrap sm:items-center lg:flex-col lg:items-start">
                <Link href={`/tours/${climb.slug}`} className={cn(BTN, 'h-auto min-h-10 py-2 max-sm:w-full')}>
                  {labels.itinerary}
                  <ArrowRight aria-hidden className="size-4" />
                </Link>
                <Link href={`/request-quote?tour=${encodeURIComponent(climb.slug)}`} className={QUIET}>
                  {labels.quote}
                </Link>
              </div>
              {hasProfile && <p className="mt-2 text-[0.75rem] leading-relaxed text-mist/80">{labels.approx}</p>}
            </div>
          </aside>
          {extra}
        </div>
      </div>
    </div>
  );
}
