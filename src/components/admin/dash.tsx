// Pieces of the overview page.
import Link from 'next/link';
import { ArrowDownRight, ArrowRight, ArrowUpRight, ChevronRight, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { TONES, type CardTone } from './cards';

export function Section({ title, note, side, children }: { title: string; note?: string; side?: ReactNode; children: ReactNode }) {
  return (
    <section className="min-w-0">
      <div className="mb-2.5 flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
        <div className="min-w-0">
          <h2 className="section-title">{title}</h2>
          {note && <p className="text-xs text-mist">{note}</p>}
        </div>
        {side}
      </div>
      {children}
    </section>
  );
}

export function TextLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className="inline-flex min-h-10 items-center gap-1 text-sm font-semibold text-sun">
      {children}
      <ArrowRight aria-hidden className="size-4" />
    </Link>
  );
}

/** This month's figure, how it moved, and last month's. A change is shown only when there is something to compare. */
export function FigureCard({ label, value, icon: Icon, tone, delta, note, href }: { label: string; value: ReactNode; icon: LucideIcon; tone: CardTone; delta?: number | null; note: string; href?: string }) {
  const up = (delta ?? 0) >= 0;
  const Arrow = up ? ArrowUpRight : ArrowDownRight;
  const inner = (
    <>
      <span className="flex items-center gap-2.5">
        <span className={cn('grid size-8 shrink-0 place-items-center rounded-[9px]', TONES[tone])}>
          <Icon aria-hidden className="size-4" />
        </span>
        <span className="min-w-0 text-[0.82rem] font-medium leading-snug text-sand">{label}</span>
      </span>
      <span className="mt-3 block break-words text-[1.4rem] font-bold leading-tight tabular-nums text-paper sm:text-[1.5rem] 2xl:text-[1.65rem]">{value}</span>
      <span className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-mist">
        {delta !== undefined && delta !== null && (
          <span className={cn('inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 font-semibold tabular-nums', up ? 'bg-success/15 text-success' : 'bg-danger/16 text-danger-soft')}>
            <Arrow aria-hidden className="size-3.5" />
            <span className="sr-only">{up ? 'Up' : 'Down'}</span>
            {Math.abs(delta).toLocaleString('en-GB', { maximumFractionDigits: 1 })}%
          </span>
        )}
        <span>{note}</span>
      </span>
    </>
  );
  const box = 'panel block h-full min-w-0 p-3.5 sm:p-4';
  return href ? <Link href={href} className={box}>{inner}</Link> : <div className={box}>{inner}</div>;
}

export type Part = { label: string; value: string; amount: number; colour: string };

/** One bar cut into its parts, with each part named under it. */
export function SplitBar({ parts, empty }: { parts: Part[]; empty: string }) {
  const total = parts.reduce((sum, p) => sum + Math.max(0, p.amount), 0);
  if (total === 0) return <p className="text-sm text-mist">{empty}</p>;
  const share = (p: Part) => (Math.max(0, p.amount) / total) * 100;
  return (
    <div className="min-w-0">
      <span aria-hidden className="flex h-2 gap-0.5 overflow-hidden rounded-full">
        {parts.filter((p) => p.amount > 0).map((p) => <span key={p.label} className="h-full min-w-1" style={{ width: `${share(p)}%`, background: p.colour }} />)}
      </span>
      <ul className="mt-3 flex flex-wrap justify-between gap-x-6 gap-y-2">
        {parts.map((p) => (
          <li key={p.label} className="min-w-0">
            <span className="flex items-center gap-1.5 text-xs text-mist">
              <span aria-hidden className="size-2 shrink-0 rounded-full" style={{ background: p.colour }} />
              {p.label} <span className="tabular-nums">{Math.round(share(p))}%</span>
            </span>
            <span className="block text-sm font-semibold tabular-nums text-paper">{p.value}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Parts of a total, one row each under a single bar. */
export function ShareList({ parts, empty, note }: { parts: Array<Part & { sub: string }>; empty: string; note?: string }) {
  const total = parts.reduce((sum, p) => sum + Math.max(0, p.amount), 0);
  if (total === 0) return <p className="text-sm text-mist">{empty}</p>;
  return (
    <>
      <span aria-hidden className="flex h-2.5 gap-0.5 overflow-hidden rounded-full">
        {parts.filter((p) => p.amount > 0).map((p) => <span key={p.label} className="h-full min-w-1" style={{ width: `${(p.amount / total) * 100}%`, background: p.colour }} />)}
      </span>
      <ul className="mt-2 divide-y divide-mist/10">
        {parts.map((p) => (
          <li key={p.label} className="flex items-center gap-3 py-2.5">
            <span aria-hidden className="size-2 shrink-0 rounded-full" style={{ background: p.colour }} />
            <span className="min-w-0 flex-1">
              <span className="block text-sm text-paper">{p.label}</span>
              <span className="block text-xs text-mist">{p.sub}</span>
            </span>
            <span className="text-right text-sm font-semibold tabular-nums text-paper">{p.value}</span>
            <span className="w-10 text-right text-xs tabular-nums text-mist">{Math.round((Math.max(0, p.amount) / total) * 100)}%</span>
          </li>
        ))}
      </ul>
      {note && <p className="mt-2 text-xs text-mist">{note}</p>}
    </>
  );
}

/** Name left, figure right. */
export function Facts({ rows }: { rows: Array<{ label: string; value: string; tone?: 'good' | 'warn' | 'bad'; href?: string }> }) {
  const colour = { good: 'text-success', warn: 'text-sun', bad: 'text-danger-soft' };
  return (
    <ul className="-my-1 divide-y divide-mist/10">
      {rows.map((row) => {
        const inner = (
          <>
            <span className="min-w-0 flex-1 text-sm text-sand">{row.label}</span>
            <span className={cn('text-right text-base font-bold tabular-nums', row.tone ? colour[row.tone] : 'text-paper')}>{row.value}</span>
            {row.href && <ChevronRight aria-hidden className="size-4 shrink-0 text-mist" />}
          </>
        );
        return <li key={row.label}>{row.href ? <Link href={row.href} className="flex min-h-12 items-center gap-3 py-1.5 hover:bg-white/5">{inner}</Link> : <div className="flex min-h-12 items-center gap-3 py-1.5">{inner}</div>}</li>;
      })}
    </ul>
  );
}

/** People in order, the first marked, each with a bar against the best. */
export function Ranking({ rows, empty }: { rows: Array<{ name: string; value: string; amount: number; sub: string }>; empty: string }) {
  if (rows.length === 0) return <p className="text-sm text-mist">{empty}</p>;
  const max = Math.max(...rows.map((r) => r.amount), 1);
  return (
    <ol className="grid gap-3.5">
      {rows.map((row, i) => (
        <li key={row.name + i} className="flex gap-3">
          <span aria-hidden className={cn('grid size-6 shrink-0 place-items-center rounded-full text-xs font-bold', i === 0 && row.amount > 0 ? 'bg-sun text-night' : 'bg-white/8 text-mist')}>{i + 1}</span>
          <span className="min-w-0 flex-1">
            <span className="flex justify-between gap-3 text-sm">
              <span className="min-w-0 truncate text-paper">{row.name}</span>
              <span className="whitespace-nowrap font-semibold tabular-nums text-paper">{row.value}</span>
            </span>
            <span aria-hidden className="mt-1.5 block h-1 overflow-hidden rounded-full bg-white/8">
              <span className="block h-full rounded-full bg-[#3a9ad9]" style={{ width: `${(Math.max(0, row.amount) / max) * 100}%` }} />
            </span>
            <span className="mt-1 block text-xs text-mist">{row.sub}</span>
          </span>
        </li>
      ))}
    </ol>
  );
}

/** One kind of trip: its own colour, six small figures. */
export function LineCard({ name, colour, tiles, period }: { name: string; colour: string; period: string; tiles: Array<{ label: string; value: ReactNode; sub?: string }> }) {
  return (
    <article className="panel min-w-0 p-3.5 sm:p-4" style={{ borderColor: `${colour}55` }}>
      <div className="mb-3 flex items-center justify-between gap-3">
        <h3 className="flex min-w-0 items-center gap-2 text-sm text-paper">
          <span aria-hidden className="size-2.5 shrink-0 rounded-full" style={{ background: colour }} />
          <span className="truncate">{name}</span>
        </h3>
        <span className="shrink-0 text-xs text-mist">{period}</span>
      </div>
      <dl className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {tiles.map((tile) => (
          <div key={tile.label} className="min-w-0 rounded-[10px] bg-white/4 p-2.5">
            <dt className="text-[0.7rem] font-semibold uppercase tracking-wide text-mist">{tile.label}</dt>
            <dd className="mt-0.5 break-words text-[0.95rem] font-bold tabular-nums text-paper">{tile.value}</dd>
            {tile.sub && <dd className="text-xs text-mist">{tile.sub}</dd>}
          </div>
        ))}
      </dl>
    </article>
  );
}
