import Link from 'next/link';
import { ChevronRight, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

const TONES = {
  sun: 'bg-sun/15 text-sun',
  sky: 'bg-[#3a9ad9]/18 text-[#7cc4f0]',
  green: 'bg-[#0f9d76]/22 text-success',
  violet: 'bg-[#a86fd0]/20 text-[#d3aaf0]',
  rose: 'bg-danger/16 text-danger-soft',
  mist: 'bg-white/10 text-mist',
} as const;
export type CardTone = keyof typeof TONES;

/** One figure: its name, a small tinted icon, the number large, and a line of context. */
export function StatCard({ label, value, hint, icon: Icon, tone = 'mist', href }: { label: string; value: ReactNode; hint?: string; icon: LucideIcon; tone?: CardTone; href?: string | null }) {
  const inner = (
    <>
      <span className="flex items-start justify-between gap-2">
        <span className="text-[0.82rem] font-medium leading-snug text-mist sm:text-sm">{label}</span>
        <span className={cn('grid size-8 shrink-0 place-items-center rounded-full sm:size-9', TONES[tone])}>
          <Icon aria-hidden className="size-4" />
        </span>
      </span>
      <span className="mt-1 block break-words text-[1.7rem] font-bold leading-tight tabular-nums text-paper sm:text-3xl">{value}</span>
      {hint && <span className="mt-1 block text-xs leading-snug text-mist/85">{hint}</span>}
    </>
  );
  const box = 'panel block h-full min-w-0 p-3.5 sm:p-4';
  return href ? <Link href={href} className={cn(box, 'transition-colors')}>{inner}</Link> : <div className={box}>{inner}</div>;
}

/** A card with a heading, an optional link at its corner, and a body. */
export function Box({ title, note, link, children, className }: { title: string; note?: string; link?: { href: string; label: string }; children: ReactNode; className?: string }) {
  return (
    <section className={cn('panel min-w-0 p-4 sm:p-5', className)}>
      <div className="mb-4 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-paper">{title}</h2>
          {note && <p className="text-xs text-mist">{note}</p>}
        </div>
        {link && (
          <Link href={link.href} className="inline-flex min-h-10 shrink-0 items-center gap-1 text-sm font-semibold text-sun">
            {link.label}
            <ChevronRight aria-hidden className="size-4" />
          </Link>
        )}
      </div>
      {children}
    </section>
  );
}

/** Rows that open something. */
export function LinkRows({ rows }: { rows: Array<{ href: string; title: string; sub: string; end?: ReactNode }> }) {
  return (
    <ul className="divide-y divide-mist/10">
      {rows.map((row) => (
        <li key={row.href}>
          <Link href={row.href} className="flex min-h-14 items-center gap-3 py-2 hover:bg-white/5">
            <span className="min-w-0 flex-1">
              <span className="block break-words text-sm font-semibold text-paper">{row.title}</span>
              <span className="line-clamp-2 break-words text-xs text-mist">{row.sub}</span>
            </span>
            {row.end}
            <ChevronRight aria-hidden className="size-4 shrink-0 text-mist" />
          </Link>
        </li>
      ))}
    </ul>
  );
}
