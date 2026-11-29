// Small charts drawn with plain HTML and SVG. The time chart is AreaChart.tsx.
import { SERIES } from './chart-parts';

export function Donut({ parts, centre, empty }: { parts: Array<{ label: string; value: number }>; centre: string; empty: string }) {
  const total = parts.reduce((sum, p) => sum + p.value, 0);
  if (total === 0) return <p className="text-sm text-mist">{empty}</p>;
  const round = 2 * Math.PI * 46;
  const shown = parts.filter((p) => p.value > 0).length;
  // A small gap between neighbours, so they stay apart without relying on colour.
  const gap = shown > 1 ? 2.5 : 0;
  const lengths = parts.map((p) => (p.value / total) * round);
  return (
    <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-4">
      <div className="relative size-40 shrink-0">
        <svg viewBox="0 0 120 120" aria-hidden className="size-full -rotate-90">
          {parts.map((p, i) =>
            p.value > 0 ? (
              <circle key={p.label} cx="60" cy="60" r="46" fill="none" stroke={SERIES[i]} strokeWidth="15" strokeDasharray={`${Math.max(lengths[i] - gap, 0.5)} ${round}`} strokeDashoffset={-lengths.slice(0, i).reduce((a, b) => a + b, 0)} />
            ) : null,
          )}
        </svg>
        <p className="absolute inset-0 grid place-content-center text-center">
          <span className="block text-2xl font-bold tabular-nums text-paper">{total}</span>
          <span className="block text-xs text-mist">{centre}</span>
        </p>
      </div>
      <ul className="min-w-44 flex-1 divide-y divide-mist/10">
        {parts.map((p, i) => (
          <li key={p.label} className="flex items-center gap-2.5 py-2 text-sm">
            <span aria-hidden className="size-2.5 shrink-0 rounded-full" style={{ background: SERIES[i] }} />
            <span className="min-w-0 flex-1 text-sand">{p.label}</span>
            <span className="font-semibold tabular-nums text-paper">{p.value}</span>
            <span className="w-10 text-right text-xs tabular-nums text-mist">{Math.round((p.value / total) * 100)}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function BarList({ rows, empty }: { rows: Array<{ label: string; count: number }>; empty: string }) {
  if (rows.length === 0) return <p className="text-sm text-mist">{empty}</p>;
  const max = Math.max(...rows.map((r) => r.count));
  return (
    <ul className="grid gap-3.5">
      {rows.map((row) => (
        <li key={row.label}>
          <p className="flex justify-between gap-3 text-sm text-sand">
            <span className="min-w-0 truncate">{row.label}</span>
            <span className="font-semibold tabular-nums text-paper">{row.count}</span>
          </p>
          <span aria-hidden className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-white/8">
            <span className="block h-full rounded-full" style={{ width: `${(row.count / max) * 100}%`, background: SERIES[0] }} />
          </span>
        </li>
      ))}
    </ul>
  );
}
