'use client';

import { useState, type KeyboardEvent, type PointerEvent } from 'react';
import { number, niceMax, SERIES } from './chart-parts';

type Series = { name: string; values: number[] };

/** A smooth line through the points that never dips below or above them (monotone cubic). */
function smooth(points: Array<[number, number]>) {
  if (points.length < 2) return '';
  const n = points.length;
  const slope = points.slice(1).map(([x, y], i) => (y - points[i][1]) / (x - points[i][0]));
  const tangent = points.map((_, i) => {
    if (i === 0) return slope[0];
    if (i === n - 1) return slope[n - 2];
    return slope[i - 1] * slope[i] <= 0 ? 0 : (2 * slope[i - 1] * slope[i]) / (slope[i - 1] + slope[i]);
  });
  return points.slice(1).reduce((path, [x, y], i) => {
    const [px, py] = points[i];
    const third = (x - px) / 3;
    return `${path}C${px + third},${py + tangent[i] * third} ${x - third},${y - tangent[i + 1] * third} ${x},${y}`;
  }, `M${points[0][0]},${points[0][1]}`);
}

export function AreaChart({ labels, series, unit = '', caption, ticks, head = 'Month' }: { labels: string[]; series: Series[]; unit?: string; caption: string; /** Axis texts when not one per month; an empty one is left out. */ ticks?: string[]; head?: string }) {
  const [at, setAt] = useState<number | null>(null);
  const max = niceMax(Math.max(0, ...series.flatMap((s) => s.values)));
  const last = Math.max(labels.length - 1, 1);
  const x = (i: number) => (i / last) * 100;
  const y = (value: number) => 100 - (Math.max(0, value) / max) * 100;

  function onMove(e: PointerEvent<HTMLDivElement>) {
    const box = e.currentTarget.getBoundingClientRect();
    setAt(Math.min(last, Math.max(0, Math.round(((e.clientX - box.left) / box.width) * last))));
  }
  function onKey(e: KeyboardEvent) {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    setAt((v) => Math.min(last, Math.max(0, (v ?? last) + (e.key === 'ArrowLeft' ? -1 : 1))));
  }

  return (
    <figure className="min-w-0">
      {series.length > 1 && (
        <ul className="mb-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-sand">
          {series.map((s, i) => (
            <li key={s.name} className="flex items-center gap-1.5">
              <span className="size-2.5 rounded-full" style={{ background: SERIES[i] }} aria-hidden />
              {s.name}
            </li>
          ))}
        </ul>
      )}
      <div className="flex gap-2">
        <div aria-hidden className="flex h-44 shrink-0 flex-col justify-between text-right text-[0.7rem] tabular-nums text-mist sm:h-56">
          <span>{number(max)}</span>
          <span>{number(max / 2)}</span>
          <span>0</span>
        </div>
        <div className="min-w-0 flex-1">
          <div
            tabIndex={0}
            role="img"
            aria-label={`${caption}. Use the left and right arrow keys, or open the numbers below.`}
            onPointerMove={onMove}
            onPointerDown={onMove}
            onPointerLeave={() => setAt(null)}
            onKeyDown={onKey}
            onBlur={() => setAt(null)}
            className="relative h-44 touch-pan-y sm:h-56"
          >
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible">
              {[0, 50, 100].map((line) => <line key={line} x1="0" x2="100" y1={line} y2={line} stroke="rgba(169,207,201,0.16)" strokeDasharray={line === 100 ? undefined : '3 4'} vectorEffect="non-scaling-stroke" />)}
              {series.map((s, i) => {
                const path = smooth(s.values.map((v, m) => [x(m), y(v)]));
                return (
                  <g key={s.name}>
                    <path d={`${path}L100,100L0,100Z`} fill={SERIES[i]} opacity="0.14" />
                    <path d={path} fill="none" stroke={SERIES[i]} strokeWidth="2" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
                  </g>
                );
              })}
            </svg>
            {at !== null && (
              <>
                <span aria-hidden className="pointer-events-none absolute inset-y-0 w-px bg-mist/40" style={{ left: `${x(at)}%` }} />
                {series.map((s, i) => <span key={s.name} aria-hidden className="pointer-events-none absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-[#0a2b2c]" style={{ left: `${x(at)}%`, top: `${y(s.values[at])}%`, background: SERIES[i] }} />)}
                <span aria-live="polite" className={`pointer-events-none absolute top-0 z-10 whitespace-nowrap rounded-[8px] border hairline bg-night px-2.5 py-1.5 text-xs text-paper shadow-lg ${at > last / 2 ? '-translate-x-full -ml-2' : 'ml-2'}`} style={{ left: `${x(at)}%` }}>
                  <span className="block text-mist">{labels[at]}</span>
                  {series.map((s) => <span key={s.name} className="block tabular-nums">{s.name}: {unit}{number(s.values[at])}</span>)}
                </span>
              </>
            )}
          </div>
          <div aria-hidden className="relative mt-1.5 h-4 text-[0.68rem] text-mist">
            {labels.map((label, m) => (
              // Every other month on a narrow screen, so the names never collide.
              <span key={label} className={`absolute whitespace-nowrap ${m === 0 ? '' : m === last ? '-translate-x-full' : '-translate-x-1/2'} ${!ticks && labels.length > 6 && m % 2 !== last % 2 ? 'max-sm:hidden' : ''}`} style={{ left: `${x(m)}%` }}>
                {ticks ? ticks[m] : label.split(' ')[0]}
              </span>
            ))}
          </div>
        </div>
      </div>
      <details className="mt-2">
        <summary className="inline-flex min-h-10 cursor-pointer items-center text-xs text-mist hover:text-paper">Show the numbers</summary>
        <table className="w-full text-left text-xs tabular-nums text-sand">
          <caption className="sr-only">{caption}</caption>
          <thead>
            <tr className="text-mist">
              <th className="py-1 font-medium">{head}</th>
              {series.map((s) => <th key={s.name} className="py-1 text-right font-medium">{s.name}</th>)}
            </tr>
          </thead>
          <tbody>
            {labels.map((label, m) => (
              <tr key={label} className="border-t hairline">
                <th className="py-1 font-normal">{label}</th>
                {series.map((s) => <td key={s.name} className="py-1 text-right">{unit}{number(s.values[m])}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
