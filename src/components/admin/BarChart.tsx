'use client';

import { useState } from 'react';
import { niceMax, number, SERIES } from './chart-parts';

/** Bars side by side for each month. Hover, tap or focus a month to read it; the numbers are also in a table. */
export function BarChart({ labels, series, caption, colours = [2, 0] }: { labels: string[]; series: Array<{ name: string; values: number[] }>; caption: string; colours?: number[] }) {
  const [at, setAt] = useState<number | null>(null);
  const max = niceMax(Math.max(0, ...series.flatMap((s) => s.values)));
  const colour = (i: number) => SERIES[colours[i] ?? i];
  const last = labels.length - 1;

  return (
    <figure className="min-w-0">
      <ul className="mb-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-sand">
        {series.map((s, i) => (
          <li key={s.name} className="flex items-center gap-1.5">
            <span aria-hidden className="size-2.5 rounded-[3px]" style={{ background: colour(i) }} />
            {s.name}
          </li>
        ))}
      </ul>
      <div className="flex gap-2">
        <div aria-hidden className="flex h-44 shrink-0 flex-col justify-between text-right text-[0.7rem] tabular-nums text-mist sm:h-56">
          <span>{number(max)}</span>
          <span>{number(max / 2)}</span>
          <span>0</span>
        </div>
        <div className="min-w-0 flex-1">
          <div className="relative h-44 sm:h-56" onPointerLeave={() => setAt(null)}>
            {[0, 50, 100].map((line) => <span key={line} aria-hidden className="absolute inset-x-0 border-t border-white/8" style={{ top: `${line}%` }} />)}
            <div className="relative flex h-full items-stretch">
              {labels.map((label, m) => (
                <button
                  key={label}
                  type="button"
                  onPointerEnter={() => setAt(m)}
                  onFocus={() => setAt(m)}
                  onBlur={() => setAt(null)}
                  onClick={() => setAt(m)}
                  aria-label={`${label}: ${series.map((s) => `${s.name} ${number(s.values[m])}`).join(', ')}`}
                  className={`flex min-w-0 flex-1 items-end justify-center gap-0.5 rounded-t-[6px] px-px sm:px-1 ${at === m ? 'bg-white/6' : ''}`}
                >
                  {series.map((s, i) => (
                    <span key={s.name} aria-hidden className="w-full max-w-3.5 rounded-t-[4px]" style={{ height: `${(s.values[m] / max) * 100}%`, background: colour(i) }} />
                  ))}
                </button>
              ))}
            </div>
            {at !== null && (
              <span aria-hidden className={`pointer-events-none absolute top-0 z-10 whitespace-nowrap rounded-[8px] border hairline bg-night px-2.5 py-1.5 text-xs text-paper shadow-lg ${at > last / 2 ? '-translate-x-full' : ''}`} style={{ left: `${((at + 0.5) / labels.length) * 100}%` }}>
                <span className="block text-mist">{labels[at]}</span>
                {series.map((s) => <span key={s.name} className="block tabular-nums">{s.name}: {number(s.values[at])}</span>)}
              </span>
            )}
          </div>
          <div aria-hidden className="mt-1.5 flex text-[0.68rem] text-mist">
            {labels.map((label, m) => (
              <span key={label} className={`min-w-0 flex-1 overflow-visible whitespace-nowrap text-center ${m % 2 !== last % 2 ? 'max-sm:invisible' : ''}`}>{label.split(' ')[0]}</span>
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
              <th className="py-1 font-medium">Month</th>
              {series.map((s) => <th key={s.name} className="py-1 text-right font-medium">{s.name}</th>)}
            </tr>
          </thead>
          <tbody>
            {labels.map((label, m) => (
              <tr key={label} className="border-t hairline">
                <th className="py-1 font-normal">{label}</th>
                {series.map((s) => <td key={s.name} className="py-1 text-right">{number(s.values[m])}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
